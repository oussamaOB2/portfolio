import { describe, expect, it } from "vitest";
import { buildTranscript, whatsappShareUrl, WHATSAPP_NUMBER } from "@/lib/relay";

describe("WhatsApp chat relay", () => {
  it("builds a Q&A digest from user and assistant turns", () => {
    const transcript = buildTranscript([
      { role: "assistant", text: "Hello" },
      { role: "user", text: "What is SmartDocs AI?" },
      { role: "assistant", text: "SmartDocs AI is a document intelligence platform built at Legalyz." },
      { role: "user", text: "Can we call?" },
      { role: "assistant", text: "Yes, WhatsApp wa.me/21655435015." },
    ]);
    expect(transcript).toContain("New chat on oussamabelgacem.vercel.app");
    expect(transcript).toContain("Q: What is SmartDocs AI?");
    expect(transcript).toContain("A: SmartDocs AI is a document intelligence platform");
    expect(transcript).toContain("Q: Can we call?");
    expect(transcript).not.toContain("Hello");
  });

  it("truncates long answers and caps the total length", () => {
    const longAnswer = "x".repeat(600);
    const turns = Array.from({ length: 8 }, (_, i) => [
      { role: "user" as const, text: `Question ${i} ${"y".repeat(80)}` },
      { role: "assistant" as const, text: longAnswer },
    ]).flat();
    const transcript = buildTranscript(turns, 500);
    expect(transcript.length).toBeLessThanOrEqual(500);
    expect(transcript.endsWith("…")).toBe(true);
  });

  it("returns the header only when there are no user questions", () => {
    expect(buildTranscript([{ role: "assistant", text: "Hi" }])).toContain("New chat on");
  });

  it("builds a wa.me link with an encoded transcript and the right number", () => {
    const url = whatsappShareUrl("Q: hi & bye\nA: ok");
    expect(url.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`)).toBe(true);
    expect(url).toContain(encodeURIComponent("Q: hi & bye"));
    expect(url).not.toContain("\n");
  });
});
