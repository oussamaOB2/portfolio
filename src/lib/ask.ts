import type { Locale } from "@/lib/i18n";
import type { AssistantIntent } from "@/lib/assistant";

export type OnlineAnswer = {
  answer: string;
  engine: "gemini" | "pollinations" | "local";
  intent?: AssistantIntent;
  followUps: string[];
};

export type AskTurn = { role: "user" | "assistant"; text: string };

/**
 * Asks the server-side grounded LLM to phrase the answer for spoken delivery,
 * passing recent conversation turns so follow-ups resolve in context. Returns
 * null on timeout/error so callers fall back to the local deterministic twin.
 */
export async function askOnline(
  locale: Locale,
  question: string,
  history: AskTurn[] = [],
  timeoutMs = 7600,
): Promise<OnlineAnswer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, locale, history: history.slice(-6) }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!data || typeof data !== "object") return null;
    if (!("enhanced" in data) || data.enhanced !== true) return null;
    if (!("answer" in data) || typeof data.answer !== "string" || data.answer.trim().length < 2) return null;
    const engine = "engine" in data && data.engine === "pollinations" ? "pollinations" : "engine" in data && data.engine === "local" ? "local" : "gemini";
    const intent = "intent" in data && typeof data.intent === "string" ? (data.intent as AssistantIntent) : undefined;
    const followUps =
      "followUps" in data && Array.isArray(data.followUps)
        ? data.followUps.filter((x): x is string => typeof x === "string").slice(0, 4)
        : [];
    return { answer: data.answer.trim(), engine, intent, followUps };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
