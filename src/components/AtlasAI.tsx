"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AudioLines, Check, CornerDownLeft, ExternalLink, Mic, MicOff, Quote, Search, Send, ShieldCheck, User, Volume2, VolumeX } from "lucide-react";
import { WhatsappIcon } from "@/components/BrandIcons";
import { answerQuestion, followUpSuggestions, suggestedQuestions, type AssistantAnswer, type AssistantIntent } from "@/lib/assistant";
import { askOnline, type AskTurn } from "@/lib/ask";
import { buildTranscript, relayChatToOwner, whatsappShareUrl } from "@/lib/relay";
import { useQuest } from "@/components/QuestProvider";
import { canSynthesizeSpeech, speakText } from "@/lib/voice";
import { useVoiceInput } from "@/lib/useVoiceInput";
import { WordReveal } from "@/components/ui/WordReveal";

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  sources?: AssistantAnswer["sources"];
  fit?: AssistantAnswer["fit"];
  intent?: AssistantIntent;
  followUps?: string[];
};

const initial: Message = {
  id: 0,
  role: "assistant",
  text: "Hey — I'm Virtual Oussama, Oussama's AI twin. I answer from the published portfolio with citations, in English, French, Arabic or Spanish. Ask me about projects, stack, experience, services or availability.",
  intent: "greeting",
};

export function AtlasAI() {
  const [messages, setMessages] = useState<Message[]>([initial]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [readAloud, setReadAloud] = useState(false);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [synthesisSupported, setSynthesisSupported] = useState(false);
  const [relayState, setRelayState] = useState<"idle" | "sending" | "sent" | "fallback">("idle");

  const idRef = useRef(1);
  const messagesRef = useRef<Message[]>([initial]);
  const inputRef = useRef<HTMLInputElement>(null);
  const sendRef = useRef<(raw: string, viaVoice?: boolean) => void>(() => {});
  const stopSpeechRef = useRef<(() => void) | null>(null);
  const readAloudRef = useRef(false);
  const speakReplyRef = useRef<(text: string, id: number) => void>(() => {});
  const { award, markContacted } = useQuest();
  const voice = useVoiceInput({
    language: "en",
    messages: {
      listening: "Listening… speak your question",
      transcribing: "Transcribing your question…",
      unsupported: "Voice input is not supported in this browser. You can keep typing below.",
      permission: "Microphone permission is blocked. Allow the microphone in your browser settings and try again.",
      noMic: "No microphone was found on this device.",
      noSpeech: "I did not catch anything. Tap the microphone and try again.",
      failed: "I could not transcribe that. Tap the microphone and try again, or type instead.",
    },
    onTranscript: (text) => sendRef.current(text, true),
    disabled: busy,
  });

  useEffect(() => {
    // Feature detection only exists in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSynthesisSupported(canSynthesizeSpeech());
  }, []);

  useEffect(() => {
    readAloudRef.current = readAloud;
  }, [readAloud]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const stopSpeaking = useCallback(() => {
    stopSpeechRef.current?.();
    stopSpeechRef.current = null;
    setSpeakingId(null);
  }, []);

  const speakReply = useCallback(
    (text: string, id: number) => {
      if (!canSynthesizeSpeech()) return;
      stopSpeaking();
      setSpeakingId(id);
      stopSpeechRef.current = speakText(text, { rate: 1.02 });
      // SpeechSynthesis does not always fire reliable events across browsers; estimate end time.
      const estimatedMs = Math.min(90000, 1200 + text.length * 62);
      window.setTimeout(() => {
        setSpeakingId((current) => (current === id ? null : current));
      }, estimatedMs);
    },
    [stopSpeaking],
  );

  useEffect(() => {
    speakReplyRef.current = speakReply;
  }, [speakReply]);

  useEffect(() => {
    const focus = () => {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    window.addEventListener("focus-atlas", focus);
    return () => window.removeEventListener("focus-atlas", focus);
  }, []);

  // Stop any active speech when the component unmounts.
  useEffect(() => {
    return () => {
      stopSpeechRef.current?.();
      if (canSynthesizeSpeech()) window.speechSynthesis.cancel();
    };
  }, []);

  const send = useCallback(
    (raw: string, viaVoice = false) => {
      const q = raw.trim();
      if (!q || busy) return;
      const userId = idRef.current++;
      setMessages((m) => [...m, { id: userId, role: "user", text: q }]);
      setInput("");
      setBusy(true);
      stopSpeaking();
      award("ai", 15, viaVoice ? "Asked Virtual Oussama by voice" : "Asked Virtual Oussama");

      const history: AskTurn[] = messagesRef.current
        .filter((m) => m.text.trim().length > 0)
        .map((m) => ({ role: m.role, text: m.text }));
      window.setTimeout(() => {
        const result = answerQuestion(q, { history });
        const botId = idRef.current++;
        const botMessage: Message = {
          id: botId,
          role: "assistant",
          text: result.text,
          sources: result.sources,
          fit: result.fit,
          intent: result.intent,
          followUps: followUpSuggestions(result.intent),
        };
        setMessages((prev) => {
          const next = [...prev, botMessage];
          if (relayState === "idle") {
            setRelayState("sending");
            void relayChatToOwner(next)
              .then((outcome) => {
                if (outcome === "sent") {
                  setRelayState("sent");
                  markContacted();
                } else {
                  setRelayState("fallback");
                }
              })
              .catch(() => setRelayState("fallback"));
          }
          return next;
        });
        // The local grounded answer is shown immediately so the UI (and the
        // follow-up chips) stay responsive. The free LLM may rephrase it,
        // but speech starts ONCE: wait briefly for the LLM, then speak
        // whichever answer is on screen — never restart mid-sentence.
        setBusy(false);
        const canEnhance = result.intent !== "greeting" && result.intent !== "thanks" && result.intent !== "help";
        if (!canEnhance) {
          if (readAloudRef.current) speakReplyRef.current(result.text, botId);
          return;
        }
        void askOnline("en", q, history, 900).then((online) => {
          if (!online) {
            if (readAloudRef.current) speakReplyRef.current(result.text, botId);
            return;
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botId
                ? { ...m, text: online.answer, followUps: online.followUps.length > 0 ? online.followUps : m.followUps }
                : m,
            ),
          );
          if (readAloudRef.current) speakReplyRef.current(online.answer, botId);
        });
      }, 320);
    },
    [busy, stopSpeaking, award, relayState, markContacted],
  );

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const toggleReadAloud = () => {
    setReadAloud((on) => {
      const next = !on;
      if (!next) stopSpeaking();
      return next;
    });
  };

  const lastMessage = messages[messages.length - 1];
  const chips =
    lastMessage?.role === "assistant" && lastMessage.followUps && lastMessage.followUps.length > 0
      ? lastMessage.followUps
      : messages.length === 1
        ? suggestedQuestions.slice(0, 4)
        : [];

  const listeningHint = voice.listening
    ? "Listening… speak your question"
    : voice.transcribing
      ? "Transcribing your question…"
      : voice.note;

  return (
    <section id="atlas" data-cinema data-chapter="02" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div className="cin-rise">
          <p className="section-label mb-2" data-cin-reveal>AI twin · Virtual Oussama</p>
          <WordReveal as="h2" className="type-h2" text="An AI twin that answers for me" />
          <span className="cin-rule" aria-hidden />
          <WordReveal
            className="type-lead mt-3"
            text="Not a chatbot bolted on top. Virtual Oussama indexes the same content you see on this page and answers with citations — the retrieval pattern used in SmartDocs AI. He lives in the corner bubble on every page. Answers start from a local engine that runs in your browser; your question text and recent turns may be sent to a free LLM to rephrase the grounded answer, and microphone clips go to the transcription endpoint (Google Gemini) — nothing is stored or logged."
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("open-interview"))}
              className="btn btn-primary"
            >
              <AudioLines size={15} aria-hidden /> Start interviewing with Oussama
            </button>
            <span className="inline-flex items-center rounded-full border border-ct-surface1 px-2.5 py-1 font-mono text-xs text-ct-subtext0">
              EN · FR · AR voice clone · consent-gated
            </span>
          </div>

          <div className="mt-5 space-y-2.5" data-scroll-group>
            {[
              { icon: Search, t: "BM25-style retrieval", d: "Ranked passages from projects, experience, skills and FAQ" },
              { icon: Quote, t: "Grounded citations", d: "Every answer links back to the section it came from" },
              { icon: Mic, t: "Voice in & out", d: "Ask by microphone and hear answers spoken aloud — grounded facts, optional free-LLM phrasing" },
              { icon: ShieldCheck, t: "Grounded by design", d: "A local BM25 twin answers first; an optional free LLM only rephrases verified portfolio facts, with instant fallback" },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="flex gap-3 rounded-xl border border-ct-surface0/70 bg-ct-mantle/40 p-3">
                <Icon size={16} className="mt-0.5 shrink-0 text-ct-subtext1" aria-hidden />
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
                className="rounded-full border border-ct-surface1 bg-ct-mantle/50 px-3 py-1.5 text-left font-mono text-xs text-ct-subtext1 transition-colors hover:border-ct-blue hover:text-ct-blue"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="cin-sheen card reveal relative min-w-0 overflow-clip" data-scroll-card>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-ct-surface0/70 bg-ct-mantle/60 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="relative block h-8 w-8 shrink-0 overflow-hidden rounded-full border border-ct-mauve/50 bg-ct-mantle">
                <Image src="/avatar-chat.webp" alt="" width={32} height={32} className="h-full w-full object-cover" />
                <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-ct-mantle bg-ct-green" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-tight">Virtual Oussama</p>
                <p className="truncate font-mono text-xs text-ct-subtext0">AI twin · grounded · free LLM optional</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <a
                href={whatsappShareUrl(buildTranscript(messages))}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  award("contact", 25, "Reached out");
                  markContacted();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-ct-green/40 px-2 py-1 font-mono text-xs text-ct-green transition-colors hover:bg-ct-green/10"
                title="Send this chat to Oussama on WhatsApp"
              >
                <WhatsappIcon width={12} height={12} aria-hidden /> Send
              </a>
              {synthesisSupported && (
                <button
                  type="button"
                  onClick={toggleReadAloud}
                  aria-pressed={readAloud}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 font-mono text-xs transition-colors ${
                    readAloud
                      ? "border-ct-mauve/50 bg-ct-mauve/15 text-ct-mauve"
                      : "border-ct-surface1 text-ct-subtext0 hover:border-ct-mauve hover:text-ct-mauve"
                  }`}
                  title={readAloud ? "Spoken answers are on" : "Hear answers spoken aloud"}
                >
                  {readAloud ? <Volume2 size={11} aria-hidden /> : <VolumeX size={11} aria-hidden />}
                  Read aloud
                </button>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ct-green/30 bg-ct-green/10 px-2 py-0.5 font-mono text-xs text-ct-green">
                <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-ct-green" aria-hidden /> online
              </span>
            </div>
          </div>

          <div className="flex h-[340px] flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                <span
                  className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full ${
                    m.role === "user" ? "bg-ct-blue/15 text-ct-blue" : "border border-ct-mauve/40"
                  }`}
                  aria-hidden
                >
                  {m.role === "user" ? (
                    <User size={14} />
                  ) : (
                    <Image src="/avatar-chat.webp" alt="" width={28} height={28} className="h-full w-full rounded-full object-cover" />
                  )}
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

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {m.role === "assistant" && synthesisSupported && (
                      <button
                        type="button"
                        onClick={() => {
                          if (speakingId === m.id) {
                            stopSpeaking();
                            setReadAloud(false);
                          } else {
                            speakReply(m.text, m.id);
                          }
                        }}
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-xs transition-colors ${
                          speakingId === m.id
                            ? "border-ct-mauve/50 bg-ct-mauve/15 text-ct-mauve"
                            : "border-ct-surface1 text-ct-subtext0 hover:border-ct-mauve hover:text-ct-mauve"
                        }`}
                        title={speakingId === m.id ? "Stop reading this answer" : "Read this answer aloud"}
                      >
                        {speakingId === m.id ? <VolumeX size={10} aria-hidden /> : <Volume2 size={10} aria-hidden />}
                        {speakingId === m.id ? "Stop" : "Listen"}
                      </button>
                    )}
                    {m.sources && m.sources.length > 0 && (
                      <>
                        {m.sources.map((s) => (
                          <Link
                            key={s.id}
                            href={s.anchor}
                            className="inline-flex items-center gap-1 rounded-full border border-ct-surface1 px-2 py-0.5 font-mono text-xs text-ct-subtext0 transition-colors hover:border-ct-blue hover:text-ct-blue"
                          >
                            {s.title} <ExternalLink size={9} aria-hidden />
                          </Link>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {!busy && chips.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {chips.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="rounded-full border border-ct-surface1 bg-ct-mantle/50 px-2.5 py-1 text-left font-mono text-xs text-ct-subtext1 transition-colors hover:border-ct-blue hover:text-ct-blue"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            {busy && (
              <div className="flex gap-2.5">
                <span className="mt-0.5 block h-7 w-7 overflow-hidden rounded-full border border-ct-mauve/40 bg-ct-mantle" aria-hidden>
                  <Image src="/avatar-chat.webp" alt="" width={28} height={28} className="h-full w-full object-cover" />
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

          {relayState === "sent" && (
            <p role="status" className="flex items-center gap-1.5 border-t border-ct-surface0/70 px-4 py-2 font-mono text-xs text-ct-green">
              <Check size={12} aria-hidden /> Chat forwarded to Oussama on WhatsApp
            </p>
          )}
          {relayState === "sending" && (
            <p role="status" className="border-t border-ct-surface0/70 px-4 py-2 font-mono text-xs text-ct-subtext0">
              Forwarding chat to Oussama…
            </p>
          )}
          {relayState === "fallback" && (
            <a
              href={whatsappShareUrl(buildTranscript(messages))}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                award("contact", 25, "Reached out");
                markContacted();
              }}
              className="flex items-center justify-center gap-1.5 border-t border-ct-surface0/70 bg-ct-green/10 px-4 py-2 font-mono text-xs font-medium text-ct-green transition-colors hover:bg-ct-green/20"
            >
              <Send size={12} aria-hidden /> Send this chat to Oussama on WhatsApp
            </a>
          )}
          {(listeningHint || voice.listening || voice.transcribing) && (
            <p
              role="status"
              className={`border-t border-ct-surface0/70 px-4 py-2 font-mono text-xs ${
                voice.note ? "text-ct-peach" : "text-ct-mauve"
              }`}
            >
              {listeningHint}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex min-w-0 items-center gap-2 border-t border-ct-surface0/70 bg-ct-mantle/40 p-3"
          >
            <label htmlFor="atlas-input" className="sr-only">
              Ask Virtual Oussama a question
            </label>
            <input
              ref={inputRef}
              id="atlas-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={voice.listening ? "Listening…" : voice.transcribing ? "Transcribing…" : "Ask about projects, stack, availability…"}
              className="min-w-0 flex-1 rounded-lg border border-ct-surface1 bg-ct-base px-3 py-2.5 text-sm text-ct-text placeholder:text-ct-subtext0 focus:border-ct-mauve focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (voice.listening) voice.stop();
                else {
                  stopSpeaking();
                  voice.toggle();
                }
              }}
              disabled={busy || voice.transcribing}
              aria-pressed={voice.listening}
              aria-label={voice.listening ? "Stop voice input" : "Ask by voice"}
              title={voice.listening ? "Stop listening" : "Ask by voice"}
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                voice.listening
                  ? "border-ct-red/60 bg-ct-red/15 text-ct-red"
                  : "border-ct-surface1 text-ct-subtext1 hover:border-ct-mauve hover:text-ct-mauve"
              }`}
            >
              {voice.listening ? <MicOff size={16} aria-hidden /> : <Mic size={16} aria-hidden />}
            </button>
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
