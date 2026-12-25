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

  it("routes every curated starter to a non-empty grounded answer", () => {
    for (const lang of LOCALES) {
      for (const starter of interviewStarters[lang]) {
        const res = buildInterviewAnswer(lang, starter.question);
        expect(res.text.length, `${lang}:${starter.id}`).toBeGreaterThan(80);
        expect(res.sources.length, `${lang}:${starter.id}`).toBeGreaterThan(0);
        expect(res.text, `${lang}:${starter.id}`).not.toMatch(/don't have a matching fact|pas de fait correspondant|ليست لدي معلومة/);
      }
    }
  });

  it("answers identity questions in FR and AR without a no-match fallback", () => {
    const fr = buildInterviewAnswer("fr", "Alors, qui est Oussama ?");
    expect(fr.intent).toBe("profile");
    expect(fr.text).toMatch(/ingénieur logiciel/i);
    const ar = buildInterviewAnswer("ar", "من هو أسامة؟");
    expect(ar.intent).toBe("profile");
    expect(ar.text).toMatch(/أسامة/);
    expect(ar.sources.length).toBeGreaterThan(0);
  });

  it("gives a facts-only 30-second pitch in EN, FR and AR", () => {
    const en = buildInterviewAnswer("en", "Tell me about yourself in 30 seconds.");
    expect(en.text).toContain("SmartDocs AI");
    expect(en.text).toContain("CastiRo7ek");
    expect(en.text).toContain("AutoHub");
    const fr = buildInterviewAnswer("fr", "Présentez-vous en 30 secondes.");
    expect(fr.text).toMatch(/SmartDocs AI/);
    expect(fr.text).toMatch(/CastiRo7ek/);
    const ar = buildInterviewAnswer("ar", "عرّفني بنفسك في 30 ثانية.");
    expect(ar.text).toMatch(/SmartDocs AI/);
    expect(ar.text).toMatch(/CastiRo7ek/);
  });

  it("strips citations and markdown from spoken answers", () => {
    expect(spokenAnswer("SmartDocs AI — [source](https://x) is live.")).toBe("SmartDocs AI — is live.");
  });
});
