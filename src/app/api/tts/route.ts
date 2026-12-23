import { NextResponse } from "next/server";

const MAX_TEXT = 2000;
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 30;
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
 * GET reports whether the optional local/self-hosted VoiceStudio clone backend
 * is reachable. The page itself never requires it: the browser speech engine
 * is always the default fallback when no cloned voice is configured.
 */
export async function GET() {
  const base = process.env.VOICESTUDIO_URL?.replace(/\/$/, "");
  if (!process.env.VOICESTUDIO_ENABLED || !base) {
    return NextResponse.json({ configured: false, engine: "browser" });
  }
  return NextResponse.json({
    configured: true,
    engine: "voicestudio",
    profileId: process.env.VOICESTUDIO_PROFILE_ID ?? null,
    languages: ["en", "fr", "ar"],
  });
}

/**
 * POST proxies text-to-speech to a VoiceStudio-compatible local API
 * (default http://localhost:3900) and streams the generated audio back to the
 * browser so the cloned voice never needs a hosted third-party service.
 */
export async function POST(request: Request) {
  const base = process.env.VOICESTUDIO_URL?.replace(/\/$/, "");
  const profileId = process.env.VOICESTUDIO_PROFILE_ID;
  const apiKey = process.env.VOICESTUDIO_API_KEY;
  const enabled = Boolean(process.env.VOICESTUDIO_ENABLED && base);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const body = (payload ?? {}) as { text?: unknown; language?: unknown; format?: unknown; consent?: unknown };
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const language = body.language === "fr" || body.language === "ar" ? body.language : "en";
  const requestedFormat = typeof body.format === "string" ? body.format : "mp3";
  const format = requestedFormat in MIME_BY_FORMAT ? requestedFormat : "mp3";
  const consent = body.consent === true;

  if (!text) {
    return NextResponse.json({ ok: false, error: "empty_text" }, { status: 400 });
  }
  if (text.length > MAX_TEXT) {
    return NextResponse.json({ ok: false, error: "too_long" }, { status: 413 });
  }
  // Consent is mandatory before any cloned voice is generated.
  if (!consent) {
    return NextResponse.json({ ok: false, error: "consent_required" }, { status: 400 });
  }
  if (!enabled || !base) {
    return NextResponse.json({ ok: false, configured: false, fallback: "browser" }, { status: 503 });
  }
  if (rateLimited(clientIp(request))) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  try {
    const upstream = await fetch(`${base}/v1/audio/speech`, {
      method: "POST",
      headers,
      signal: controller.signal,
      cache: "no-store",
      body: JSON.stringify({
        model: process.env.VOICESTUDIO_MODEL || "tts-1",
        voice: profileId || "default",
        input: text,
        language,
        response_format: format,
        speed: 1.0,
      }),
    });
    if (!upstream.ok) {
      return NextResponse.json({ ok: false, error: `upstream_${upstream.status}`, fallback: "browser" }, { status: 502 });
    }
    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_AUDIO_BYTES) {
      return NextResponse.json({ ok: false, error: "invalid_audio", fallback: "browser" }, { status: 502 });
    }
    const contentType = upstream.headers.get("content-type") || MIME_BY_FORMAT[format];
    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "X-Voice-Engine": "voicestudio",
      },
    });
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === "AbortError";
    return NextResponse.json(
      { ok: false, error: aborted ? "timeout" : "network", fallback: "browser" },
      { status: aborted ? 504 : 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
