import { describe, expect, it } from "vitest";
import { createSpeechEnvelope, estimateSpeechMs, rmsLevel, smoothLevel, SPEECH_MAX_MS, SPEECH_MIN_MS } from "@/lib/lipsync";

describe("lip-sync envelope", () => {
  it("estimates speech duration within sane bounds", () => {
    expect(estimateSpeechMs("")).toBe(SPEECH_MIN_MS);
    expect(estimateSpeechMs("Hi")).toBe(SPEECH_MIN_MS);
    expect(estimateSpeechMs("x".repeat(5000))).toBe(SPEECH_MAX_MS);
    const mid = estimateSpeechMs("SmartDocs AI is a six-layer document intelligence platform.");
    expect(mid).toBeGreaterThan(SPEECH_MIN_MS);
    expect(mid).toBeLessThan(10_000);
  });

  it("starts at zero, rises during speech, and returns to zero after the end", () => {
    const env = createSpeechEnvelope("Hello there. This is Virtual Oussama speaking to you.");
    expect(env.sample(-10)).toBe(0);
    expect(env.sample(0)).toBe(0);
    let peak = 0;
    for (let t = 200; t < env.durationMs - 300; t += 20) peak = Math.max(peak, env.sample(t));
    expect(peak).toBeGreaterThan(0.4);
    expect(env.sample(env.durationMs + 5)).toBe(0);
  });

  it("closes the mouth at punctuation pauses", () => {
    const env = createSpeechEnvelope("One two three. Four five six seven eight nine ten.");
    const sentenceEnd = Math.floor((14 / "One two three. Four five six seven eight nine ten.".length) * env.durationMs);
    // somewhere inside the sentence pause following the period the envelope rests
    let rested = false;
    for (let t = sentenceEnd; t < Math.min(env.durationMs, sentenceEnd + 260); t += 10) {
      if (env.sample(t) === 0) rested = true;
    }
    expect(rested).toBe(true);
  });

  it("is deterministic for identical text", () => {
    const a = createSpeechEnvelope("Deterministic speech envelope.");
    const b = createSpeechEnvelope("Deterministic speech envelope.");
    for (let t = 0; t < a.durationMs; t += 300) expect(a.sample(t)).toBe(b.sample(t));
  });

  it("computes RMS level from byte and float buffers", () => {
    expect(rmsLevel([])).toBe(0);
    expect(rmsLevel(new Uint8Array(64).fill(128))).toBe(0);
    const loud = new Uint8Array(64).fill(0).map((_, i) => (i % 2 ? 200 : 56));
    expect(rmsLevel(loud)).toBeGreaterThan(0.7);
    expect(rmsLevel(new Float32Array(64).fill(0.001), false)).toBeLessThan(0.1);
    expect(rmsLevel(new Float32Array(64).fill(0.2), false)).toBeCloseTo(0.62, 2);
  });

  it("smooths quickly on attack and gently on release", () => {
    const rise = smoothLevel(0, 1, 0.1);
    const fall = 1 - smoothLevel(1, 0, 0.1);
    expect(rise).toBeGreaterThan(0.7);
    expect(fall).toBeLessThan(0.7);
    expect(smoothLevel(0.5, 0.5, 0.1)).toBeCloseTo(0.5, 6);
  });
});
