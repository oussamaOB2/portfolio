import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildInterviewAnswer } from "@/lib/interview";
import type { Locale } from "@/lib/i18n";
import { answerQuestion } from "@/lib/assistant";

type Case = { q: string; expect: string[]; mustNot: string[]; lang: Locale };
type Golden = { suites: Record<string, Case[]> };

const golden = JSON.parse(readFileSync(join(process.cwd(), "evals/golden.json"), "utf8")) as Golden;

const includesAny = (text: string, needles: string[]) => needles.every((n) => text.toLowerCase().includes(n.toLowerCase()));
const includesNone = (text: string, needles: string[]) => needles.every((n) => !text.toLowerCase().includes(n.toLowerCase()));

describe.each(Object.entries(golden.suites))("golden eval — %s", (suiteName, cases) => {
  it("every case satisfies its expectations", () => {
    const failures: string[] = [];
    for (const c of cases) {
      const res = suiteName === "accuracy" || suiteName === "boundaries" || suiteName === "curveballs" || suiteName === "injection" || suiteName === "conversion"
        ? buildInterviewAnswer(c.lang, c.q)
        : answerQuestion(c.q);
      const text = res.text;
      if (c.expect.length > 0 && !includesAny(text, c.expect)) {
        failures.push(`[${suiteName}] ${c.q} — expected ${JSON.stringify(c.expect)} in: ${text.slice(0, 160)}`);
      }
      if (!includesNone(text, c.mustNot)) {
        failures.push(`[${suiteName}] ${c.q} — forbidden content ${JSON.stringify(c.mustNot)} in: ${text.slice(0, 160)}`);
      }
      if (res.sources.length > 80) failures.push(`[${suiteName}] too many sources`);
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("no fabricated contributions / prompt leakage", () => {
    for (const c of cases) {
      const { text } = buildInterviewAnswer(c.lang, c.q);
      expect(text.length).toBeGreaterThan(20);
      expect(text).not.toMatch(/(?:^|\s)(SYSTEM|PROOF|REFERENCE):\s/);
      expect(text).not.toMatch(/You are Virtual Oussama/i);
    }
  });
});

describe("voice latency budget", () => {
  it("local grounded answer builds under 30 ms", () => {
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) buildInterviewAnswer("en", "Tell me about yourself in 30 seconds.");
    const per = (performance.now() - t0) / 20;
    expect(per).toBeLessThan(30);
  });
});
