import { NextResponse } from "next/server";
import { isLocale } from "@/lib/i18n";
import {
  buildGroundedPrompt,
  cleanHistory,
  cleanQuestion,
  configuredLlmProvider,
  sanitizeLlmAnswer,
  smallTalkOutcome,
  type GeminiResponse,
  type OpenAiChatResponse,
} from "@/lib/llm";
import { claimedPortfolioText, detectIntent, detectLanguage, followUpSuggestions } from "@/lib/assistant";
import { detectGuardrail, guardrailAnswer } from "@/lib/guardrails";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 30;
const hits = new Map<string, number[]>();

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

async function askGemini(system: string, user: string, signal: AbortSignal): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return "";
  const model = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 180 },
      }),
      signal,
      cache: "no-store",
    },
  );
  if (!res.ok) return "";
  const data = (await res.json()) as GeminiResponse;
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join(" ") ?? "";
  return sanitizeLlmAnswer(text);
}

async function askPollinations(system: string, user: string, signal: AbortSignal): Promise<string> {
  const res = await fetch("https://text.pollinations.ai/openai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.POLLINATIONS_MODEL || "openai-fast",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.3,
      max_tokens: 180,
    }),
    signal,
    cache: "no-store",
  });
  if (!res.ok) return "";
  const data = (await res.json()) as OpenAiChatResponse;
  return sanitizeLlmAnswer(data.choices?.[0]?.message?.content ?? "");
}

/**
 * Grounded LLM phrasing for the interview avatar. The deterministic local twin
 * always answers first in the client; this route only rephrases the verified
 * portfolio context. Any failure returns { enhanced: false } so the client
 * silently keeps the local answer. Nothing is logged or stored.
 */
export async function POST(request: Request) {
  const provider = configuredLlmProvider();
  if (provider === "none") {
    return NextResponse.json({ enhanced: false, engine: "local" });
  }
  if (rateLimited(clientIp(request))) {
    return NextResponse.json({ enhanced: false, engine: "local", limited: true });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ enhanced: false, engine: "local", error: "invalid_json" }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ enhanced: false, engine: "local", error: "invalid_json" }, { status: 400 });
  }
  const raw = "question" in payload && typeof payload.question === "string" ? payload.question : "";
  const question = cleanQuestion(raw);
  if (question.length < 2) {
    return NextResponse.json({ enhanced: false, engine: "local", error: "empty_question" }, { status: 400 });
  }
  const locale = "locale" in payload && typeof payload.locale === "string" && isLocale(payload.locale) ? payload.locale : "en";
  const history = cleanHistory("history" in payload ? payload.history : undefined);
  const replyLanguage = detectLanguage(question);

  // Deterministic conversational handling for greetings, thanks and help —
  // instant, language-matched, and without an unprompted contact dump.
  const smallTalk = smallTalkOutcome(question);
  if (smallTalk) return NextResponse.json(smallTalk);

  // Guardrails are answered deterministically — an injection, prompt-extraction
  // request, off-topic task or sensitive/unclaimed question never reaches the LLM.
  const guard = detectGuardrail(question, claimedPortfolioText());
  if (guard) {
    return NextResponse.json({
      enhanced: true,
      engine: "local",
      answer: guardrailAnswer(replyLanguage, guard),
      intent: "general",
      followUps: followUpSuggestions("general", replyLanguage),
    });
  }

  const prompt = buildGroundedPrompt(locale, question, { history, replyLanguage });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    let answer = "";
    let engine: "gemini" | "pollinations" = provider;
    if (provider === "gemini") {
      answer = await askGemini(prompt.system, prompt.user, controller.signal);
      if (!answer && process.env.LLM_FALLBACK !== "0") {
        engine = "pollinations";
        answer = await askPollinations(prompt.system, prompt.user, controller.signal);
      }
    } else {
      answer = await askPollinations(prompt.system, prompt.user, controller.signal);
    }
    if (!answer) return NextResponse.json({ enhanced: false, engine: "local" });
    const intent = replyLanguage === "en" || replyLanguage === "es" ? detectIntent(question) : "general";
    return NextResponse.json({
      enhanced: true,
      engine,
      answer,
      followUps: followUpSuggestions(intent, replyLanguage),
    });
  } catch {
    return NextResponse.json({ enhanced: false, engine: "local" });
  } finally {
    clearTimeout(timer);
  }
}
