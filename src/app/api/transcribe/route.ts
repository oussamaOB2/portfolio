import { NextResponse } from "next/server";

const MAX_BASE64_CHARS = 8 * 1024 * 1024; // ~6 MB decoded audio
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;
const hits = new Map<string, number[]>();

const ALLOWED_MIME: Record<string, true> = {
  "audio/webm": true,
  "audio/webm;codecs=opus": true,
  "audio/ogg": true,
  "audio/ogg;codecs=opus": true,
  "audio/mp4": true,
  "audio/mp4;codecs=mp4a.40.2": true,
  "audio/wav": true,
  "audio/x-wav": true,
  "audio/mpeg": true,
  "audio/aac": true,
  "audio/flac": true,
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

type GeminiAudioResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
};

/**
 * Transcribes a short recorded microphone clip using the free Gemini API.
 * This lets voice input work in browsers whose Web Speech API requires a
 * Google cloud connection. Returns { ok: false, reason: "unconfigured" }
 * when no key is set so the client can fall back to browser speech.
 */
export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return NextResponse.json({ ok: false, reason: "unconfigured" }, { status: 503 });
  }
  if (rateLimited(clientIp(request))) {
    return NextResponse.json({ ok: false, reason: "rate_limited" }, { status: 429 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "invalid_json" }, { status: 400 });
  }

  const body = payload as { audioBase64?: unknown; mimeType?: unknown; language?: unknown } | null;
  const audioBase64 = typeof body?.audioBase64 === "string" ? body.audioBase64 : "";
  const rawMime = typeof body?.mimeType === "string" ? body.mimeType : "audio/webm";
  const language = body?.language === "fr" || body?.language === "ar" ? body.language : "en";
  const mimeType = rawMime.split(";")[0]?.trim().toLowerCase() || "audio/webm";

  if (!audioBase64) {
    return NextResponse.json({ ok: false, reason: "empty_audio" }, { status: 400 });
  }
  if (audioBase64.length > MAX_BASE64_CHARS || !/^[A-Za-z0-9+/=]+$/.test(audioBase64)) {
    return NextResponse.json({ ok: false, reason: "invalid_audio" }, { status: 413 });
  }
  if (!ALLOWED_MIME[rawMime.toLowerCase()] && !ALLOWED_MIME[mimeType]) {
    return NextResponse.json({ ok: false, reason: "unsupported_type" }, { status: 415 });
  }

  const model = process.env.GEMINI_TRANSCRIBE_MODEL || process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
  const langName = language === "fr" ? "French" : language === "ar" ? "Arabic" : "English";
  const prompt =
    `Transcribe the speech in this audio clip in ${langName}. ` +
    "Return ONLY the spoken words, verbatim, with no quotes, no speaker labels and no explanation. " +
    "If there is no intelligible speech, return an empty string.";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: audioBase64 } },
              ],
            },
          ],
          generationConfig: { temperature: 0, maxOutputTokens: 256 },
        }),
        signal: controller.signal,
        cache: "no-store",
      },
    );
    if (!res.ok) {
      return NextResponse.json({ ok: false, reason: "upstream" }, { status: 502 });
    }
    const data = (await res.json()) as GeminiAudioResponse;
    const raw = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join(" ") ?? "";
    const text = raw
      .replace(/^["'«“]+|["'»”]+$/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 500);
    if (!text) {
      return NextResponse.json({ ok: false, reason: "no-speech" }, { status: 422 });
    }
    return NextResponse.json({ ok: true, text });
  } catch {
    return NextResponse.json({ ok: false, reason: "network" }, { status: 504 });
  } finally {
    clearTimeout(timer);
  }
}
