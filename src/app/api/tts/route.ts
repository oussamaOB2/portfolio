import { NextResponse } from "next/server";
import {
  GEMINI_VOICE,
  buildGeminiSpeechBody,
  configuredTtsEngine,
  decodeBase64,
  pcmToWav,
  type TtsLanguage,
} from "@/lib/tts";

const MAX_TEXT = 2000;
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 24;
const hits = new Map<string, number[]>();

const MIME_BY_FORMAT: Record<string, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  opus: "audio/ogg",
  aac: "audio/aac",
  flac: "audio/flac",
  pcm: "audio/pcm",
};

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

/**
 * GET reports which voice engine will speak the male voice.
 * Order: local VoiceStudio → Cartesia → Gemini TTS (male neural) → browser speech.
 */
export async function GET() {
  const engine = configuredTtsEngine(process.env);
  return NextResponse.json({
    configured: engine !== "browser",
    engine,
    languages: ["en", "fr", "ar"],
    voice: engine === "gemini" ? GEMINI_VOICE : undefined,
    profileId: engine === "voicestudio" ? (process.env.VOICESTUDIO_PROFILE_ID ?? null) : undefined,
  });
}

async function voiceStudio(text: string, language: TtsLanguage, format: string, signal: AbortSignal): Promise<Response> {
  const base = process.env.VOICESTUDIO_URL!.replace(/\/$/, "");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.VOICESTUDIO_API_KEY) headers.Authorization = `Bearer ${process.env.VOICESTUDIO_API_KEY}`;
  const upstream = await fetch(`${base}/v1/audio/speech`, {
    method: "POST",
    headers,
    signal,
    cache: "no-store",
    body: JSON.stringify({
      model: process.env.VOICESTUDIO_MODEL || "tts-1",
      voice: process.env.VOICESTUDIO_PROFILE_ID || "default",
      input: text,
      language,
      response_format: format,
      speed: 1.0,
    }),
  });
  if (!upstream.ok) throw new Error(`voicestudio_${upstream.status}`);
  const buffer = await upstream.arrayBuffer();
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_AUDIO_BYTES) throw new Error("voicestudio_invalid_audio");
  return new Response(buffer, {
    status: 200,
    headers: {
      "Content-Type": upstream.headers.get("content-type") || MIME_BY_FORMAT[format] || "audio/mpeg",
      "Cache-Control": "no-store",
      "X-Voice-Engine": "voicestudio",
    },
  });
}

async function cartesia(text: string, language: TtsLanguage, signal: AbortSignal): Promise<Response> {
  const voiceId = process.env.CARTESIA_VOICE_ID;
  if (!voiceId) throw new Error("cartesia_voice_missing");
  const upstream = await fetch("https://api.cartesia.ai/tts/bytes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": process.env.CARTESIA_API_KEY!,
      "Cartesia-Version": process.env.CARTESIA_VERSION || "2026-08-14",
    },
    signal,
    cache: "no-store",
    body: JSON.stringify({
      model_id: process.env.CARTESIA_MODEL || "sonic-3",
      transcript: text,
      voice: { mode: "id", id: voiceId },
      language,
      output_format: { container: "wav", encoding: "pcm_s16le", sample_rate: 24000 },
    }),
  });
  if (!upstream.ok) throw new Error(`cartesia_${upstream.status}`);
  const buffer = await upstream.arrayBuffer();
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_AUDIO_BYTES) throw new Error("cartesia_invalid_audio");
  return new Response(buffer, {
    status: 200,
    headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store", "X-Voice-Engine": "cartesia" },
  });
}

const GEMINI_TTS_MODELS = [
  "gemini-3.1-flash-tts-preview",
  "gemini-3.8-flash-lite-tts",
  "gemini-2.5-flash-preview-tts",
];

async function gemini(text: string, language: TtsLanguage, signal: AbortSignal): Promise<Response> {
  const key = process.env.GEMINI_API_KEY!;
  // Try the configured model first, then free-tier fallbacks when a model is
  // rate-limited (429) or retired (404) — quota is per model per day.
  const preferred = process.env.GEMINI_TTS_MODEL;
  const models = preferred ? [preferred, ...GEMINI_TTS_MODELS.filter((m) => m !== preferred)] : GEMINI_TTS_MODELS;
  let lastStatus = 0;
  for (const model of models) {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal,
        cache: "no-store",
        body: JSON.stringify(buildGeminiSpeechBody(language, text)),
      },
    );
    lastStatus = upstream.status;
    if (!upstream.ok) {
      // Quota or unknown model → try the next one; auth errors fail fast.
      if (upstream.status === 429 || upstream.status === 404) continue;
      throw new Error(`gemini_${upstream.status}`);
    }
    const data = (await upstream.json()) as {
      candidates?: { content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[];
    };
    const inline = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!inline?.data) continue;
    const pcm = decodeBase64(inline.data);
    if (pcm.byteLength === 0 || pcm.byteLength > MAX_AUDIO_BYTES) throw new Error("gemini_invalid_audio");
    const wav = pcmToWav(pcm, 24000, 1, 16);
    return new Response(new Uint8Array(wav), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store",
        "X-Voice-Engine": "gemini",
        "X-Voice-Model": model,
      },
    });
  }
  throw new Error(`gemini_${lastStatus || "no_audio"}`);
}

/**
 * POST speaks a grounded answer in the male neural voice.
 * Provider order: local VoiceStudio (if enabled), Cartesia (if key set), Gemini
 * TTS (male Charon/Orus, ar-TN for Tunisian Arabic), otherwise 503 so the
 * browser falls back to its on-device speech engine.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const body = (payload ?? {}) as { text?: unknown; language?: unknown; format?: unknown; consent?: unknown };
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const language: TtsLanguage = body.language === "fr" || body.language === "ar" ? body.language : "en";
  const requestedFormat = typeof body.format === "string" ? body.format : "wav";
  const format = requestedFormat in MIME_BY_FORMAT ? requestedFormat : "wav";

  if (!text) return NextResponse.json({ ok: false, error: "empty_text" }, { status: 400 });
  if (text.length > MAX_TEXT) return NextResponse.json({ ok: false, error: "too_long" }, { status: 413 });
  // Consent is mandatory before any cloned voice is generated.
  if (body.consent !== true) {
    return NextResponse.json({ ok: false, error: "consent_required" }, { status: 400 });
  }
  const engine = configuredTtsEngine(process.env);
  if (engine === "browser") {
    return NextResponse.json({ ok: false, configured: false, fallback: "browser" }, { status: 503 });
  }
  if (rateLimited(clientIp(request))) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22_000);
  try {
    if (engine === "voicestudio") return await voiceStudio(text, language, format, controller.signal);
    if (engine === "cartesia") return await cartesia(text, language, controller.signal);
    return await gemini(text, language, controller.signal);
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === "AbortError";
    return NextResponse.json(
      { ok: false, error: aborted ? "timeout" : "upstream", fallback: "browser" },
      { status: aborted ? 504 : 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
