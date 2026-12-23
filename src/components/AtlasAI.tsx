"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, CornerDownLeft, ExternalLink, Mic, MicOff, Send, Sparkles, User, Volume2, VolumeX } from "lucide-react";
import { WhatsappIcon } from "@/components/BrandIcons";
import { answerQuestion, suggestedQuestions, type AssistantAnswer } from "@/lib/assistant";
import { buildTranscript, relayChatToOwner, whatsappShareUrl } from "@/lib/relay";
import { useQuest } from "@/components/QuestProvider";
import {
  canRecognizeSpeech,
  canSynthesizeSpeech,
  describeSpeechError,
  getSpeechRecognition,
  recognitionLanguage,
  speakText,
  type SpeechRecognitionLike,
} from "@/lib/voice";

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
  text: "Hi, I'm Virtual Oussama — Oussama's AI twin. I run entirely in your browser, no API key or network calls. Ask me about projects, stack, experience, services or availability, and I'll cite the section I used.",
};

type VoiceStatus = "idle" | "starting" | "listening" | "denied";

export function AtlasAI() {
  const [messages, setMessages] = useState<Message[]>([initial]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [readAloud, setReadAloud] = useState(false);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");
  const [voiceNote, setVoiceNote] = useState("");
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const [synthesisSupported, setSynthesisSupported] = useState(false);
  const [relayState, setRelayState] = useState<"idle" | "sending" | "sent" | "fallback">("idle");

  const idRef = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const stopSpeechRef = useRef<(() => void) | null>(null);
  const readAloudRef = useRef(false);
  const speakReplyRef = useRef<(text: string, id: number) => void>(() => {});
  const { award, markContacted } = useQuest();

  useEffect(() => {
    // Feature detection only exists in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecognitionSupported(canRecognizeSpeech());
    setSynthesisSupported(canSynthesizeSpeech());
  }, []);

  useEffect(() => {
    readAloudRef.current = readAloud;
  }, [readAloud]);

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

  // Stop any active speech or recognition when the component unmounts.
  useEffect(() => {
    return () => {
      stopSpeechRef.current?.();
      recognitionRef.current?.abort();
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
      setVoiceNote("");
      stopSpeaking();
      award("ai", 15, viaVoice ? "Asked Virtual Oussama by voice" : "Asked Virtual Oussama");

      window.setTimeout(() => {
        const result = answerQuestion(q);
        const botId = idRef.current++;
        const botMessage: Message = {
          id: botId,
          role: "assistant",
          text: result.text,
          sources: result.sources,
          fit: result.fit,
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
        setBusy(false);
        if (readAloudRef.current) speakReplyRef.current(result.text, botId);
      }, 320);
    },
    [busy, stopSpeaking, award, relayState, markContacted],
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
    setVoiceStatus("idle");
  }, []);

  const startListening = useCallback(() => {
    if (listening) {
      stopListening();
      return;
    }
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setVoiceNote("Voice input needs Chrome, Edge or Safari. You can keep typing below.");
      return;
    }
    stopSpeaking();
    setVoiceNote("");
    try {
      const recognition = new Recognition();
      recognition.lang = recognitionLanguage(navigator.language);
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setListening(true);
        setVoiceStatus("listening");
      };

      recognition.onresult = (event) => {
        let interim = "";
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0]?.transcript ?? "";
          if (result.isFinal) finalText += transcript;
          else interim += transcript;
        }
        if (interim) setInput(interim);
        if (finalText.trim()) {
          setListening(false);
          setVoiceStatus("idle");
          send(finalText.trim(), true);
        }
      };

      recognition.onerror = (event) => {
        const error = event.error;
        setListening(false);
        recognitionRef.current = null;
        if (error === "not-allowed" || error === "service-not-allowed") setVoiceStatus("denied");
        else setVoiceStatus("idle");
        const message = describeSpeechError(error);
        if (message) setVoiceNote(message);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setListening(false);
        setVoiceStatus((s) => (s === "listening" ? "idle" : s));
      };

      recognitionRef.current = recognition;
      setVoiceStatus("starting");
      recognition.start();
    } catch {
      setListening(false);
      setVoiceStatus("idle");
      setVoiceNote("Voice input could not start. Check microphone permissions and try again.");
    }
  }, [listening, stopListening, stopSpeaking, send]);

  const toggleReadAloud = () => {
    setReadAloud((on) => {
      const next = !on;
      if (!next) stopSpeaking();
      return next;
    });
  };

  const listeningHint =
    voiceStatus === "starting"
      ? "Requesting microphone…"
      : voiceStatus === "listening"
        ? "Listening… speak your question"
        : voiceNote;

  return (
    <section id="atlas" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div>
          <p className="section-label mb-2">AI twin · Virtual Oussama</p>
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            An AI twin that answers for me
          </h2>
          <p className="mt-3 text-ct-subtext1">
            Not a chatbot bolted on top. Virtual Oussama indexes the same content you see on this page and answers with citations — the retrieval pattern used in SmartDocs AI. He lives in the corner bubble on every page, runs client-side, and nothing you type leaves the browser.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("open-interview"))}
              className="btn btn-primary"
            >
              <Sparkles size={15} aria-hidden /> Interview with Virtual Oussama
            </button>
            <span className="inline-flex items-center rounded-full border border-ct-surface1 px-2.5 py-1 font-mono text-[10.5px] text-ct-subtext0">
              EN · FR · AR voice clone · consent-gated
            </span>
          </div>

          <div className="mt-5 space-y-2.5" data-scroll-group>
            {[
              ["BM25-style retrieval", "Ranked passages from projects, experience, skills and FAQ"],
              ["Grounded citations", "Every answer links back to the section it came from"],
              ["Voice in & out", "Ask by microphone and hear answers spoken with the browser's voice engine"],
              ["Zero network calls", "Works offline once the page is loaded — voice uses your device's speech APIs"],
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

        <div className="card reveal overflow-hidden" data-scroll-card>
          <div className="flex items-center justify-between gap-2 border-b border-ct-surface0/70 bg-ct-mantle/60 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="relative block h-8 w-8 shrink-0 overflow-hidden rounded-full border border-ct-mauve/50 bg-ct-mantle">
                <Image src="/avatar-chat.webp" alt="" width={32} height={32} className="h-full w-full object-cover" />
                <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-ct-mantle bg-ct-green" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">Virtual Oussama</p>
                <p className="font-mono text-[10px] text-ct-subtext0">AI twin · grounded · no network</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href={whatsappShareUrl(buildTranscript(messages))}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  award("contact", 25, "Reached out");
                  markContacted();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-ct-green/40 px-2 py-1 font-mono text-[10px] text-ct-green transition-colors hover:bg-ct-green/10"
                title="Send this chat to Oussama on WhatsApp"
              >
                <WhatsappIcon width={12} height={12} aria-hidden /> Send
              </a>
              {synthesisSupported && (
                <button
                  type="button"
                  onClick={toggleReadAloud}
                  aria-pressed={readAloud}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 font-mono text-[10px] transition-colors ${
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
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ct-green/30 bg-ct-green/10 px-2 py-0.5 font-mono text-[10px] text-ct-green">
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
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] transition-colors ${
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
                            className="inline-flex items-center gap-1 rounded-full border border-ct-surface1 px-2 py-0.5 font-mono text-[10px] text-ct-subtext0 transition-colors hover:border-ct-blue hover:text-ct-blue"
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
            <p role="status" className="flex items-center gap-1.5 border-t border-ct-surface0/70 px-4 py-2 font-mono text-[11px] text-ct-green">
              <Check size={12} aria-hidden /> Chat forwarded to Oussama on WhatsApp
            </p>
          )}
          {relayState === "sending" && (
            <p role="status" className="border-t border-ct-surface0/70 px-4 py-2 font-mono text-[11px] text-ct-subtext0">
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
              className="flex items-center justify-center gap-1.5 border-t border-ct-surface0/70 bg-ct-green/10 px-4 py-2 font-mono text-[11px] font-medium text-ct-green transition-colors hover:bg-ct-green/20"
            >
              <Send size={12} aria-hidden /> Send this chat to Oussama on WhatsApp
            </a>
          )}
          {(listeningHint || listening) && (
            <p
              role="status"
              className={`border-t border-ct-surface0/70 px-4 py-2 font-mono text-[11px] ${
                voiceStatus === "denied" || voiceNote ? "text-ct-peach" : "text-ct-mauve"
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
            className="flex items-center gap-2 border-t border-ct-surface0/70 bg-ct-mantle/40 p-3"
          >
            <label htmlFor="atlas-input" className="sr-only">
              Ask Virtual Oussama a question
            </label>
            <input
              ref={inputRef}
              id="atlas-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? "Listening…" : "Ask about projects, stack, availability…"}
              className="min-w-0 flex-1 rounded-lg border border-ct-surface1 bg-ct-base px-3 py-2.5 text-sm text-ct-text placeholder:text-ct-subtext0 focus:border-ct-mauve focus:outline-none"
            />
            <button
              type="button"
              onClick={startListening}
              disabled={busy}
              aria-pressed={listening}
              aria-label={listening ? "Stop voice input" : recognitionSupported ? "Ask by voice" : "Voice input unavailable in this browser"}
              title={
                recognitionSupported
                  ? listening
                    ? "Stop listening"
                    : "Ask by voice"
                  : "Voice input needs Chrome, Edge or Safari — type instead"
              }
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                listening
                  ? "border-ct-red/60 bg-ct-red/15 text-ct-red"
                  : recognitionSupported
                    ? "border-ct-surface1 text-ct-subtext1 hover:border-ct-mauve hover:text-ct-mauve"
                    : "border-ct-surface0 text-ct-subtext0"
              }`}
            >
              {listening ? <MicOff size={16} aria-hidden /> : <Mic size={16} aria-hidden />}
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
