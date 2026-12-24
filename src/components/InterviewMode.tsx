"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, CornerDownLeft, ExternalLink, Mic, MicOff, ShieldCheck, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { WhatsappIcon } from "@/components/BrandIcons";
import { Avatar3D } from "@/components/Avatar3D";
import { buildInterviewAnswer, interviewStarters, spokenAnswer } from "@/lib/interview";
import { createSpeechEnvelope, rmsLevel, type SpeechEnvelope } from "@/lib/lipsync";
import { askOnline } from "@/lib/ask";
import { buildTranscript, relayChatToOwner, whatsappShareUrl } from "@/lib/relay";
import { useQuest } from "@/components/QuestProvider";
import { site } from "@/data/portfolio";
import { isLocale, LOCALE_LABEL, type Locale } from "@/lib/i18n";
import {
  canRecognizeSpeech,
  canSynthesizeSpeech,
  describeSpeechError,
  getSpeechRecognition,
  SPEECH_LOCALE,
  speakText,
  type SpeechRecognitionLike,
} from "@/lib/voice";

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  sources?: { id: string; title: string; anchor: string }[];
};

type VoiceEngine = "checking" | "voicestudio" | "browser" | "none";

export type InterviewCopy = {
  open: string;
  title: string;
  subtitle: string;
  language: string;
  consentTitle: string;
  consentBody: string;
  consentLabel: string;
  syntheticNote: string;
  engineCloned: string;
  engineBrowser: string;
  engineNone: string;
  engineChecking: string;
  fallbackNote: string;
  starterLabel: string;
  inputAria: string;
  placeholder: string;
  micAria: string;
  micStopAria: string;
  sendAria: string;
  listening: string;
  thinking: string;
  speaking: string;
  idle: string;
  close: string;
  initial: string;
  readAloud: string;
  soundOn: string;
  soundOff: string;
  noConsentWarning: string;
  privacyNote: string;
  whatsapp: string;
  restart: string;
};

export const INTERVIEW_COPY: Record<Locale, InterviewCopy> = {
  en: {
    open: "Start mock interview",
    title: "Interview with Virtual Oussama",
    subtitle: "Voice-cloned AI twin · grounded answers · EN / FR / AR",
    language: "Interview language",
    consentTitle: "Voice-cloning consent",
    consentBody:
      "The voice you are about to hear is a synthetic clone of Oussama's voice, generated only for this portfolio. Your microphone audio is processed by the browser speech engine and is never stored or uploaded.",
    consentLabel: "I understand this is a synthetic voice and consent to hearing the cloned voice.",
    syntheticNote: "Synthetic voice · not a real recording · answers come from the published portfolio.",
    engineCloned: "Cloned voice (local VoiceStudio)",
    engineBrowser: "Browser speech engine",
    engineNone: "No speech engine available",
    engineChecking: "Checking voice engine…",
    fallbackNote: "Local clone backend not detected — using the browser's on-device voice.",
    starterLabel: "Quick questions",
    inputAria: "Ask a question in the mock interview",
    placeholder: "Ask your interview question…",
    micAria: "Ask by voice",
    micStopAria: "Stop voice input",
    sendAria: "Send question",
    listening: "Listening… speak your question",
    thinking: "Virtual Oussama is preparing an answer…",
    speaking: "Speaking…",
    idle: "Ready for your question",
    close: "Close interview",
    initial:
      "Welcome to the interview. I'm Virtual Oussama — Oussama's grounded AI twin. Pick a language, ask about projects, experience, AI agents or availability, and I'll answer with sources.",
    readAloud: "Hear answers",
    soundOn: "Voice is on",
    soundOff: "Voice is muted",
    noConsentWarning: "Tick the consent box to enable the cloned voice. Answers will stay in text until then.",
    privacyNote: "No recordings saved · no signup. Your question text is sent to a free LLM only to rephrase the grounded answer; microphone audio never leaves the device.",
    whatsapp: "Send transcript to Oussama on WhatsApp",
    restart: "Restart interview",
  },
  fr: {
    open: "Démarrer l'entretien",
    title: "Entretien avec Virtual Oussama",
    subtitle: "Jumeau IA en voix clonée · réponses ancrées · EN / FR / AR",
    language: "Langue de l'entretien",
    consentTitle: "Consentement au clonage vocal",
    consentBody:
      "La voix que vous allez entendre est un clone synthétique de la voix d'Oussama, généré uniquement pour ce portfolio. L'audio de votre microphone est traité par le moteur vocal du navigateur et n'est jamais stocké ni envoyé.",
    consentLabel: "Je comprends qu'il s'agit d'une voix de synthèse et je consens à entendre la voix clonée.",
    syntheticNote: "Voix de synthèse · ne correspond pas à un enregistrement réel · réponses fondées sur le portfolio publié.",
    engineCloned: "Voix clonée (VoiceStudio local)",
    engineBrowser: "Moteur vocal du navigateur",
    engineNone: "Aucun moteur vocal disponible",
    engineChecking: "Vérification du moteur vocal…",
    fallbackNote: "Backend de clonage local non détecté — utilisation de la voix du navigateur.",
    starterLabel: "Questions rapides",
    inputAria: "Poser une question dans l'entretien simulé",
    placeholder: "Posez votre question d'entretien…",
    micAria: "Poser la question à la voix",
    micStopAria: "Arrêter l'entrée vocale",
    sendAria: "Envoyer la question",
    listening: "J'écoute… posez votre question",
    thinking: "Virtual Oussama prépare une réponse…",
    speaking: "Parle…",
    idle: "Prêt pour votre question",
    close: "Fermer l'entretien",
    initial:
      "Bienvenue dans l'entretien. Je suis Virtual Oussama — le jumeau IA ancré d'Oussama. Choisissez une langue, posez des questions sur les projets, l'expérience, les agents IA ou la disponibilité, et je répondrai avec des sources.",
    readAloud: "Écouter les réponses",
    soundOn: "Voix activée",
    soundOff: "Voix coupée",
    noConsentWarning: "Cochez la case de consentement pour activer la voix clonée. Les réponses restent en texte en attendant.",
    privacyNote: "Aucun enregistrement conservé · sans inscription. Le texte de votre question est envoyé à un LLM gratuit uniquement pour reformuler la réponse sourcée ; l'audio du micro ne quitte jamais l'appareil.",
    whatsapp: "Envoyer la transcription à Oussama sur WhatsApp",
    restart: "Recommencer l'entretien",
  },
  ar: {
    open: "ابدأ مقابلة تجريبية",
    title: "مقابلة مع Virtual Oussama",
    subtitle: "توأم ذكي بصوت مستنسخ · إجابات موثّقة · EN / FR / AR",
    language: "لغة المقابلة",
    consentTitle: "الموافقة على استنساخ الصوت",
    consentBody:
      "الصوت الذي ستسمعه هو نسخة تركيبية من صوت أسامة، أُنشئت لهذا المعرض فقط. صوت الميكروفون يُعالج عبر محرك الكلام في المتصفح ولا يُخزَّن ولا يُرفع إلى أي خادم.",
    consentLabel: "أفهم أن هذا صوت تركيبي وأوافق على سماع الصوت المستنسخ.",
    syntheticNote: "صوت تركيبي · ليس تسجيلًا حقيقيًا · الإجابات مبنية على محتوى المعرض المنشور.",
    engineCloned: "صوت مستنسخ (VoiceStudio محلي)",
    engineBrowser: "محرك الكلام في المتصفح",
    engineNone: "لا يوجد محرك كلام متاح",
    engineChecking: "جارٍ التحقق من محرك الصوت…",
    fallbackNote: "لم يُعثر على خادم الاستنساخ المحلي — يُستخدم صوت المتصفح.",
    starterLabel: "أسئلة سريعة",
    inputAria: "اطرح سؤالًا في المقابلة التجريبية",
    placeholder: "اكتب سؤال المقابلة…",
    micAria: "اسأل بالصوت",
    micStopAria: "إيقاف الإدخال الصوتي",
    sendAria: "إرسال السؤال",
    listening: "أستمع… تحدّث بسؤالك",
    thinking: "Virtual Oussama يجهّز الإجابة…",
    speaking: "يتحدث…",
    idle: "جاهز لسؤالك",
    close: "إغلاق المقابلة",
    initial:
      "مرحبًا بك في المقابلة. أنا Virtual Oussama — التوأم الذكي الموثّق لأسامة. اختر اللغة واسأل عن المشاريع أو الخبرة أو وكلاء الذكاء الاصطناعي أو التوفر، وسأجيب مع المصادر.",
    readAloud: "سماع الإجابات",
    soundOn: "الصوت مفعّل",
    soundOff: "الصوت مكتوم",
    noConsentWarning: "فعّل مربع الموافقة لتمكين الصوت المستنسخ. تبقى الإجابات نصية حتى ذلك الحين.",
    privacyNote: "لا تُحفظ التسجيلات · بدون تسجيل. يُرسَل نص سؤالك فقط إلى نموذج ذكاء اصطناعي مجاني لإعادة صياغة الإجابة الموثّقة؛ أما صوت الميكروفون فلا يغادر جهازك أبدًا.",
    whatsapp: "أرسل النص إلى أسامة على واتساب",
    restart: "إعادة المقابلة",
  },
};

const CONSENT_KEY = "ob-voice-consent-v1";

type AudioAnalyser = {
  context: AudioContext;
  analyser: AnalyserNode;
  data: Uint8Array;
  stop: () => void;
};

/** Creates a Web Audio chain: <audio> -> MediaElementSource -> Analyser -> speakers. */
function attachAnalyser(audio: HTMLAudioElement): AudioAnalyser | null {
  const Ctor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    const context = new Ctor();
    const source = context.createMediaElementSource(audio);
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    const data = new Uint8Array(analyser.fftSize);
    source.connect(analyser);
    analyser.connect(context.destination);
    void context.resume();
    return {
      context,
      analyser,
      data,
      stop: () => {
        try {
          source.disconnect();
          analyser.disconnect();
        } catch {
          // already disconnected
        }
        void context.close().catch(() => {});
      },
    };
  } catch {
    return null;
  }
}

function detectLocale(): Locale {
  if (typeof document === "undefined") return "en";
  const attr = document.documentElement.lang;
  return isLocale(attr) ? attr : "en";
}

export function InterviewMode({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [lang, setLang] = useState<Locale>(() => detectLocale());
  const copy = INTERVIEW_COPY[lang];
  const [messages, setMessages] = useState<Message[]>(() => [{ id: 0, role: "assistant", text: INTERVIEW_COPY.en.initial }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [readAloud, setReadAloud] = useState(true);
  const [consent, setConsent] = useState(false);
  const [engine, setEngine] = useState<VoiceEngine>("checking");
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const [relayState, setRelayState] = useState<"idle" | "sending" | "sent" | "fallback">("idle");
  const [llmEngine, setLlmEngine] = useState<"checking" | "gemini" | "pollinations" | "local">("checking");

  const idRef = useRef(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const stopSpeechRef = useRef<(() => void) | null>(null);
  const analyserRef = useRef<AudioAnalyser | null>(null);
  const envelopeRef = useRef<SpeechEnvelope | null>(null);
  const speechStartRef = useRef(0);
  const speechActiveRef = useRef(false);
  const micRef = useRef<{ context: AudioContext; analyser: AnalyserNode; data: Uint8Array; stream: MediaStream } | null>(null);
  const listeningRef = useRef(false);
  const [avatarReady, setAvatarReady] = useState(false);
  const readAloudRef = useRef(true);
  const langRef = useRef<Locale>(lang);
  const consentRef = useRef(false);
  const engineRef = useRef<VoiceEngine>("checking");
  const { award, markContacted } = useQuest();

  useEffect(() => {
    readAloudRef.current = readAloud;
  }, [readAloud]);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);
  useEffect(() => {
    consentRef.current = consent;
  }, [consent]);
  useEffect(() => {
    engineRef.current = engine;
  }, [engine]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecognitionSupported(canRecognizeSpeech());
    if (typeof document !== "undefined") {
      const attr = document.documentElement.lang;
      if (isLocale(attr)) setLang(attr);
    }
    try {
      setConsent(sessionStorage.getItem(CONSENT_KEY) === "1");
    } catch {
      // storage blocked
    }
  }, []);

  // Probe the optional local VoiceStudio backend once per open.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/tts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { configured: false }))
      .then((body: { configured?: boolean }) => {
        if (cancelled) return;
        if (body.configured) setEngine("voicestudio");
        else setEngine(canSynthesizeSpeech() ? "browser" : "none");
      })
      .catch(() => {
        if (!cancelled) setEngine(canSynthesizeSpeech() ? "browser" : "none");
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, busy]);

  // Restore page scroll when the dialog closes and stop media/recognition.
  useEffect(() => {
    if (!open) return;
    const previousBody = document.body.style.overflow;
    const previousHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousHtml;
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      stopSpeechRef.current?.();
      stopSpeechRef.current = null;
      audioRef.current?.pause();
      analyserRef.current?.stop();
      analyserRef.current = null;
      speechActiveRef.current = false;
      envelopeRef.current = null;
      listeningRef.current = false;
      micRef.current?.stream.getTracks().forEach((track) => track.stop());
      micRef.current?.analyser.disconnect();
      void micRef.current?.context.close().catch(() => {});
      micRef.current = null;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [open, onClose]);

  const stopAudio = useCallback(() => {
    stopSpeechRef.current?.();
    stopSpeechRef.current = null;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    analyserRef.current?.stop();
    analyserRef.current = null;
    envelopeRef.current = null;
    speechActiveRef.current = false;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (canSynthesizeSpeech()) window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, []);

  const stopMicAnalyser = useCallback(() => {
    const mic = micRef.current;
    micRef.current = null;
    if (!mic) return;
    mic.stream.getTracks().forEach((track) => track.stop());
    mic.analyser.disconnect();
    void mic.context.close().catch(() => {});
  }, []);

  /** Amplitude 0..1 for the 3D avatar: speaking audio first, then the interviewer's live mic. */
  const getAmplitude = useCallback((): number => {
    if (speechActiveRef.current) {
      const analyser = analyserRef.current;
      if (analyser) {
        analyser.analyser.getByteTimeDomainData(analyser.data as Uint8Array<ArrayBuffer>);
        return rmsLevel(analyser.data, true);
      }
      const env = envelopeRef.current;
      return env ? env.sample(performance.now() - speechStartRef.current) : 0;
    }
    // While the interviewer talks, the avatar's rings and mouth micro-move with their voice level.
    if (listeningRef.current) {
      const mic = micRef.current;
      if (mic) {
        mic.analyser.getByteTimeDomainData(mic.data as Uint8Array<ArrayBuffer>);
        return rmsLevel(mic.data, true) * 0.45;
      }
    }
    return 0;
  }, []);

  const speak = useCallback(
    async (text: string, id: number) => {
      stopAudio();
      if (!readAloudRef.current) return;
      const locale = langRef.current;
      const clean = spokenAnswer(text);
      if (!clean) return;
      setSpeakingId(id);

      const speakBrowser = () => {
        if (!canSynthesizeSpeech()) {
          setSpeakingId(null);
          return;
        }
        // SpeechSynthesis output is not inspectable, so drive the 3D mouth with a deterministic envelope.
        const envelope = createSpeechEnvelope(clean);
        envelopeRef.current = envelope;
        speechStartRef.current = performance.now();
        speechActiveRef.current = true;
        const timeout = window.setTimeout(() => {
          speechActiveRef.current = false;
          envelopeRef.current = null;
          setSpeakingId((cur) => (cur === id ? null : cur));
        }, envelope.durationMs + 150);
        stopSpeechRef.current = speakText(clean, {
          lang: locale,
          rate: locale === "ar" ? 0.98 : 1.03,
          onEnd: () => {
            window.clearTimeout(timeout);
            speechActiveRef.current = false;
            envelopeRef.current = null;
            setSpeakingId((cur) => (cur === id ? null : cur));
          },
        });
      };

      const useClone = engineRef.current === "voicestudio" && consentRef.current;
      if (!useClone) {
        speakBrowser();
        return;
      }

      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean, language: locale, format: "mp3", consent: consentRef.current }),
        });
        if (!res.ok) {
          speakBrowser();
          return;
        }
        const blob = await res.blob();
        if (blob.size === 0) {
          speakBrowser();
          return;
        }
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;
        const audio = new Audio(url);
        audio.crossOrigin = "anonymous";
        audioRef.current = audio;
        // Real audio-reactive lip-sync: route the cloned voice through a Web Audio analyser.
        const analyser = attachAnalyser(audio);
        analyserRef.current = analyser;
        speechActiveRef.current = true;
        const endSpeech = () => {
          speechActiveRef.current = false;
          analyserRef.current?.stop();
          analyserRef.current = null;
          setSpeakingId((cur) => (cur === id ? null : cur));
        };
        audio.onended = endSpeech;
        audio.onerror = () => {
          speechActiveRef.current = false;
          analyserRef.current?.stop();
          analyserRef.current = null;
          speakBrowser();
        };
        await audio.play();
      } catch {
        speakBrowser();
      }
    },
    [stopAudio],
  );

  const send = useCallback(
    (raw: string, viaVoice = false) => {
      const q = raw.trim();
      if (!q || busy) return;
      const userId = idRef.current++;
      setMessages((prev) => [...prev, { id: userId, role: "user", text: q }]);
      setInput("");
      setBusy(true);
      setVoiceNote("");
      stopAudio();
      award("ai", 15, viaVoice ? "Asked Virtual Oussama by voice" : "Asked Virtual Oussama");

      window.setTimeout(() => {
        const locale = langRef.current;
        const result = buildInterviewAnswer(locale, q);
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
        void speak(result.text, botId);
        // Optional free-LLM rephrasing of the same grounded facts. The local
        // answer is already on screen and spoken; if the online reply arrives
        // in time, swap the text and restart speech once. Any failure is silent.
        const askedAt = performance.now();
        void askOnline(locale, q).then((online) => {
          if (!online) {
            setLlmEngine("local");
            return;
          }
          setLlmEngine(online.engine);
          setMessages((prev) => prev.map((m) => (m.id === botId ? { ...m, text: online.answer } : m)));
          // Only re-speak if the swap happened early enough that the interviewer
          // did not hear most of the local text.
          if (performance.now() - askedAt < 1500) {
            void speak(online.answer, botId);
          }
        });
      }, 300);
    },
    [busy, stopAudio, award, relayState, markContacted, speak],
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    listeningRef.current = false;
    stopMicAnalyser();
    setListening(false);
  }, [stopMicAnalyser]);

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening();
      return;
    }
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setVoiceNote(INTERVIEW_COPY[langRef.current].micAria + " — Chrome, Edge or Safari required.");
      return;
    }
    stopAudio();
    setVoiceNote("");
    try {
      const recognition = new Recognition();
      recognition.lang = SPEECH_LOCALE[langRef.current];
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => {
        listeningRef.current = true;
        setListening(true);
      };
      // Optional live mic level for avatar reactivity; failure is non-fatal.
      if (navigator.mediaDevices?.getUserMedia) {
        void navigator.mediaDevices
          .getUserMedia({ audio: true })
          .then((stream) => {
            if (!listeningRef.current) {
              stream.getTracks().forEach((t) => t.stop());
              return;
            }
            const Ctor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctor) {
              stream.getTracks().forEach((t) => t.stop());
              return;
            }
            try {
              const context = new Ctor();
              const source = context.createMediaStreamSource(stream);
              const analyser = context.createAnalyser();
              analyser.fftSize = 128;
              analyser.smoothingTimeConstant = 0.7;
              source.connect(analyser);
              micRef.current = { context, analyser, data: new Uint8Array(analyser.fftSize), stream };
            } catch {
              stream.getTracks().forEach((t) => t.stop());
            }
          })
          .catch(() => {});
      }
      recognition.onresult = (event) => {
        let interim = "";
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const r = event.results[i];
          const text = r[0]?.transcript ?? "";
          if (r.isFinal) finalText += text;
          else interim += text;
        }
        if (interim) setInput(interim);
        if (finalText.trim()) {
          setListening(false);
          send(finalText.trim(), true);
        }
      };
      recognition.onerror = (event) => {
        listeningRef.current = false;
        stopMicAnalyser();
        setListening(false);
        recognitionRef.current = null;
        const msg = describeSpeechError(event.error);
        if (msg) setVoiceNote(msg);
      };
      recognition.onend = () => {
        recognitionRef.current = null;
        listeningRef.current = false;
        stopMicAnalyser();
        setListening(false);
      };
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      listeningRef.current = false;
      stopMicAnalyser();
      setListening(false);
      setVoiceNote("Voice input could not start. Check microphone permissions and try again.");
    }
  }, [listening, stopListening, stopAudio, send, stopMicAnalyser]);

  const changeLanguage = (next: Locale) => {
    setLang(next);
    setMessages([{ id: 0, role: "assistant", text: INTERVIEW_COPY[next].initial }]);
    setVoiceNote("");
    idRef.current = 1;
    stopAudio();
    stopListening();
  };

  const toggleConsent = (checked: boolean) => {
    setConsent(checked);
    try {
      sessionStorage.setItem(CONSENT_KEY, checked ? "1" : "0");
    } catch {
      // ignore
    }
    if (!checked) stopAudio();
  };

  const restart = () => {
    stopAudio();
    stopListening();
    idRef.current = 1;
    setMessages([{ id: 0, role: "assistant", text: copy.initial }]);
    setInput("");
    setVoiceNote("");
  };

  if (!open) return null;

  const statusText = listening
    ? copy.listening
    : busy
      ? copy.thinking
      : speakingId !== null
        ? copy.speaking
        : copy.idle;

  const engineText =
    engine === "checking"
      ? copy.engineChecking
      : engine === "voicestudio"
        ? copy.engineCloned
        : engine === "browser"
          ? copy.engineBrowser
          : copy.engineNone;

  return (
    <div
      className="modal-in fixed inset-0 z-[95] flex items-end justify-center bg-ct-crust/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      data-interview="open"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card modal-card-in flex h-[92vh] w-full max-w-4xl flex-col overflow-hidden sm:h-[88vh]">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-ct-surface0/70 bg-ct-mantle/70 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="relative block h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-ct-mauve/60 bg-ct-mantle">
              <Image src="/avatar-chat.webp" alt="" width={40} height={40} className="h-full w-full object-cover" />
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border border-ct-mantle bg-ct-green" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-bold text-ct-text">{copy.title}</h2>
              <p className="truncate font-mono text-xs text-ct-subtext0">{copy.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setReadAloud((v) => !v)}
              aria-pressed={readAloud}
              className={`grid h-9 w-9 place-items-center rounded-lg border transition-colors ${
                readAloud
                  ? "border-ct-mauve/50 bg-ct-mauve/15 text-ct-mauve"
                  : "border-ct-surface1 text-ct-subtext0 hover:text-ct-mauve"
              }`}
              aria-label={readAloud ? copy.soundOn : copy.soundOff}
              title={readAloud ? copy.soundOn : copy.soundOff}
            >
              {readAloud ? <Volume2 size={15} aria-hidden /> : <VolumeX size={15} aria-hidden />}
            </button>
            <button
              type="button"
              onClick={restart}
              className="rounded-lg border border-ct-surface1 px-2.5 py-1.5 font-mono text-xs text-ct-subtext1 transition-colors hover:border-ct-mauve hover:text-ct-mauve"
            >
              {copy.restart}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-lg border border-transparent text-ct-subtext0 transition-colors hover:border-ct-surface1 hover:text-ct-text"
              aria-label={copy.close}
            >
              <X size={16} aria-hidden />
            </button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto [overflow-anchor:none] lg:grid-cols-[0.95fr_1.05fr]">
          {/* Left: avatar stage, waveform, language, consent. Sticky on mobile so the avatar stays visible while reading answers. */}
          <div className="sticky top-0 z-10 border-b border-ct-surface0/70 bg-ct-base/95 p-3 backdrop-blur-sm sm:p-4 lg:static lg:border-b-0 lg:border-r lg:bg-transparent lg:backdrop-blur-none">
            <div className="flex items-center justify-between gap-2">
              <p className="section-label">{copy.language}</p>
              <div className="flex gap-1" role="group" aria-label={copy.language}>
                {(["en", "fr", "ar"] as Locale[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => changeLanguage(code)}
                    aria-pressed={lang === code}
                    className={`rounded-full border px-2.5 py-1 font-mono text-xs transition-colors ${
                      lang === code
                        ? "border-ct-mauve bg-ct-mauve/15 text-ct-mauve"
                        : "border-ct-surface1 text-ct-subtext0 hover:border-ct-surface2 hover:text-ct-text"
                    }`}
                  >
                    {LOCALE_LABEL[code]}
                  </button>
                ))}
              </div>
            </div>

            <div className={`interview-stage mt-4 flex flex-col items-center rounded-2xl border border-ct-surface0/70 bg-ct-base/60 px-4 py-3 ${speakingId !== null ? "is-speaking" : ""} ${listening ? "is-listening" : ""}`}>
              <div className="relative h-36 w-full max-w-[240px] sm:h-48 sm:max-w-[280px]">
                <Avatar3D
                  mode={listening ? "listening" : busy ? "thinking" : speakingId !== null ? "speaking" : "idle"}
                  getAmplitude={getAmplitude}
                  onReady={() => setAvatarReady(true)}
                  className="h-full w-full"
                />
                {/* Static portrait until the WebGL scene is ready (no layout jump, no flash of empty stage). */}
                {!avatarReady && (
                  <span className="pointer-events-none absolute left-1/2 top-1/2 block h-28 w-28 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-2 border-ct-mauve/60 bg-ct-mantle">
                    <Image src="/avatar-chat.webp" alt="" width={112} height={112} className="h-full w-full object-cover" />
                  </span>
                )}
                <span
                  className={`absolute bottom-3 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-ct-base ${listening ? "bg-ct-red" : speakingId !== null ? "bg-ct-mauve" : "bg-ct-green"} pulse-dot`}
                  aria-hidden
                />
              </div>
              <div className="interview-wave mt-1 flex h-8 items-end gap-1" aria-hidden>
                {Array.from({ length: 22 }).map((_, i) => (
                  <span key={i} className="interview-bar block w-1 rounded-full bg-gradient-to-t from-ct-blue via-ct-mauve to-ct-pink" style={{ height: `${22 + ((i * 17) % 62)}%`, animationDelay: `${(i % 7) * 70}ms` }} />
                ))}
              </div>
              <p role="status" className="mt-1.5 text-center font-mono text-xs text-ct-subtext1">
                {statusText}
              </p>
            </div>

            <div className="mt-3 space-y-1.5 rounded-xl border border-ct-surface0/70 bg-ct-mantle/40 p-3">
              <p className="flex items-center gap-1.5 font-mono text-xs text-ct-blue">
                <Sparkles size={12} aria-hidden /> {engineText}
              </p>
              {engine === "browser" && (
                <p className="text-xs leading-snug text-ct-subtext0">{copy.fallbackNote}</p>
              )}
              <p className="text-xs leading-snug text-ct-subtext0">{copy.syntheticNote}</p>
              <p className="font-mono text-xs leading-snug text-ct-subtext0" data-llm-engine={llmEngine}>
                {llmEngine === "local"
                  ? "LLM: local grounded twin"
                  : llmEngine === "checking"
                    ? "LLM: local grounded twin + free-LLM phrasing"
                    : `LLM: grounded answer phrased by ${llmEngine}`}
              </p>
            </div>

            <div className="mt-3 rounded-xl border border-ct-green/30 bg-ct-green/5 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ct-green">
                <ShieldCheck size={13} aria-hidden /> {copy.consentTitle}
              </p>
              <p className="mt-1 text-xs leading-snug text-ct-subtext0">{copy.consentBody}</p>
              <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs text-ct-subtext1">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => toggleConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--ct-mauve)]"
                />
                <span>{copy.consentLabel}</span>
              </label>
              {!consent && (
                <p role="status" className="mt-2 font-mono text-xs text-ct-yellow">
                  {copy.noConsentWarning}
                </p>
              )}
            </div>
            <p className="mt-2 font-mono text-xs leading-snug text-ct-subtext0">{copy.privacyNote}</p>
          </div>

          {/* Right: transcript */}
          <div className="flex min-h-0 flex-col">
            <div ref={scrollRef} className="min-h-[220px] flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              {messages.map((m) => (
                <div key={m.id} className={`flex gap-2 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[88%] ${m.role === "user" ? "text-right" : ""}`}>
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        m.role === "user"
                          ? "bg-ct-blue/15 text-ct-text"
                          : "border border-ct-surface0/70 bg-ct-mantle/70 text-ct-subtext1"
                      }`}
                    >
                      {m.text}
                    </div>
                    {m.role === "assistant" && m.sources && m.sources.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {m.sources.map((s) => (
                          <Link
                            key={s.id}
                            href={s.anchor}
                            onClick={onClose}
                            className="inline-flex items-center gap-1 rounded-full border border-ct-surface1 px-2 py-0.5 font-mono text-xs text-ct-subtext0 hover:border-ct-blue hover:text-ct-blue"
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
                  <div className="rounded-xl border border-ct-surface0/70 bg-ct-mantle/70 px-3.5 py-3">
                    <span className="flex gap-1" aria-label={copy.thinking}>
                      {[0, 1, 2].map((i) => (
                        <span key={i} className="thinking-dot h-1.5 w-1.5 rounded-full bg-ct-mauve" style={{ animationDelay: `${i * 150}ms` }} />
                      ))}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-ct-surface0/70 px-4 py-2.5">
              <p className="mb-1.5 font-mono text-xs text-ct-overlay0">{copy.starterLabel}</p>
              <div className="flex flex-wrap gap-1.5">
                {interviewStarters[lang].map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => send(q.question)}
                    disabled={busy}
                    className="rounded-full border border-ct-surface1 bg-ct-mantle/50 px-2.5 py-1 text-left font-mono text-xs text-ct-subtext1 transition-colors hover:border-ct-blue hover:text-ct-blue disabled:opacity-50"
                  >
                    {q.question}
                  </button>
                ))}
              </div>
            </div>

            {relayState === "sent" && (
              <p role="status" className="flex items-center gap-1.5 border-t border-ct-surface0/70 px-4 py-1.5 font-mono text-xs text-ct-green">
                <Check size={11} aria-hidden /> {copy.whatsapp}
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
                <WhatsappIcon width={12} height={12} aria-hidden /> {copy.whatsapp}
              </a>
            )}
            {voiceNote && (
              <p role="status" className="border-t border-ct-surface0/70 px-4 py-1.5 font-mono text-xs text-ct-peach">
                {voiceNote}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-1.5 border-t border-ct-surface0/70 bg-ct-mantle/40 p-2.5"
            >
              <label htmlFor="interview-input" className="sr-only">
                {copy.inputAria}
              </label>
              <input
                ref={inputRef}
                id="interview-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={listening ? copy.listening : copy.placeholder}
                className="min-w-0 flex-1 rounded-lg border border-ct-surface1 bg-ct-base px-3 py-2.5 text-sm text-ct-text placeholder:text-ct-subtext0 focus:border-ct-mauve focus:outline-none"
              />
              <button
                type="button"
                onClick={toggleListening}
                disabled={busy}
                aria-label={listening ? copy.micStopAria : copy.micAria}
                title={recognitionSupported ? copy.micAria : "Chrome, Edge or Safari required"}
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border transition-colors disabled:opacity-40 ${
                  listening
                    ? "border-ct-red/60 bg-ct-red/15 text-ct-red"
                    : "border-ct-surface1 text-ct-subtext1 hover:border-ct-mauve hover:text-ct-mauve"
                }`}
              >
                {listening ? <MicOff size={16} aria-hidden /> : <Mic size={16} aria-hidden />}
              </button>
              <button
                type="submit"
                disabled={!input.trim() || busy}
                aria-label={copy.sendAria}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-ct-mauve text-ct-crust transition-colors hover:bg-ct-lavender disabled:opacity-40"
              >
                <CornerDownLeft size={16} aria-hidden />
              </button>
            </form>
            <div className="flex items-center justify-between gap-2 border-t border-ct-surface0/70 px-4 py-1.5 font-mono text-xs text-ct-overlay0">
              <span>{site.available}</span>
              <a href={site.whatsapp} target="_blank" rel="noreferrer" className="hover:text-ct-green">
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
