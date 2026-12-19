export type RelayTurn = { role: "user" | "assistant"; text: string };

export const WHATSAPP_NUMBER = "21655435015";

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function shorten(text: string, max: number): string {
  const t = clean(text);
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

/**
 * Builds a compact Q&A digest of the visitor's chat, suitable for a WhatsApp message.
 * Only visitor questions and the matching assistant answer are included.
 */
export function buildTranscript(turns: RelayTurn[], maxLength = 1400): string {
  const pairs: string[] = [];
  let pendingQuestion: string | null = null;

  for (const turn of turns) {
    if (turn.role === "user") {
      pendingQuestion = shorten(turn.text, 240);
    } else if (pendingQuestion) {
      pairs.push(`Q: ${pendingQuestion}\nA: ${shorten(turn.text, 220)}`);
      pendingQuestion = null;
    }
  }

  const header = "New chat on oussamabelgacem.vercel.app with Virtual Oussama:";
  const body = pairs.join("\n\n");
  if (body.length === 0) return header;
  const full = `${header}\n\n${body}`;
  return full.length > maxLength ? `${full.slice(0, maxLength - 1).trimEnd()}…` : full;
}

export function whatsappShareUrl(transcript: string, number: string = WHATSAPP_NUMBER): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(transcript)}`;
}

export type RelayResult = "sent" | "unconfigured" | "error";

let configuredCache: Promise<boolean> | null = null;

/** Asks the server once whether a WhatsApp provider key is configured. */
function relayConfigured(): Promise<boolean> {
  if (!configuredCache) {
    configuredCache = fetch("/api/notify", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { configured: true }))
      .then((body: { configured?: boolean }) => body.configured !== false)
      .catch(() => true);
  }
  return configuredCache;
}

/**
 * Forwards the transcript to Oussama's WhatsApp through /api/notify when a
 * messaging provider key is configured; otherwise the UI offers the wa.me link.
 */
export async function relayChatToOwner(turns: RelayTurn[]): Promise<RelayResult> {
  const configured = await relayConfigured();
  if (!configured) return "unconfigured";
  const transcript = buildTranscript(turns);
  try {
    const res = await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
      keepalive: true,
    });
    if (res.ok) return "sent";
    return res.status === 503 ? "unconfigured" : "error";
  } catch {
    return "error";
  }
}
