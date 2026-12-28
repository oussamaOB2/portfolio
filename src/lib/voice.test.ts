import { describe, expect, it } from "vitest";
import {
  blobToBase64,
  canRecordAudio,
  chunkForSpeech,
  describeSpeechError,
  pickRecorderMime,
  pickVoice,
  recognitionLanguage,
  SPEECH_LOCALE,
  toSpokenText,
} from "@/lib/voice";

describe("voice helpers", () => {
  it("cleans answer text for speech", () => {
    expect(toSpokenText("**SmartDocs AI** — `RAG` at https://example.com, email oussama@test.com")).toBe(
      "SmartDocs AI — RAG at link, email oussama at test.com",
    );
  });

  it("splits long answers into queue-sized chunks", () => {
    const long = Array.from({ length: 12 }, (_, i) => `Sentence number ${i + 1} explains a project detail.`).join(" ");
    const chunks = chunkForSpeech(long, 120);
    expect(chunks.length).toBeGreaterThan(2);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(120);
    expect(chunks.join(" ")).toContain("Sentence number 12");
  });

  it("splits a single very long sentence on word boundaries", () => {
    const long = Array.from({ length: 30 }, () => "microservice").join(" ");
    const chunks = chunkForSpeech(long, 50);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(50);
  });

  it("prefers a natural male English voice", () => {
    const voices = [
      { name: "Thomas", lang: "fr-FR", localService: true, default: false },
      { name: "Google US English", lang: "en-US", localService: false, default: false },
      { name: "Daniel", lang: "en-GB", localService: true, default: true },
    ];
    expect(pickVoice(voices)?.name).toBe("Daniel");
    expect(pickVoice([])).toBeNull();
  });

  it("prefers a Tunisian male Arabic voice over a female Arabic voice", () => {
    const voices = [
      { name: "Microsoft Hoda", lang: "ar-TN", localService: true, default: false },
      { name: "Microsoft Hedi", lang: "ar-TN", localService: true, default: false },
      { name: "Google US English", lang: "en-US", localService: false, default: false },
    ];
    expect(pickVoice(voices, "ar")?.name).toBe("Microsoft Hedi");
  });

  it("picks Hedi when only a Tunisian voice exists", () => {
    const voices = [{ name: "Microsoft Hedi", lang: "ar-TN", localService: true, default: false }];
    expect(pickVoice(voices, "ar")?.name).toBe("Microsoft Hedi");
  });

  it("selects a French or Arabic voice when requested", () => {
    const voices = [
      { name: "Google US English", lang: "en-US", localService: false, default: false },
      { name: "Google français", lang: "fr-FR", localService: false, default: false },
      { name: "Microsoft Hodi", lang: "ar-TN", localService: true, default: false },
    ];
    expect(pickVoice(voices, "fr")?.name).toBe("Google français");
    expect(pickVoice(voices, "ar")?.name).toBe("Microsoft Hodi");
    expect(SPEECH_LOCALE).toEqual({ en: "en-US", fr: "fr-FR", ar: "ar-TN" });
  });

  it("maps browser language to recognition locale", () => {
    expect(recognitionLanguage("en-GB")).toBe("en-US");
    expect(recognitionLanguage("fr-FR")).toBe("fr-FR");
    expect(recognitionLanguage("ar-TN")).toBe("ar-TN");
    expect(recognitionLanguage(undefined)).toBe("en-US");
  });

  it("explains permission and missing-microphone errors", () => {
    expect(describeSpeechError("not-allowed")).toContain("permission");
    expect(describeSpeechError("audio-capture")).toContain("No microphone");
    expect(describeSpeechError("aborted")).toBe("");
  });
});

describe("recorded-audio voice input helpers", () => {
  it("tells the user recording fallback is used when browser recognition is offline", () => {
    expect(describeSpeechError("network")).toMatch(/recording/i);
  });

  it("reports recording as unavailable in a non-browser environment", () => {
    expect(canRecordAudio()).toBe(false);
    expect(pickRecorderMime()).toBe("");
  });

  it("encodes an audio blob to base64 for the transcription route", async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3, 250])], { type: "audio/webm" });
    expect(await blobToBase64(blob)).toBe("AQID+g==");
  });
});
