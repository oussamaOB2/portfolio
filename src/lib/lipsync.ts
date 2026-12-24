/**
 * Lip-sync helpers for the 3D interview avatar.
 *
 * Two amplitude sources feed the mouth animation:
 *  1. Real audio analysis of a cloned-voice clip played through an
 *     `AudioContext` analyser (RMS of the time-domain buffer).
 *  2. A deterministic synthetic speech envelope when the browser's
 *     SpeechSynthesis API is used, because browsers do not expose the
 *     synthesized output for analysis. The envelope follows syllable rate and
 *     inserts pauses at punctuation so the motion reads as natural speech.
 */

export const SPEECH_MS_PER_CHAR = 58;
export const SPEECH_MIN_MS = 1100;
export const SPEECH_MAX_MS = 90_000;

/** Total expected speaking duration for a text in milliseconds. */
export function estimateSpeechMs(text: string): number {
  const chars = text.trim().length;
  return Math.min(SPEECH_MAX_MS, Math.max(SPEECH_MIN_MS, 500 + chars * SPEECH_MS_PER_CHAR));
}

/**
 * Root-mean-square level of a Web Audio time-domain buffer (values centred on
 * 128 in a Uint8Array, or -1..1 in a Float32Array). Returns 0..1.
 */
export function rmsLevel(samples: ArrayLike<number>, isByte = true): number {
  const n = samples.length;
  if (n === 0) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const v = isByte ? (samples[i] - 128) / 128 : samples[i];
    sum += v * v;
  }
  const rms = Math.sqrt(sum / n);
  // Map typical speech RMS (~0.05..0.35) into a useful 0..1 mouth range.
  return Math.max(0, Math.min(1, rms * 3.1));
}

export type SpeechEnvelope = {
  /** Amplitude at elapsed ms since speech began. Returns 0..1. */
  sample(elapsedMs: number): number;
  /** Total duration in ms before the envelope returns to rest. */
  durationMs: number;
};

type PauseWindow = { start: number; end: number };

/**
 * Builds a deterministic speech amplitude envelope for `text`.
 * The mouth moves at roughly a 4.2 Hz syllable rhythm with slight irregularity
 * and briefly closes on commas, periods, question marks and newlines.
 */
export function createSpeechEnvelope(text: string): SpeechEnvelope {
  const clean = text.replace(/\s+/g, " ").trim();
  const durationMs = estimateSpeechMs(clean);
  const pauses: PauseWindow[] = [];

  if (clean.length > 0) {
    let lastPause = -1;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === "." || ch === "!" || ch === "?" || ch === ";" || ch === ":" || ch === "…") {
        const at = Math.floor(((i + 1) / clean.length) * durationMs);
        if (at - lastPause > 350) {
          const len = ch === "." || ch === "?" || ch === "!" ? 190 : 110;
          pauses.push({ start: at, end: Math.min(durationMs, at + len) });
          lastPause = at;
        }
      } else if (ch === "," && i > 20) {
        const at = Math.floor(((i + 1) / clean.length) * durationMs);
        if (at - lastPause > 350) {
          pauses.push({ start: at, end: Math.min(durationMs, at + 90) });
          lastPause = at;
        }
      }
    }
  }

  return {
    durationMs,
    sample(elapsedMs: number): number {
      if (elapsedMs < 0 || elapsedMs >= durationMs) return 0;
      for (const p of pauses) {
        if (elapsedMs >= p.start && elapsedMs < p.end) return 0;
      }
      const t = elapsedMs / 1000;
      // Syllable-rate pulses with two harmonics and a slow phrase sway.
      const syllable = 0.5 + 0.5 * Math.sin(2 * Math.PI * 4.2 * t);
      const shimmer = 0.5 + 0.5 * Math.sin(2 * Math.PI * 7.7 * t + 0.8);
      const phrase = 0.78 + 0.22 * Math.sin(2 * Math.PI * 0.31 * t);
      // Fade in/out at the very edges so the jaw never snaps.
      const fadeIn = Math.min(1, elapsedMs / 120);
      const fadeOut = Math.min(1, (durationMs - elapsedMs) / 220);
      const raw = (0.28 + 0.62 * syllable * (0.65 + 0.35 * shimmer)) * phrase * fadeIn * fadeOut;
      return Math.max(0, Math.min(1, raw));
    },
  };
}

/** One-pole smoothing so mouth motion is fluid across throttled frames. */
export function smoothLevel(current: number, target: number, dtSeconds: number, attack = 18, release = 10): number {
  const rate = target > current ? attack : release;
  const k = 1 - Math.exp(-rate * Math.max(0, dtSeconds));
  return current + (target - current) * k;
}
