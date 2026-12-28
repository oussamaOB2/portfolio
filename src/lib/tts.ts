export type TtsLanguage = "en" | "fr" | "ar";

/**
 * Male prebuilt Gemini TTS voices per interview language.
 * Puck: energetic male (lowest measured F0). Orus: warm male French. Charon: calm male Arabic.
 * Arabic uses Charon with the Tunisian Arabic locale (ar-TN) and an instruction
 * asking for a natural Tunisian dialect — verified via round-trip transcription.
 */
export const GEMINI_VOICE: Record<TtsLanguage, { voice: string; locale: string }> = {
  en: { voice: "Puck", locale: "en-US" },
  fr: { voice: "Orus", locale: "fr-FR" },
  ar: { voice: "Charon", locale: "ar-TN" },
};

export const TUNISIAN_PREFIX =
  "Say in Tunisian Arabic dialect (Derja) with a natural Tunisian male accent, clearly: ";

export function buildGeminiSpeechBody(lang: TtsLanguage, text: string) {
  const { voice, locale } = GEMINI_VOICE[lang];
  const prompt = lang === "ar" ? `${TUNISIAN_PREFIX}${text}` : text;
  return {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
        languageCode: locale,
      },
    },
  };
}

/** Wraps Gemini's raw 24 kHz 16-bit mono PCM in a canonical RIFF/WAVE container. */
export function pcmToWav(pcm: Uint8Array, sampleRate = 24000, channels = 1, bitsPerSample = 16): Uint8Array {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, "data");
  view.setUint32(40, pcm.byteLength, true);
  const out = new Uint8Array(44 + pcm.byteLength);
  out.set(new Uint8Array(header), 0);
  out.set(pcm, 44);
  return out;
}

export function decodeBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Voice engine preference order: local clone → Cartesia → Gemini male neural. */
export type TtsEngine = "voicestudio" | "cartesia" | "gemini" | "browser";

export function configuredTtsEngine(env: Record<string, string | undefined>): TtsEngine {
  if (env.VOICESTUDIO_ENABLED && env.VOICESTUDIO_URL) return "voicestudio";
  if (env.CARTESIA_API_KEY) return "cartesia";
  if (env.GEMINI_API_KEY) return "gemini";
  return "browser";
}
