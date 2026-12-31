/**
 * Minimal wrappers around the browser Web Speech APIs with no React dependency,
 * so they can be unit-tested and reused by any client component.
 */

import { spaceState } from "@/lib/spacetime";

export type SpeechRecognitionAlternativeLike = { transcript: string; confidence: number };
export type SpeechRecognitionResultLike = {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
};
export type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: SpeechRecognitionResultLike[];
};

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((ev: Event) => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: ((ev: Event) => void) | null;
}

type RecognitionCtor = new () => SpeechRecognitionLike;

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionCtor;
  webkitSpeechRecognition?: RecognitionCtor;
};

/** True when the browser can record microphone audio (MediaRecorder + getUserMedia). */
export function canRecordAudio(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.MediaRecorder === "function" &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

/**
 * Records a short clip from the microphone and returns it as a base64 data
 * string plus its MIME type, so a server route can transcribe it without the
 * browser's cloud-only SpeechRecognition service. Resolves to null when the
 * microphone permission is denied or recording is unsupported.
 */
export type RecordingResult = { audioBase64: string; mimeType: string };

export function pickRecorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (const m of candidates) {
    if (typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported(m)) return m;
  }
  return "";
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** Returns the vendor-prefixed SpeechRecognition constructor, or null when unsupported. */
export function getSpeechRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canRecognizeSpeech(): boolean {
  return getSpeechRecognition() !== null;
}

export function canSynthesizeSpeech(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";
}

/** Language tag for recognition: English unless the browser is already set to another supported locale. */
export function recognitionLanguage(navigatorLang: string | undefined): string {
  const lang = (navigatorLang ?? "").toLowerCase();
  if (lang.startsWith("fr")) return "fr-FR";
  if (lang.startsWith("ar")) return "ar-TN";
  return "en-US";
}

export function describeSpeechError(error: string | undefined): string {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission is blocked. Allow the microphone in your browser settings and try again.";
    case "no-speech":
      return "I did not catch anything. Tap the microphone and try again.";
    case "audio-capture":
      return "No microphone was found on this device.";
    case "network":
      return "Browser speech recognition is offline — using microphone recording instead.";
    case "language-not-supported":
      return "Speech recognition does not support this language in your browser.";
    case "aborted":
      return "";
    default:
      return "Voice input stopped unexpectedly. You can still type your question.";
  }
}

export type TranscriptionResult =
  | { ok: true; text: string }
  | { ok: false; reason: "unconfigured" | "no-speech" | "failed" };

/**
 * Transcribes a recorded clip through the site's server route (Gemini free
 * tier). Returns { ok: false, reason } so callers can fall back to browser
 * SpeechRecognition when the server has no key configured.
 */
export async function transcribeRecording(
  audioBase64: string,
  mimeType: string,
  language: "en" | "fr" | "ar",
  signal?: AbortSignal,
): Promise<TranscriptionResult> {
  try {
    const res = await fetch("/api/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audioBase64, mimeType, language }),
      signal,
      cache: "no-store",
    });
    if (res.status === 503) return { ok: false, reason: "unconfigured" };
    if (res.status === 422) return { ok: false, reason: "no-speech" };
    if (!res.ok) return { ok: false, reason: "failed" };
    const data = (await res.json()) as { ok?: boolean; text?: unknown };
    if (data.ok && typeof data.text === "string" && data.text.trim()) {
      return { ok: true, text: data.text.trim() };
    }
    return { ok: false, reason: "failed" };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

/** Converts answer text into something pleasant for speech synthesis. */
export function toSpokenText(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, (url) => "link" + (/[.,;:!?)]+$/.exec(url)?.[0] ?? ""))
    .replace(/`/g, "")
    .replace(/[*_#>]/g, "")
    .replace(/@/g, " at ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits long text into utterance-sized chunks. Chrome truncates utterances
 * that run for more than ~15 seconds, so long answers are queued in pieces.
 */
export function chunkForSpeech(text: string, maxLength = 180): string[] {
  const clean = toSpokenText(text);
  if (!clean) return [];
  const sentences = clean.match(/[^.!?]+[.!?]*/g) ?? [clean];
  const chunks: string[] = [];
  let current = "";
  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;
    if (sentence.length > maxLength) {
      if (current) {
        chunks.push(current.trim());
        current = "";
      }
      const words = sentence.split(" ");
      let part = "";
      for (const word of words) {
        if ((part + " " + word).trim().length > maxLength) {
          if (part) chunks.push(part.trim());
          part = word;
        } else {
          part = (part + " " + word).trim();
        }
      }
      if (part) current = part;
      continue;
    }
    if ((current + " " + sentence).trim().length > maxLength) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = (current + " " + sentence).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

export type VoiceOption = Pick<SpeechSynthesisVoice, "name" | "lang" | "localService" | "default">;

export type SpeechLang = "en" | "fr" | "ar";

/** Recognition and synthesis locale tags for the three interview languages. */
export const SPEECH_LOCALE: Record<SpeechLang, string> = {
  en: "en-US",
  fr: "fr-FR",
  ar: "ar-TN",
};

/** Male-first voice preference lists: the avatar is Oussama, so never pick a female voice first. */
const PREFERRED_VOICES: Record<SpeechLang, RegExp[]> = {
  en: [/google uk english male/i, /microsoft .* (guy|ryan|david|andrew|brian)/i, /daniel/i, /alex/i, /david/i, /mark/i, /google us english/i],
  fr: [/microsoft .* (henri|paul|claude)/i, /thomas/i, /nicolas/i, /google français/i, /microsoft .* denise/i],
  ar: [/microsoft .* hedi/i, /ar-tn/i, /microsoft .* (tariq|naayf|majed)/i, /majed/i, /microsoft .* hoda/i, /arabic|عربية/i],
};

const FEMALE_VOICE_RX = /\b(hoda|salma|zeina|amina|laila|sana|maryam|hala|female|femme|woman|samantha|aria|jenny|amelie|amélie|audrey|alice|victoria|karen)\b/i;

/**
 * Picks the most natural male voice for a language.
 * Arabic prefers the Tunisian locale (ar-TN, e.g. Microsoft Hedi) before falling back to other Arabic voices.
 */
export function pickVoice<T extends VoiceOption>(voices: readonly T[], lang: SpeechLang = "en"): T | null {
  if (voices.length === 0) return null;
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(lang));
  const pool = matching.length > 0 ? matching : voices;
  if (lang === "ar") {
    const tunisian = pool.filter((v) => v.lang.toLowerCase() === "ar-tn");
    const hit = tunisian.find((v) => !FEMALE_VOICE_RX.test(v.name));
    if (hit) return hit;
  }
  for (const rx of PREFERRED_VOICES[lang]) {
    const hit = pool.find((v) => rx.test(v.name));
    if (hit) return hit;
  }
  return pool.find((v) => v.localService && !FEMALE_VOICE_RX.test(v.name)) ?? pool.find((v) => !FEMALE_VOICE_RX.test(v.name)) ?? pool[0];
}

/** Speaks text using the Web Speech synthesis API. Returns a cancel function. */
export function speakText(
  text: string,
  opts?: { rate?: number; pitch?: number; lang?: SpeechLang; onEnd?: () => void },
): () => void {
  if (!canSynthesizeSpeech()) return () => {};
  const synth = window.speechSynthesis;
  const chunks = chunkForSpeech(text);
  if (chunks.length === 0) return () => {};

  const lang = opts?.lang ?? "en";
  synth.cancel();
  const voices = synth.getVoices();
  const voice = pickVoice(voices, lang);

  const markSpeaking = (on: boolean) => {
    spaceState.speaking = on;
    if (!on) spaceState.amplitude = 0;
  };
  markSpeaking(true);

  chunks.forEach((chunk, index) => {
    const utterance = new SpeechSynthesisUtterance(chunk);
    utterance.lang = voice?.lang ?? SPEECH_LOCALE[lang];
    if (voice) utterance.voice = voice;
    utterance.rate = opts?.rate ?? 1.02;
    utterance.pitch = opts?.pitch ?? 1;
    if (index === chunks.length - 1) {
      utterance.onend = () => {
        markSpeaking(false);
        opts?.onEnd?.();
      };
      utterance.onerror = () => markSpeaking(false);
    }
    synth.speak(utterance);
  });
  return () => {
    markSpeaking(false);
    synth.cancel();
  };
}
