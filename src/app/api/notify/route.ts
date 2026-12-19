import { NextResponse } from "next/server";

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 6;
const MAX_TRANSCRIPT = 1600;
const hits = new Map<string, number[]>();

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

export async function GET() {
  return NextResponse.json({ configured: Boolean(process.env.CALLMEBOT_API_KEY) });
}

export async function POST(request: Request) {
  const apiKey = process.env.CALLMEBOT_API_KEY;
  const phone = process.env.WHATSAPP_PHONE || "+21655435015";

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const raw = (payload as { transcript?: unknown } | null)?.transcript;
  const transcript = typeof raw === "string" ? raw.trim() : "";
  if (!transcript) {
    return NextResponse.json({ ok: false, error: "empty_transcript" }, { status: 400 });
  }
  if (transcript.length > MAX_TRANSCRIPT) {
    return NextResponse.json({ ok: false, error: "too_long" }, { status: 413 });
  }
  if (!apiKey) {
    return NextResponse.json({ ok: false, configured: false }, { status: 503 });
  }
  if (rateLimited(clientIp(request))) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(transcript)}&apikey=${encodeURIComponent(apiKey)}`;
  try {
    const upstream = await fetch(url, { cache: "no-store" });
    if (!upstream.ok) {
      return NextResponse.json({ ok: false, error: `upstream_${upstream.status}` }, { status: 502 });
    }
    return NextResponse.json({ ok: true, delivered: true });
  } catch {
    return NextResponse.json({ ok: false, error: "network" }, { status: 502 });
  }
}
