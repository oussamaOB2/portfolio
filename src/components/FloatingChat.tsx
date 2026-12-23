"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, CornerDownLeft, ExternalLink, Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { WhatsappIcon } from "@/components/BrandIcons";
import { answerQuestion, suggestedQuestions, type AssistantAnswer } from "@/lib/assistant";
import { buildTranscript, relayChatToOwner, whatsappShareUrl } from "@/lib/relay";
import { useQuest } from "@/components/QuestProvider";
import { site } from "@/data/portfolio";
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
};

const initial: Message = {
  id: 0,
  role: "assistant",
  text: "Hi, I'm Virtual Oussama — Oussama's AI twin. I know his projects, stack, experience, services and availability. Ask me anything, or go straight to WhatsApp.",
};

export function FloatingChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([initial]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [readAloud, setReadAloud] = useState(false);
  const [listening, setListening] = useState(false);
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const [synthesisSupported, setSynthesisSupported] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [relayState, setRelayState] = useState<"idle" | "sending" | "sent" | "fallback">("idle");
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  const idRef = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const stopSpeechRef = useRef<(() => void) | null>(null);
  const readAloudRef = useRef(false);
  const speakRef = useRef<(text: string) => void>(() => {});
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

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, busy]);

  // Welcome bubble from the avatar: once per session, after the opening curtain clears.
  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("ob-welcome-seen") === "1";
    } catch {
      // storage blocked: still show the welcome once per page load
    }
    if (seen) return;
    let shown = false;
    const reveal = () => {
      if (shown) return;
      shown = true;
      setWelcomeOpen(true);
    };
    const introVisible = () =>
      document.documentElement.dataset.intro !== "off" && Boolean(document.querySelector(".intro-root"));
    const onIntro = () => window.setTimeout(reveal, 900);
    window.addEventListener("intro-entered", onIntro);
    const first = window.setTimeout(() => {
      if (!introVisible()) reveal();
    }, 1200);
    const poll = window.setInterval(() => {
      if (shown) {
        window.clearInterval(poll);
        return;
      }
      if (!introVisible()) {
        window.clearInterval(poll);
        reveal();
      }
    }, 500);
    const stopPoll = window.setTimeout(() => window.clearInterval(poll), 20000);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(stopPoll);
      window.clearInterval(poll);
      window.removeEventListener("intro-entered", onIntro);
    };
  }, []);

  const dismissWelcome = useCallback(() => {
    setWelcomeOpen(false);
    try {
      sessionStorage.setItem("ob-welcome-seen", "1");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("open-chat", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("open-chat", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    stopSpeechRef.current?.();
    stopSpeechRef.current = null;
  }, []);

  const speakReply = useCallback(
    (text: string) => {
      if (!canSynthesizeSpeech()) return;
      stopSpeaking();
      stopSpeechRef.current = speakText(text, { rate: 1.02 });
    },
    [stopSpeaking],
  );

  useEffect(() => {
    speakRef.current = speakReply;
  }, [speakReply]);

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
        const botMessage: Message = { id: botId, role: "assistant", text: result.text, sources: result.sources };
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
        if (readAloudRef.current) speakRef.current(result.text);
      }, 320);
    },
    [busy, stopSpeaking, award, relayState, markContacted],
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening();
      return;
    }
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setVoiceNote("Voice input needs Chrome, Edge or Safari. You can type instead.");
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
      recognition.onstart = () => setListening(true);
      recognition.onresult = (event) => {
        let interim = "";
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          const t = r[0]?.transcript ?? "";
          if (r.isFinal) finalText += t;
          else interim += t;
        }
        if (interim) setInput(interim);
        if (finalText.trim()) {
          setListening(false);
          send(finalText.trim(), true);
        }
      };
      recognition.onerror = (event) => {
        setListening(false);
        recognitionRef.current = null;
        const msg = describeSpeechError(event.error);
        if (msg) setVoiceNote(msg);
      };
      recognition.onend = () => {
        recognitionRef.current = null;
        setListening(false);
      };
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNote("Voice input could not start. Check microphone permissions and try again.");
    }
  }, [listening, stopListening, stopSpeaking, send]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setWelcomeOpen(false);
          setOpen((v) => !v);
        }}
        className={`chat-launcher fixed bottom-4 right-4 z-[85] grid h-14 w-14 place-items-center overflow-visible rounded-full text-ct-crust shadow-[0_10px_30px_-8px_color-mix(in_srgb,var(--ct-mauve)_80%,transparent)] transition-transform hover:scale-105 active:scale-95 ${open ? "" : "chat-launcher-pulse"}`}
        aria-label={open ? "Close Virtual Oussama chat" : "Ask Virtual Oussama"}
        aria-expanded={open}
        aria-controls="floating-chat"
      >
        <span className="relative block h-full w-full overflow-hidden rounded-full border-2 border-ct-mauve/70 bg-ct-mantle">
          <Image
            src="/avatar-chat.webp"
            alt="Virtual Oussama"
            width={56}
            height={56}
            className={`h-full w-full object-cover transition-all ${open ? "scale-90 opacity-30" : ""}`}
            priority={false}
          />
          {open && (
            <span className="absolute inset-0 grid place-items-center bg-ct-crust/55 text-ct-mauve">
              <X size={20} aria-hidden />
            </span>
          )}
        </span>
        {!open && (
          <>
            <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-ct-base bg-ct-green pulse-dot" aria-hidden />
            <span className="chat-launcher-ring" aria-hidden />
          </>
        )}
      </button>

      {welcomeOpen && !open && (
        <div
          role="dialog"
          aria-label="Welcome from Virtual Oussama"
          className="card modal-card-in fixed bottom-20 right-3 z-[84] w-[min(17.5rem,calc(100vw-1.5rem))] overflow-hidden p-3 shadow-2xl shadow-ct-crust/70 sm:right-4"
        >
          <div className="flex items-center gap-2.5">
            <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-ct-mauve/60 bg-ct-mantle">
              <Image src="/avatar-chat.webp" alt="" width={36} height={36} className="h-full w-full object-cover" />
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-ct-mantle bg-ct-green" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold leading-tight text-ct-text">Hi, I&apos;m Virtual Oussama</p>
              <p className="truncate font-mono text-[10px] text-ct-green">online · replies with sources</p>
            </div>
            <button
              type="button"
              onClick={dismissWelcome}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-ct-subtext0 transition-colors hover:bg-ct-surface0 hover:text-ct-text"
              aria-label="Dismiss welcome"
            >
              <X size={14} aria-hidden />
            </button>
          </div>
          <p className="mt-2 text-xs leading-snug text-ct-subtext1">
            Ask me anything about Oussama — projects, stack, availability.
          </p>
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                dismissWelcome();
                setOpen(true);
              }}
              className="btn-primary-glow inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
            >
              <CornerDownLeft size={12} aria-hidden /> Ask me
            </button>
            <Link
              href="/#work"
              onClick={dismissWelcome}
              className="inline-flex items-center gap-1 rounded-lg border border-ct-surface1 px-2.5 py-1.5 text-xs font-medium text-ct-subtext1 transition-colors hover:border-ct-mauve hover:text-ct-mauve"
            >
              Work
            </Link>
            <a
              href={site.whatsapp}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                dismissWelcome();
                award("contact", 25, "Reached out");
                markContacted();
              }}
              className="grid h-8 w-8 place-items-center rounded-lg border border-ct-green/40 text-ct-green transition-colors hover:bg-ct-green/10"
              aria-label="WhatsApp Oussama"
              title="WhatsApp Oussama"
            >
              <WhatsappIcon width={13} height={13} aria-hidden />
            </a>
          </div>
        </div>
      )}

      {open && (
        <div
          id="floating-chat"
          role="dialog"
          aria-label="Virtual Oussama AI chat"
          className="card modal-card-in fixed bottom-20 right-4 z-[85] flex h-[480px] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden shadow-2xl shadow-ct-crust/70"
        >
          <div className="flex items-center justify-between gap-2 border-b border-ct-surface0/70 bg-ct-mantle/70 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full border border-ct-mauve/50 bg-ct-mantle">
                <Image src="/avatar-chat.webp" alt="" width={36} height={36} className="h-full w-full object-cover" />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border border-ct-mantle bg-ct-green" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">Virtual Oussama</p>
                <p className="font-mono text-[10px] text-ct-subtext0">AI twin · grounded · online</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  window.dispatchEvent(new CustomEvent("open-interview"));
                }}
                className="grid h-8 w-8 place-items-center rounded-lg border border-ct-mauve/40 text-ct-mauve transition-colors hover:bg-ct-mauve/10"
                title="Interview with Virtual Oussama"
                aria-label="Interview with Virtual Oussama"
              >
                <Sparkles size={14} aria-hidden />
              </button>
              <a
                href={whatsappShareUrl(buildTranscript(messages))}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  award("contact", 25, "Reached out");
                  markContacted();
                }}
                className="grid h-8 w-8 place-items-center rounded-lg border border-ct-green/40 text-ct-green transition-colors hover:bg-ct-green/10"
                title="Send this chat to Oussama on WhatsApp"
                aria-label="Send this chat to Oussama on WhatsApp"
              >
                <WhatsappIcon width={15} height={15} aria-hidden />
              </a>
              {synthesisSupported && (
                <button
                  type="button"
                  onClick={() => {
                    setReadAloud((on) => {
                      const next = !on;
                      if (!next) stopSpeaking();
                      return next;
                    });
                  }}
                  aria-pressed={readAloud}
                  className={`grid h-8 w-8 place-items-center rounded-lg border transition-colors ${
                    readAloud
                      ? "border-ct-mauve/50 bg-ct-mauve/15 text-ct-mauve"
                      : "border-ct-surface1 text-ct-subtext0 hover:text-ct-mauve"
                  }`}
                  title={readAloud ? "Spoken answers are on" : "Read answers aloud"}
                  aria-label={readAloud ? "Turn off spoken answers" : "Read answers aloud"}
                >
                  {readAloud ? <Volume2 size={14} aria-hidden /> : <VolumeX size={14} aria-hidden />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg border border-transparent text-ct-subtext0 transition-colors hover:border-ct-surface1 hover:text-ct-text"
                aria-label="Close chat"
              >
                <X size={16} aria-hidden />
              </button>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-3.5" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[88%] ${m.role === "user" ? "text-right" : ""}`}>
                  <div
                    className={`rounded-xl px-3 py-2 text-[13px] leading-relaxed ${
                      m.role === "user"
                        ? "bg-ct-blue/15 text-ct-text"
                        : "border border-ct-surface0/70 bg-ct-mantle/70 text-ct-subtext1"
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.role === "assistant" && m.sources && m.sources.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {m.sources.map((s) => (
                        <Link
                          key={s.id}
                          href={s.anchor}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 rounded-full border border-ct-surface1 px-2 py-0.5 font-mono text-[9.5px] text-ct-subtext0 hover:border-ct-blue hover:text-ct-blue"
                        >
                          {s.title} <ExternalLink size={8} aria-hidden />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-ct-surface0/70 bg-ct-mantle/70 px-3 py-2.5">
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
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {suggestedQuestions.slice(0, 4).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="rounded-full border border-ct-surface1 bg-ct-mantle/50 px-2.5 py-1 text-left font-mono text-[10px] text-ct-subtext1 transition-colors hover:border-ct-blue hover:text-ct-blue"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          {relayState === "sent" && (
            <p role="status" className="flex items-center gap-1.5 border-t border-ct-surface0/70 px-3.5 py-1.5 font-mono text-[10.5px] text-ct-green">
              <Check size={11} aria-hidden /> Chat forwarded to Oussama on WhatsApp
            </p>
          )}
          {relayState === "sending" && (
            <p role="status" className="border-t border-ct-surface0/70 px-3.5 py-1.5 font-mono text-[10.5px] text-ct-subtext0">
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
              className="flex items-center justify-center gap-1.5 border-t border-ct-surface0/70 bg-ct-green/10 px-3.5 py-2 font-mono text-[11px] font-medium text-ct-green transition-colors hover:bg-ct-green/20"
            >
              <Send size={11} aria-hidden /> Send this chat to Oussama on WhatsApp
            </a>
          )}
          {(voiceNote || listening) && (
            <p role="status" className="border-t border-ct-surface0/70 px-3.5 py-1.5 font-mono text-[10.5px] text-ct-peach">
              {listening ? "Listening… speak your question" : voiceNote}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-1.5 border-t border-ct-surface0/70 bg-ct-mantle/40 p-2.5"
          >
            <label htmlFor="floating-chat-input" className="sr-only">
              Ask Virtual Oussama a question
            </label>
            <input
              ref={inputRef}
              id="floating-chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? "Listening…" : "Ask Virtual Oussama…"}
              className="min-w-0 flex-1 rounded-lg border border-ct-surface1 bg-ct-base px-2.5 py-2 text-[13px] text-ct-text placeholder:text-ct-subtext0 focus:border-ct-mauve focus:outline-none"
            />
            <button
              type="button"
              onClick={toggleListening}
              disabled={busy}
              aria-label={listening ? "Stop voice input" : "Ask by voice"}
              title={recognitionSupported ? "Ask by voice" : "Voice input needs Chrome, Edge or Safari"}
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors disabled:opacity-40 ${
                listening
                  ? "border-ct-red/60 bg-ct-red/15 text-ct-red"
                  : "border-ct-surface1 text-ct-subtext1 hover:border-ct-mauve hover:text-ct-mauve"
              }`}
            >
              {listening ? <MicOff size={15} aria-hidden /> : <Mic size={15} aria-hidden />}
            </button>
            <button
              type="submit"
              disabled={!input.trim() || busy}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ct-mauve text-ct-crust transition-colors hover:bg-ct-lavender disabled:opacity-40"
              aria-label="Send question"
            >
              <CornerDownLeft size={15} aria-hidden />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
