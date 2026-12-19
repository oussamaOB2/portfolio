import { describe, expect, it } from "vitest";
import { answerQuestion, detectIntent, retrieve, scoreRole } from "@/lib/assistant";
import { earnedBadges, initialQuestState, levelFor } from "@/lib/quest";
import { projects, roles, services, faqs } from "@/data/portfolio";

describe("Atlas AI retrieval", () => {
  it("retrieves SmartDocs AI for a RAG question", () => {
    const hits = retrieve("Which project uses RAG and document AI?");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((h) => h.title.includes("SmartDocs"))).toBe(true);
  });

  it("answers a project question with citations", () => {
    const res = answerQuestion("What is AutoHub microservice architecture?");
    expect(res.intent).toBe("project");
    expect(res.text.length).toBeGreaterThan(30);
    expect(res.sources.length).toBeGreaterThan(0);
    expect(res.sources.some((s) => s.title.includes("AutoHub"))).toBe(true);
  });

  it("detects contact intent", () => {
    expect(detectIntent("Is Oussama available for freelance work?")).toBe("contact");
    const res = answerQuestion("How can I hire Oussama?");
    expect(res.text).toContain("oussamabbelgacem@gmail.com");
  });

  it("returns role fit with evidence and gaps", () => {
    const fit = scoreRole("backend", "spring boot eureka gateway mysql postgresql docker");
    expect(fit).not.toBeNull();
    expect(fit!.score).toBeGreaterThanOrEqual(70);
    expect(fit!.evidence.length).toBeGreaterThan(0);
    expect(fit!.gaps.length).toBeGreaterThan(0);
  });

  it("answers without throwing on unknown topics", () => {
    const res = answerQuestion("what is the airspeed velocity of an unladen swallow");
    expect(res.text.length).toBeGreaterThan(10);
  });

  it("every FAQ answer mentions concrete evidence", () => {
    expect(faqs.length).toBeGreaterThanOrEqual(5);
    for (const f of faqs) {
      expect(f.a.length).toBeGreaterThan(80);
    }
  });

  it("every project has stack, metrics, and a summary", () => {
    expect(projects.length).toBeGreaterThanOrEqual(6);
    for (const p of projects) {
      expect(p.stack.length).toBeGreaterThan(2);
      expect(p.metrics.length).toBeGreaterThan(0);
      expect(p.summary.length).toBeGreaterThan(40);
    }
  });

  it("every service maps to a role or offer", () => {
    expect(services.length).toBe(5);
    for (const s of services) expect(s.deliverable.length).toBeGreaterThan(5);
  });

  it("roles cover the seven engineering tracks including agent engineering", () => {
    expect(roles.map((r) => r.id)).toEqual(["fullstack", "backend", "mobile", "ai", "agent", "qa", "devops"]);
  });

  it("scores an AI agent engineer role from agent keywords", () => {
    const fit = scoreRole("agent", "mcp tools evals guardrails agents.md multi-agent observability");
    expect(fit).not.toBeNull();
    expect(fit!.score).toBeGreaterThanOrEqual(85);
    expect(fit!.evidence.some((e) => /agent/i.test(e))).toBe(true);
  });
});

describe("Recruiter Quest", () => {
  it("levels progress monotonically", () => {
    const l0 = levelFor(0);
    const l1 = levelFor(100);
    const l2 = levelFor(600);
    expect(l0.index).toBe(0);
    expect(l1.index).toBe(2);
    expect(l2.index).toBe(3);
    expect(l2.progress).toBe(1);
  });

  it("awards badges from state", () => {
    const badges = earnedBadges({
      ...initialQuestState,
      xp: 200,
      seen: ["section:work", "section:skills", "section:quest", "project:a", "project:b"],
      answers: ["answer:q1", "answer:q2", "answer:q3"],
      terminalCmds: 2,
      aiQuestions: 3,
      fitRuns: 1,
      themeToggles: 1,
      cvDownloads: 1,
      contacted: true,
    });
    expect(badges).toContain("legend");
    expect(badges).toContain("scout");
    expect(badges).toContain("case-explorer");
    expect(badges).toContain("quiz-ace");
    expect(badges).toContain("case-explorer");
    expect(badges).toContain("connected");
  });

  it("fresh state has no badges", () => {
    expect(earnedBadges(initialQuestState)).toEqual([]);
  });
});
