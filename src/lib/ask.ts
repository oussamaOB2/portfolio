import type { Locale } from "@/lib/i18n";

export type OnlineAnswer = { answer: string; engine: "gemini" | "pollinations" };

/**
 * Asks the server-side grounded LLM to rephrase the local answer for spoken
 * delivery. Returns null on timeout/error so callers fall back to the local
 * deterministic twin without any visible failure.
 */
export async function askOnline(locale: Locale, question: string, timeoutMs = 7600): Promise<OnlineAnswer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, locale }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { enhanced?: boolean; answer?: unknown; engine?: unknown };
    if (!data.enhanced || typeof data.answer !== "string" || data.answer.trim().length < 2) return null;
    const engine = data.engine === "pollinations" ? "pollinations" : "gemini";
    return { answer: data.answer.trim(), engine };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
