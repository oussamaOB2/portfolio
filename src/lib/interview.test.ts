import { describe, expect, it } from "vitest";
import { buildInterviewAnswer, interviewStarters, spokenAnswer, toRetrievalQuery } from "@/lib/interview";
import { LOCALES } from "@/lib/i18n";

describe("Interview with Virtual Oussama", () => {
  it("grounds SmartDocs questions with citations", () => {
    const res = buildInterviewAnswer("en", "What did you build for SmartDocs AI?");
    expect(res.intent).toBe("project");
    expect(res.text).toContain("SmartDocs AI");
    expect(res.sources.length).toBeGreaterThan(0);
  });

  it("answers in French with project facts and sources", () => {
    const res = buildInterviewAnswer("fr", "Qu'avez-vous construit pour SmartDocs AI ?");
    expect(res.text).toContain("SmartDocs AI");
    expect(res.text).toMatch(/plateforme|documentaire/i);
    expect(res.sources.length).toBeGreaterThan(0);
  });

  it("answers in Arabic with project facts and sources", () => {
    const res = buildInterviewAnswer("ar", "ماذا بنيت في مشروع SmartDocs AI؟");
    expect(res.text).toContain("SmartDocs AI");
    expect(res.text).toMatch(/ذكاء/);
    expect(res.sources.length).toBeGreaterThan(0);
  });

  it("answers availability in all three languages", () => {
    for (const lang of LOCALES) {
      const starters = interviewStarters[lang];
      expect(starters.length).toBeGreaterThanOrEqual(4);
      const q = starters.find((s) => s.id === "availability")!.question;
      const res = buildInterviewAnswer(lang, q);
      expect(res.text.length).toBeGreaterThan(30);
    }
  });

  it("translates French and Arabic questions to English retrieval tokens", () => {
    expect(toRetrievalQuery("fr", "Quelle est l'architecture microservices ?")).toContain("microservices");
    expect(toRetrievalQuery("ar", "هل أسامة متاح للتدريب؟")).toMatch(/internship|available/);
  });

  it("strips citations and markdown from spoken answers", () => {
    expect(spokenAnswer("SmartDocs AI — [source](https://x) is live.")).toBe("SmartDocs AI — is live.");
  });
});
