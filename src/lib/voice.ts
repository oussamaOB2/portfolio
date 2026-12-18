/**
 * Minimal wrappers around the browser Web Speech APIs with no React dependency,
 * so they can be unit-tested and reused by any client component.
 */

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
      return "This browser needs a network connection for speech recognition.";
    case "language-not-supported":
      return "Speech recognition does not support this language in your browser.";
    case "aborted":
      return "";
    default:
      return "Voice input stopped unexpectedly. You can still type your question.";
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

/** Picks the most natural English voice available, preferring local voices for offline reliability. */
export function pickVoice<T extends VoiceOption>(voices: readonly T[]): T | null {
  if (voices.length === 0) return null;
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const pool = english.length > 0 ? english : voices;
  const preferred = [/google us english/i, /samantha/i, /aria/i, /jenny/i, /microsoft .* online/i, /daniel/i];
  for (const rx of preferred) {
    const hit = pool.find((v) => rx.test(v.name));
    if (hit) return hit;
  }
  return pool.find((v) => v.localService) ?? pool[0];
}

/** Speaks text using the Web Speech synthesis API. Returns a cancel function. */
export function speakText(text: string, opts?: { rate?: number; pitch?: number }): () => void {
  if (!canSynthesizeSpeech()) return () => {};
  const synth = window.speechSynthesis;
  const chunks = chunkForSpeech(text);
  if (chunks.length === 0) return () => {};

  synth.cancel();
  const voices = synth.getVoices();
  const voice = pickVoice(voices);

  for (const chunk of chunks) {
    const utterance = new SpeechSynthesisUtterance(chunk);
    utterance.lang = voice?.lang ?? "en-US";
    if (voice) utterance.voice = voice;
    utterance.rate = opts?.rate ?? 1.02;
    utterance.pitch = opts?.pitch ?? 1;
    synth.speak(utterance);
  }
  return () => synth.cancel();
}
