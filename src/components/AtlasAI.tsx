"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, CornerDownLeft, ExternalLink, Sparkles, User } from "lucide-react";
import { answerQuestion, suggestedQuestions, type AssistantAnswer } from "@/lib/assistant";
import { useQuest } from "@/components/QuestProvider";

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  sources?: AssistantAnswer["sources"];
  fit?: AssistantAnswer["fit"];
};

const initial: Message = {
  id: 0,
  role: "assistant",
  text: "Hi, I'm Atlas AI — Oussama's grounded portfolio assistant. I run entirely in your browser, no API key or network calls. Ask me about projects, stack, experience or availability, and I'll cite the section I used.",
};

export function AtlasAI() {
  const [messages, setMessages] = useState<Message[]>([initial]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const idRef = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const { award } = useQuest();

  useEffect(() => {
    const focus = () => {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    window.addEventListener("focus-atlas", focus);
    return () => window.removeEventListener("focus-atlas", focus);
  }, []);

  const send = (raw: string) => {
    const q = raw.trim();
    if (!q || busy) return;
    const userId = idRef.current++;
    setMessages((m) => [...m, { id: userId, role: "user", text: q }]);
    setInput("");
    setBusy(true);
    award("ai", 15, "Asked Atlas AI");

    window.setTimeout(() => {
      const result = answerQuestion(q);
      const botId = idRef.current++;
      setMessages((m) => [
        ...m,
        { id: botId, role: "assistant", text: result.text, sources: result.sources, fit: result.fit },
      ]);
      setBusy(false);
    }, 320);
  };

  return (
    <section id="atlas" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div>
          <p className="section-label mb-2">Atlas AI</p>
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            A grounded assistant for recruiters
          </h2>
          <p className="mt-3 text-ct-subtext1">
            Not a chatbot bolted on top. Atlas AI indexes the same content you see on this page and answers with citations — the retrieval pattern used in SmartDocs AI. It runs client-side, so nothing you type leaves the browser.
          </p>

          <div className="mt-5 space-y-2.5">
            {[
              ["BM25-style retrieval", "Ranked passages from projects, experience, skills and FAQ"],
              ["Grounded citations", "Every answer links back to the section it came from"],
              ["Role–fit scoring", "Weighted matching for six engineering roles"],
              ["Zero network calls", "Works offline once the page is loaded"],
            ].map(([t, d]) => (
              <div key={t} className="flex gap-3 rounded-xl border border-ct-surface0/70 bg-ct-mantle/40 p-3">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-ct-yellow" aria-hidden />
                <div>
                  <p className="text-sm font-semibold text-ct-text">{t}</p>
                  <p className="text-xs leading-relaxed text-ct-subtext0">{d}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => send(q)}
                className="rounded-full border border-ct-surface1 bg-ct-mantle/50 px-3 py-1.5 text-left font-mono text-[11px] text-ct-subtext1 transition-colors hover:border-ct-blue hover:text-ct-blue"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="card reveal overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-ct-surface0/70 bg-ct-mantle/60 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-ct-mauve/15 text-ct-mauve">
                <Bot size={15} aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">Atlas AI</p>
                <p className="font-mono text-[10px] text-ct-subtext0">local · grounded · no network</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ct-green/30 bg-ct-green/10 px-2 py-0.5 font-mono text-[10px] text-ct-green">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-ct-green" aria-hidden /> online
            </span>
          </div>

          <div className="flex h-[340px] flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                <span
                  className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${
                    m.role === "user" ? "bg-ct-blue/15 text-ct-blue" : "bg-ct-mauve/15 text-ct-mauve"
                  }`}
                  aria-hidden
                >
                  {m.role === "user" ? <User size={14} /> : <Bot size={14} />}
                </span>
                <div className={`max-w-[85%] ${m.role === "user" ? "text-right" : ""}`}>
                  <div
                    className={`rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "bg-ct-blue/15 text-ct-text"
                        : "border border-ct-surface0/70 bg-ct-mantle/70 text-ct-subtext1"
                    }`}
                  >
                    {m.text}
                  </div>

                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {m.sources.map((s) => (
                        <a
                          key={s.id}
                          href={s.anchor}
                          className="inline-flex items-center gap-1 rounded-full border border-ct-surface1 px-2 py-0.5 font-mono text-[10px] text-ct-subtext0 transition-colors hover:border-ct-blue hover:text-ct-blue"
                        >
                          {s.title} <ExternalLink size={9} aria-hidden />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex gap-2.5">
                <span className="mt-0.5 grid h-7 w-7 place-items-center rounded-lg bg-ct-mauve/15 text-ct-mauve" aria-hidden>
                  <Bot size={14} />
                </span>
                <div className="rounded-xl border border-ct-surface0/70 bg-ct-mantle/70 px-3.5 py-3">
                  <span className="flex gap-1" aria-label="Atlas is thinking">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="thinking-dot h-1.5 w-1.5 rounded-full bg-ct-mauve"
                        style={{ animationDelay: `${i * 150}ms` }}
                      />
                    ))}
                  </span>
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-ct-surface0/70 bg-ct-mantle/40 p-3"
          >
            <label htmlFor="atlas-input" className="sr-only">
              Ask Atlas AI a question
            </label>
            <input
              ref={inputRef}
              id="atlas-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about projects, stack, availability…"
              className="min-w-0 flex-1 rounded-lg border border-ct-surface1 bg-ct-base px-3 py-2.5 text-sm text-ct-text placeholder:text-ct-subtext0 focus:border-ct-mauve focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-ct-mauve text-ct-crust transition-colors hover:bg-ct-lavender disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send question"
            >
              <CornerDownLeft size={16} aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
