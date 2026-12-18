import { describe, expect, it } from "vitest";
import {
  chunkForSpeech,
  describeSpeechError,
  pickVoice,
  recognitionLanguage,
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

  it("prefers a natural English voice", () => {
    const voices = [
      { name: "Thomas", lang: "fr-FR", localService: true, default: false },
      { name: "Google US English", lang: "en-US", localService: false, default: false },
      { name: "Daniel", lang: "en-GB", localService: true, default: true },
    ];
    expect(pickVoice(voices)?.name).toBe("Google US English");
    expect(pickVoice([])).toBeNull();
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
