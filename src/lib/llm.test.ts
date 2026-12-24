import { describe, expect, it } from "vitest";
import { buildGroundedPrompt, cleanQuestion, sanitizeLlmAnswer, MAX_QUESTION_CHARS } from "@/lib/llm";

describe("grounded LLM prompt", () => {
  it("cleans control characters and bounds question length", () => {
    const cleaned = cleanQuestion("  What\u0000 is\n CastiRo7ek?  " + "x".repeat(900));
    expect(cleaned).not.toContain("\u0000");
    expect(cleaned.length).toBe(MAX_QUESTION_CHARS);
    expect(cleanQuestion("What is CastiRo7ek?")).toBe("What is CastiRo7ek?");
  });

  it("strips markdown and URLs from spoken answer", () => {
    const out = sanitizeLlmAnswer("**CastiRo7ek** is a [casting platform](https://example.com) built in Flutter.");
    expect(out).toBe("CastiRo7ek is a casting platform built in Flutter.");
  });

  it("bounds overly long answers on a sentence boundary", () => {
    const long = "CastiRo7ek is a casting platform. ".repeat(60);
    const out = sanitizeLlmAnswer(long);
    expect(out.length).toBeLessThanOrEqual(700);
    expect(out.endsWith(".")).toBe(true);
  });

  it("builds a prompt grounded in the verified local twin answer for EN/FR/AR", () => {
    for (const lang of ["en", "fr", "ar"] as const) {
      const prompt = buildGroundedPrompt(lang, "What is SmartDocs AI?");
      expect(prompt.user).toContain("REFERENCE:");
      expect(prompt.user).toMatch(/SmartDocs AI/);
      expect(prompt.user).toContain("Language:");
      expect(prompt.system).toContain("Virtual Oussama");
    }
  });

  it("keeps French and Arabic questions grounded in the localized twin facts", () => {
    const fr = buildGroundedPrompt("fr", "Qu'avez-vous construit pour CastiRo7ek ?");
    expect(fr.user).toMatch(/CastiRo7ek/);
    expect(fr.user).toContain("Language: French");
    const ar = buildGroundedPrompt("ar", "ما هو مشروع CastiRo7ek؟");
    expect(ar.user).toMatch(/CastiRo7ek/);
    expect(ar.user).toContain("Language: Arabic");
  });
});
