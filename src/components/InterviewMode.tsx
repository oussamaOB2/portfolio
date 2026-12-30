"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AudioLines, Check, CornerDownLeft, Download, ExternalLink, Mic, MicOff, ShieldCheck, Timer, Volume2, VolumeX, X } from "lucide-react";
import { WhatsappIcon } from "@/components/BrandIcons";
import { Avatar3D } from "@/components/Avatar3D";
import { buildInterviewAnswer, interviewStarters, spokenAnswer } from "@/lib/interview";
import { createSpeechEnvelope, rmsLevel, type SpeechEnvelope } from "@/lib/lipsync";
import { askOnline, type AskTurn } from "@/lib/ask";
import { followUpSuggestions, type AssistantIntent } from "@/lib/assistant";
import { buildTranscript, relayChatToOwner, whatsappShareUrl } from "@/lib/relay";
import { useQuest } from "@/components/QuestProvider";
import { site } from "@/data/portfolio";
import { isLocale, LOCALE_LABEL, type Locale } from "@/lib/i18n";
import {
  canSynthesizeSpeech,
  speakText,
} from "@/lib/voice";
import { useVoiceInput } from "@/lib/useVoiceInput";

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  sources?: { id: string; title: string; anchor: string }[];
  intent?: AssistantIntent;
  followUps?: string[];
};

type VoiceEngine = "checking" | "neural" | "browser" | "none";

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
  transcribing: string;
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
  hireCta: string;
  hireNote: string;
  cvCta: string;
  emailCta: string;
  pitchCta: string;
};

export const INTERVIEW_COPY: Record<Locale, InterviewCopy> = {
  en: {
    open: "Start mock interview",
    title: "Interview with Virtual Oussama",
    subtitle: "Voice-cloned AI twin · grounded answers · EN / FR / AR",
    language: "Interview language",
    consentTitle: "Voice-cloning consent",
    consentBody:
      "The voice you are about to hear is a synthetic male voice standing in for Oussama, generated only for this portfolio — English and French use a male neural voice, Arabic uses a Tunisian-accented male voice (Derja). When you use the microphone, your clip is sent to the free transcription endpoint (Google Gemini) to turn it into text; it is not stored. Typed questions stay on this site unless the free LLM is used to rephrase the grounded answer.",
    consentLabel: "I understand this is a synthetic voice standing in for Oussama and consent to hearing it.",
    syntheticNote: "Synthetic male voice · not a real recording · answers come from the published portfolio.",
    engineCloned: "Male neural voice (Tunisian Arabic for AR)",
    engineBrowser: "Browser speech engine",
    engineNone: "No speech engine available",
    engineChecking: "Checking voice engine…",
    fallbackNote: "Neural voice backend not detected — using the browser's on-device voice.",
    starterLabel: "Quick questions",
    inputAria: "Ask a question in the mock interview",
    placeholder: "Ask your interview question…",
    micAria: "Ask by voice",
    micStopAria: "Stop voice input",
    sendAria: "Send question",
    listening: "Listening… speak your question",
    transcribing: "Transcribing your question…",
    thinking: "Virtual Oussama is preparing an answer…",
    speaking: "Speaking…",
    idle: "Ready for your question",
    close: "Close interview",
    initial:
      "Hi, I'm Virtual Oussama — Oussama's AI twin, speaking for him. He ships production software and configures AI agents that run reliably: SmartDocs AI, CastiRo7ek (live, shipped freelance in 6 weeks), a Spring Cloud microservice platform and cited RAG pipelines. Ask me about fit for your role, or tap WhatsApp under my video to reach him today — he is open to internships and freelance work right now.",
    readAloud: "Hear answers",
    soundOn: "Voice is on",
    soundOff: "Voice is muted",
    noConsentWarning: "Tick the consent box to enable the cloned voice. Answers will stay in text until then.",
    privacyNote: "No signup or stored recordings. Typed questions and recent turns are sent to a free LLM to rephrase the grounded answer; microphone clips are sent to the transcription endpoint (Google Gemini) and not stored.",
    whatsapp: "Send transcript to Oussama on WhatsApp",
    restart: "Restart interview",
    hireCta: "WhatsApp Oussama now",
    hireNote: "Open to internships & freelance · Tunis or remote · replies fastest on WhatsApp",
    cvCta: "Download CV (PDF)",
    emailCta: "Email Oussama",
    pitchCta: "30-second pitch",
  },
  fr: {
    open: "Démarrer l'entretien",
    title: "Entretien avec Virtual Oussama",
    subtitle: "Jumeau IA en voix clonée · réponses ancrées · EN / FR / AR",
    language: "Langue de l'entretien",
    consentTitle: "Consentement au clonage vocal",
    consentBody:
      "La voix que vous allez entendre est une voix de synthèse masculine représentant Oussama, générée uniquement pour ce portfolio — l\'anglais et le français utilisent une voix neuronale masculine, l\'arabe une voix masculine à accent tunisien (derja). Lorsque vous utilisez le microphone, votre enregistrement est envoyé au service de transcription gratuit (Google Gemini) pour être converti en texte, sans être conservé. Les questions écrites restent sur ce site sauf si le LLM gratuit reformule la réponse sourcée.",
    consentLabel: "Je comprends qu'il s'agit d'une voix de synthèse masculine représentant Oussama et j'accepte de l'entendre.",
    syntheticNote: "Voix de synthèse masculine · ne correspond pas à un enregistrement réel · réponses fondées sur le portfolio publié.",
    engineCloned: "Voix neurale masculine (arabe tunisien pour l'AR)",
    engineBrowser: "Moteur vocal du navigateur",
    engineNone: "Aucun moteur vocal disponible",
    engineChecking: "Vérification du moteur vocal…",
    fallbackNote: "Backend de voix neuronale non détecté — utilisation de la voix du navigateur.",
    starterLabel: "Questions rapides",
    inputAria: "Poser une question dans l'entretien simulé",
    placeholder: "Posez votre question d'entretien…",
    micAria: "Poser la question à la voix",
    micStopAria: "Arrêter l'entrée vocale",
    sendAria: "Envoyer la question",
    listening: "J'écoute… posez votre question",
    transcribing: "Transcription de votre question…",
    thinking: "Virtual Oussama prépare une réponse…",
    speaking: "Parle…",
    idle: "Prêt pour votre question",
    close: "Fermer l'entretien",
    initial:
      "Bienvenue dans l'entretien. Je suis Virtual Oussama — le jumeau IA qui parle pour Oussama. Il livre des logiciels en production et configure des agents IA fiables : SmartDocs AI, CastiRo7ek (en ligne, livré en freelance en 6 semaines), une plateforme microservices Spring Cloud et des pipelines RAG cités. Posez-moi vos questions sur son adéquation au poste, ou cliquez sur WhatsApp sous ma vidéo pour le joindre aujourd'hui — il est ouvert aux stages et au freelance dès maintenant.",
    readAloud: "Écouter les réponses",
    soundOn: "Voix activée",
    soundOff: "Voix coupée",
    noConsentWarning: "Cochez la case de consentement pour activer la voix clonée. Les réponses restent en texte en attendant.",
    privacyNote: "Sans inscription · aucun enregistrement conservé. Le texte de votre question et les derniers échanges sont envoyés à un LLM gratuit pour reformuler la réponse sourcée ; les clips micro sont envoyés au point de transcription (Google Gemini) et non conservés.",
    whatsapp: "Envoyer la transcription à Oussama sur WhatsApp",
    restart: "Recommencer l'entretien",
    hireCta: "WhatsApp Oussama maintenant",
    hireNote: "Ouvert aux stages et au freelance · Tunis ou à distance · le plus rapide sur WhatsApp",
    cvCta: "Télécharger le CV (PDF)",
    emailCta: "Écrire à Oussama",
    pitchCta: "Pitch en 30 secondes",
  },
  ar: {
    open: "ابدأ مقابلة تجريبية",
    title: "مقابلة مع Virtual Oussama",
    subtitle: "توأم ذكي بصوت مستنسخ · إجابات موثّقة · EN / FR / AR",
    language: "لغة المقابلة",
    consentTitle: "الموافقة على استنساخ الصوت",
    consentBody:
      "الصوت الذي ستسمعه صوت ذكوري تركيبي ينوب عن أسامة، أُنشئ لهذا المعرض فقط — الإنجليزية والفرنسية بصوت ذكوري عصبي، والعربية بصوت ذكوري باللهجة التونسية. عند استخدام الميكروفون يُرسَل المقطع إلى خدمة النسخ المجانية (Google Gemini) لتحويله إلى نص ولا يُحفظ. تبقى الأسئلة المكتوبة على هذا الموقع إلا إذا استُخدم النموذج المجاني لإعادة صياغة الإجابة الموثّقة.",
    consentLabel: "أفهم أن هذا صوت تركيبي ينوب عن أسامة وأوافق على سماعه.",
    syntheticNote: "صوت ذكوري تركيبي · ليس تسجيلًا حقيقيًا · الإجابات مبنية على محتوى المعرض المنشور.",
    engineCloned: "صوت ذكوري عصبي (تونسي للعربية)",
    engineBrowser: "محرك الكلام في المتصفح",
    engineNone: "لا يوجد محرك كلام متاح",
    engineChecking: "جارٍ التحقق من محرك الصوت…",
    fallbackNote: "لم يُعثر على خادم الصوت العصبي — يُستخدم صوت المتصفح.",
    starterLabel: "أسئلة سريعة",
    inputAria: "اطرح سؤالًا في المقابلة التجريبية",
    placeholder: "اكتب سؤال المقابلة…",
    micAria: "اسأل بالصوت",
    micStopAria: "إيقاف الإدخال الصوتي",
    sendAria: "إرسال السؤال",
    listening: "أستمع… تحدّث بسؤالك",
    transcribing: "جارٍ نسخ سؤالك…",
    thinking: "Virtual Oussama يجهّز الإجابة…",
    speaking: "يتحدث…",
    idle: "جاهز لسؤالك",
    close: "إغلاق المقابلة",
    initial:
      "مرحبًا، أنا Virtual Oussama — التوأم الذكي الذي يتحدث نيابة عن أسامة. يسلّم برمجيات تعمل في الإنتاج ويُعدّ وكلاء ذكاء اصطناعي موثوقين: SmartDocs AI، وCastiRo7ek (مباشر، سُلّم كعمل حر في 6 أسابيع)، ومنصة Microservices بـ Spring Cloud، وخطوط RAG مع استشهادات. اسألني عن مدى ملاءمته لوظيفتكم، أو اضغط واتساب أسفل الفيديو للوصول إليه اليوم — هو متاح للتدريب والعمل الحر الآن.",
    readAloud: "سماع الإجابات",
    soundOn: "الصوت مفعّل",
    soundOff: "الصوت مكتوم",
    noConsentWarning: "فعّل مربع الموافقة لتمكين الصوت المستنسخ. تبقى الإجابات نصية حتى ذلك الحين.",
    privacyNote: "بدون تسجيل حساب · لا تُحفظ التسجيلات. يُرسَل نص سؤالك وآخر الرسائل إلى نموذج ذكاء اصطناعي مجاني لإعادة صياغة الإجابة الموثّقة؛ أما مقاطع الميكروفون فتُرسَل إلى خدمة النسخ (Google Gemini) ولا تُحفظ.",
    whatsapp: "أرسل النص إلى أسامة على واتساب",
    restart: "إعادة المقابلة",
    hireCta: "راسل أسامة على واتساب الآن",
    hireNote: "متاح للتدريب والعمل الحر · تونس أو عن بُعد · الأسرع عبر واتساب",
    cvCta: "تحميل السيرة الذاتية (PDF)",
    emailCta: "راسل أسامة بالبريد",
    pitchCta: "عرض في 30 ثانية",
  },
};

const CONSENT_KEY = "ob-voice-consent-v1";

/** The 30-second pitch request, phrased in the interview language. */
const pitchQuestion: Record<Locale, string> = {
  en: "Tell me about yourself in 30 seconds.",
  fr: "Présentez-vous en 30 secondes.",
  ar: "عرّفني بنفسك في 30 ثانية.",
};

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
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [readAloud, setReadAloud] = useState(true);
  const [consent, setConsent] = useState(false);
  const [engine, setEngine] = useState<VoiceEngine>("checking");
  const [relayState, setRelayState] = useState<"idle" | "sending" | "sent" | "fallback">("idle");
  const [llmEngine, setLlmEngine] = useState<"checking" | "gemini" | "pollinations" | "local">("checking");

  const idRef = useRef(1);
  const messagesRef = useRef<Message[]>([]);
  const sendRef = useRef<(raw: string, viaVoice?: boolean) => void>(() => {});
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const stopSpeechRef = useRef<(() => void) | null>(null);
  const analyserRef = useRef<AudioAnalyser | null>(null);
  const ttsCacheRef = useRef<Map<string, Blob>>(new Map());
  const envelopeRef = useRef<SpeechEnvelope | null>(null);
  const speechStartRef = useRef(0);
  const speechActiveRef = useRef(false);
  const [avatarReady, setAvatarReady] = useState(false);
  const readAloudRef = useRef(true);
  const langRef = useRef<Locale>(lang);
  const consentRef = useRef(false);
  const engineRef = useRef<VoiceEngine>("checking");
  const { award, markContacted } = useQuest();
  const voice = useVoiceInput({
    language: lang,
    messages: {
      listening: copy.listening,
      transcribing: copy.transcribing,
      unsupported: "Voice input is not supported in this browser. You can type your question.",
      permission: "Microphone permission is blocked. Allow the microphone in your browser settings and try again.",
      noMic: "No microphone was found on this device.",
      noSpeech: "I did not catch anything. Tap the microphone and try again.",
      failed: "I could not transcribe that. Tap the microphone and try again, or type your question.",
    },
    onTranscript: (text) => {
      sendRef.current(text, true);
    },
    disabled: busy,
  });

  useEffect(() => {
    readAloudRef.current = readAloud;
  }, [readAloud]);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    consentRef.current = consent;
  }, [consent]);
  useEffect(() => {
    engineRef.current = engine;
  }, [engine]);

  useEffect(() => {
    // Deferred so the initial paint is not blocked by a cascading render. If the
    // page's <html lang> is FR/AR, the interview opens in that locale.
    const timer = window.setTimeout(() => {
      if (typeof document !== "undefined") {
        const attr = document.documentElement.lang;
        if (isLocale(attr) && attr !== langRef.current) setLang(attr);
      }
      try {
        setConsent(sessionStorage.getItem(CONSENT_KEY) === "1");
      } catch {
        // storage blocked
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Probe the server voice engine once per open (VoiceStudio → Cartesia → Gemini male neural).
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/tts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { configured: false }))
      .then((body: { configured?: boolean; engine?: string }) => {
        if (cancelled) return;
        if (body.configured && body.engine && body.engine !== "browser") setEngine("neural");
        else setEngine(canSynthesizeSpeech() ? "browser" : "none");
      })
      .catch(() => {
        if (!cancelled) setEngine(canSynthesizeSpeech() ? "browser" : "none");
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Warm the voice cache for the greeting and the 30-second pitch once the
  // neural engine is confirmed, so the first tap plays with zero latency.
  useEffect(() => {
    if (!open || engine !== "neural" || !consentRef.current) return;
    let cancelled = false;
    const warm = (text: string) => {
      const clean = spokenAnswer(text).slice(0, 350);
      const key = `${lang}:${clean}`;
      if (!clean || ttsCacheRef.current.has(key)) return;
      fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean, language: lang, format: "wav", consent: true }),
      })
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (cancelled || !blob || blob.size === 0) return;
          if (ttsCacheRef.current.size >= 24) ttsCacheRef.current.clear();
          ttsCacheRef.current.set(key, blob);
        })
        .catch(() => {});
    };
    warm(INTERVIEW_COPY[lang].initial);
    warm(buildInterviewAnswer(lang, pitchQuestion[lang]).text);
    return () => {
      cancelled = true;
    };
  }, [open, engine, lang, consent]);

  useEffect(() => {
    if (open) {
      // preventScroll: focusing the input must not scroll the grid, which would
      // slide the sticky avatar under the header on mobile.
      const t = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80);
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
      voice.stop();
      stopSpeechRef.current?.();
      stopSpeechRef.current = null;
      audioRef.current?.pause();
      analyserRef.current?.stop();
      analyserRef.current = null;
      speechActiveRef.current = false;
      envelopeRef.current = null;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    return voice.getLevel() * 0.45;
  }, [voice]);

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

      const useClone = engineRef.current === "neural" && consentRef.current;
      if (!useClone) {
        speakBrowser();
        return;
      }

      try {
        // Session cache of synthesized WAVs keyed by language + text: the
        // 30-second pitch button, repeated social replies and back-navigation
        // replay instantly with zero network latency.
        const cacheKey = `${locale}:${clean}`;
        let blob = ttsCacheRef.current.get(cacheKey);
        if (!blob) {
          const res = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: clean, language: locale, format: "wav", consent: consentRef.current }),
          });
          if (!res.ok) {
            speakBrowser();
            return;
          }
          blob = await res.blob();
          if (blob.size === 0) {
            speakBrowser();
            return;
          }
          if (ttsCacheRef.current.size >= 24) ttsCacheRef.current.clear();
          ttsCacheRef.current.set(cacheKey, blob);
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
      stopAudio();
      award("ai", 15, viaVoice ? "Asked Virtual Oussama by voice" : "Asked Virtual Oussama");

      const history: AskTurn[] = messagesRef.current
        .filter((m) => m.text.trim().length > 0)
        .map((m) => ({ role: m.role, text: m.text }));
      window.setTimeout(() => {
        const locale = langRef.current;
        const result = buildInterviewAnswer(locale, q, { history });
        const botId = idRef.current++;
        const botMessage: Message = {
          id: botId,
          role: "assistant",
          text: result.text,
          sources: result.sources,
          intent: result.intent,
          followUps: followUpSuggestions(result.intent, locale === "ar" ? "ar" : locale),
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
        // Social openers and guardrails are final local answers: speak at once,
        // skipping the 900 ms LLM wait entirely.
        if (result.skipLlm) {
          setLlmEngine("local");
          setBusy(false);
          void speak(result.text, botId);
          return;
        }
        // The local grounded answer is shown immediately. The free LLM may
        // rephrase the same facts; speech starts ONCE after the short wait,
        // so the voice never restarts mid-sentence.
        void askOnline(locale, q, history, 900).then((online) => {
          if (!online) {
            setLlmEngine("local");
            setBusy(false);
            void speak(result.text, botId);
            return;
          }
          setLlmEngine(online.engine);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botId
                ? { ...m, text: online.answer, followUps: online.followUps.length > 0 ? online.followUps : m.followUps }
                : m,
            ),
          );
          setBusy(false);
          void speak(online.answer, botId);
        });
      }, 200);
    },
    [busy, stopAudio, award, relayState, markContacted, speak],
  );

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const stopListening = useCallback(() => {
    voice.stop();
  }, [voice]);

  const changeLanguage = (next: Locale) => {
    setLang(next);
    setMessages([{ id: 0, role: "assistant", text: INTERVIEW_COPY[next].initial }]);
    voice.stop();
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
    voice.stop();
  };

  if (!open) return null;

  const statusText = voice.listening
    ? copy.listening
    : voice.transcribing
      ? copy.transcribing
      : busy
        ? copy.thinking
        : speakingId !== null
          ? copy.speaking
          : copy.idle;

  const lastInterviewMessage = messages[messages.length - 1];
  const dynamicStarters =
    messages.length > 1 &&
    lastInterviewMessage?.role === "assistant" &&
    lastInterviewMessage.followUps &&
    lastInterviewMessage.followUps.length > 0
      ? lastInterviewMessage.followUps
      : null;

  const engineText =
    engine === "checking"
      ? copy.engineChecking
      : engine === "neural"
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

        <div className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden lg:grid lg:grid-cols-[0.95fr_1.05fr] lg:overflow-hidden">
          {/* Left: avatar stage, waveform and language. Pinned on mobile so the avatar never scrolls out of reach. */}
          <div className="z-10 shrink-0 border-b border-ct-surface0/70 bg-ct-base/95 p-3 backdrop-blur-sm sm:p-4 lg:static lg:border-b-0 lg:border-r lg:bg-transparent lg:backdrop-blur-none">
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

            <div className={`interview-stage mt-4 flex flex-col items-center rounded-2xl border border-ct-surface0/70 bg-ct-base/60 px-4 py-3 ${speakingId !== null ? "is-speaking" : ""} ${voice.listening ? "is-listening" : ""}`}>
              <div className="relative h-32 w-full max-w-[220px] sm:h-48 sm:max-w-[280px]">
                <Avatar3D
                  mode={voice.listening ? "listening" : busy ? "thinking" : speakingId !== null ? "speaking" : "idle"}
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
                  className={`absolute bottom-3 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-ct-base ${voice.listening ? "bg-ct-red" : speakingId !== null ? "bg-ct-mauve" : "bg-ct-green"} pulse-dot`}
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

          </div>

          {/* Right: transcript + info/consent panels scroll in their own area */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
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

            <div className="mt-3 space-y-1.5 rounded-xl border border-ct-surface0/70 bg-ct-mantle/40 p-3">
              <p className="flex items-center gap-1.5 font-mono text-xs text-ct-blue">
                <AudioLines size={12} aria-hidden /> {engineText}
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

            <div className="border-t border-ct-surface0/70 px-4 py-2.5">
              <p className="mb-1.5 font-mono text-xs text-ct-overlay0">{copy.starterLabel}</p>
              <div className="flex flex-wrap gap-1.5">
                {dynamicStarters
                  ? dynamicStarters.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => send(q)}
                        disabled={busy}
                        className="rounded-full border border-ct-mauve/40 bg-ct-mauve/10 px-2.5 py-1 text-left font-mono text-xs text-ct-mauve transition-colors hover:border-ct-mauve disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))
                  : interviewStarters[lang].map((q) => (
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
            {/* Conversion CTA: the twin's job is to get the recruiter to Oussama. */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-ct-surface0/70 bg-ct-green/5 px-4 py-2" data-hire-cta="true">
              <a
                href={whatsappShareUrl(buildTranscript(messages))}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  award("contact", 25, "Contacted from interview");
                  markContacted();
                }}
                className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-ct-green px-3 py-2 text-xs font-semibold text-ct-crust transition-colors hover:bg-ct-teal"
              >
                <WhatsappIcon width={13} height={13} aria-hidden /> {copy.hireCta}
              </a>
              <a
                href={site.cv}
                download
                onClick={() => award("cv", 15, "Downloaded the CV")}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-ct-surface1 bg-ct-mantle/50 px-3 py-2 text-xs font-medium text-ct-text transition-colors hover:border-ct-mauve hover:text-ct-mauve"
              >
                <Download size={12} aria-hidden /> CV
              </a>
              <a
                href={`mailto:${site.email}?subject=${encodeURIComponent("Interview follow-up — oussamabelgacem.vercel.app")}&body=${encodeURIComponent(buildTranscript(messages))}`}
                onClick={() => {
                  award("contact", 25, "Emailed from interview");
                  markContacted();
                }}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-ct-surface1 bg-ct-mantle/50 px-3 py-2 text-xs font-medium text-ct-text transition-colors hover:border-ct-mauve hover:text-ct-mauve"
              >
                <ExternalLink size={12} aria-hidden /> {copy.emailCta}
              </a>
              <button
                type="button"
                onClick={() => send(pitchQuestion[lang])}
                disabled={busy}
                className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-ct-mauve/50 bg-ct-mauve/10 px-3 py-2 text-xs font-semibold text-ct-mauve transition-colors hover:bg-ct-mauve/20 disabled:opacity-50"
              >
                <Timer size={12} aria-hidden /> {copy.pitchCta}
              </button>
              <p className="w-full text-center font-mono text-[11px] leading-snug text-ct-subtext0">{copy.hireNote}</p>
            </div>

            {voice.note && (
              <p role="status" className="border-t border-ct-surface0/70 px-4 py-1.5 font-mono text-xs text-ct-peach">
                {voice.note}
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
                placeholder={voice.listening ? copy.listening : voice.transcribing ? copy.transcribing : copy.placeholder}
                className="min-w-0 flex-1 rounded-lg border border-ct-surface1 bg-ct-base px-3 py-2.5 text-sm text-ct-text placeholder:text-ct-subtext0 focus:border-ct-mauve focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (voice.listening) voice.stop();
                  else {
                    stopAudio();
                    voice.toggle();
                  }
                }}
                disabled={busy || voice.transcribing}
                aria-label={voice.listening ? copy.micStopAria : copy.micAria}
                aria-pressed={voice.listening}
                title={voice.listening ? copy.micStopAria : copy.micAria}
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border transition-colors disabled:opacity-40 ${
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
