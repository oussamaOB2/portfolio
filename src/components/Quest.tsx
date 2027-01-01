"use client";

import { useState } from "react";
import {
  ArrowRight,
  Brain,
  Check,
  Compass,
  Download,
  FileText,
  Keyboard,
  Lightbulb,
  ListChecks,
  Mail,
  MessageCircle,
  Palette,
  RotateCcw,
  Search,
  Target,
  Trophy,
} from "lucide-react";
import { badgeMeta, useQuest } from "@/components/QuestProvider";
import { quizQuestions, site } from "@/data/portfolio";
import { BADGES } from "@/lib/quest";
import { WordReveal } from "@/components/ui/WordReveal";

const badgeIcon: Record<string, typeof Brain> = {
  scout: Compass,
  "case-explorer": Search,
  "prompt-engineer": MessageCircle,
  "role-matcher": Target,
  "quiz-ace": Brain,
  "terminal-native": Keyboard,
  "cv-collector": FileText,
  connected: Mail,
  "theme-hacker": Palette,
  legend: Trophy,
};

const STEPS = [
  {
    id: "explore",
    title: "Pick a project",
    hint: "Open any case study that looks interesting.",
    cta: "Open SmartDocs AI",
  },
  {
    id: "ask",
    title: "Ask one question",
    hint: "Ask Virtual Oussama anything and get a cited answer.",
    cta: "Talk to Virtual Oussama",
  },
  {
    id: "fit",
    title: "Check your role fit",
    hint: "Run the matcher for the role you are hiring for.",
    cta: "Run role match",
  },
] as const;

export function Quest() {
  const { state, badges, level, award, reset } = useQuest();
  const [quizIndex, setQuizIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const done = {
    explore: state.seen.some((s) => s.startsWith("project:")),
    ask: state.aiQuestions >= 1,
    fit: state.fitRuns >= 1,
  };
  const doneCount = Number(done.explore) + Number(done.ask) + Number(done.fit);
  const allDone = doneCount === 3;

  const go = (id: (typeof STEPS)[number]["id"]) => {
    if (id === "explore") {
      window.dispatchEvent(new CustomEvent("open-project", { detail: "smartdocs-ai" }));
    } else if (id === "ask") {
      document.getElementById("atlas")?.scrollIntoView({ behavior: "smooth" });
      window.dispatchEvent(new CustomEvent("focus-atlas"));
    } else {
      document.getElementById("fit")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const currentQ = quizQuestions[quizIndex];
  const answered = picked !== null;
  const quizDone = state.answers.length;

  return (
    <section id="quest" data-cinema data-chapter="05" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="cin-rise mb-8 max-w-2xl">
          <p className="section-label mb-2" data-cin-reveal>Recruiter Quest</p>
          <WordReveal as="h2" className="type-h2" text="A 2-minute challenge before you hire" />
        <WordReveal
          className="type-lead mt-3"
          text="Three simple steps. No signup, nothing to install. Try the product, see the thinking, then grab the CV."
        />
        <span className="cin-rule" aria-hidden />
      </div>

      <div className="cin-sheen card relative overflow-hidden p-5 sm:p-7" data-journey>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-ct-surface0" aria-hidden>
          <div
            className="h-full bg-gradient-to-r from-ct-blue via-ct-mauve to-ct-pink transition-[width] duration-500 ease-out"
            style={{ width: `${(doneCount / 3) * 100}%` }}
          />
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold">
              {allDone ? "Challenge complete" : `Step ${doneCount + 1} of 3`}
            </span>
            <span className="flex gap-1.5" aria-hidden>
              {STEPS.map((s) => (
                <span
                  key={s.id}
                  className={`h-2 w-2 rounded-full transition-colors ${
                    done[s.id] ? "bg-ct-green" : "bg-ct-surface1"
                  }`}
                />
              ))}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-ct-yellow/30 bg-ct-yellow/10 px-3 py-1 font-mono text-xs text-ct-yellow">
              {level.current.name} · {state.xp} XP
            </span>
            <button
              type="button"
              onClick={() => {
                reset();
                setQuizIndex(0);
                setPicked(null);
              }}
              className="inline-flex items-center gap-1 font-mono text-xs text-ct-subtext0 transition-colors hover:text-ct-red"
            >
              <RotateCcw size={11} aria-hidden /> restart
            </button>
          </div>
        </div>

        <ol className="grid gap-3 md:grid-cols-2 min-[1700px]:grid-cols-3" data-cards="3">
          {STEPS.map((s, i) => {
            const isDone = done[s.id];
            const isNext = !isDone && (i === 0 || done[STEPS[i - 1].id]);
            return (
              <li
                key={s.id}
                data-cin-reveal="fade"
                style={{ ["--cin-delay" as string]: "60ms" }}
                className={`relative rounded-xl border p-4 transition-colors ${
                  isDone
                    ? "border-ct-green/40 bg-ct-green/5"
                    : isNext
                      ? "border-ct-mauve/50 bg-ct-mantle/60"
                      : "border-ct-surface0/70 bg-ct-mantle/30"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg font-mono text-sm font-bold ${
                      isDone
                        ? "bg-ct-green/15 text-ct-green"
                        : isNext
                          ? "bg-ct-mauve/15 text-ct-mauve"
                          : "bg-ct-surface0 text-ct-subtext0"
                    }`}
                    aria-hidden
                  >
                    {isDone ? <Check size={16} /> : i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold text-ct-text">{s.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ct-subtext1">{s.hint}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => go(s.id)}
                  disabled={isDone}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                    isDone
                      ? "cursor-default border border-ct-green/40 text-ct-green"
                      : isNext
                        ? "bg-ct-mauve text-ct-crust hover:bg-ct-lavender"
                        : "border border-ct-surface1 text-ct-subtext1 hover:border-ct-mauve hover:text-ct-mauve"
                  }`}
                >
                  {isDone ? "Done" : s.cta}
                  {!isDone && <ArrowRight size={14} aria-hidden />}
                </button>
              </li>
            );
          })}
        </ol>

        {allDone && (
          <div className="card-in mt-6 overflow-hidden rounded-2xl border border-ct-yellow/40 bg-gradient-to-br from-ct-yellow/10 via-ct-mantle/60 to-ct-mauve/10 p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-ct-yellow/40 bg-ct-yellow/15 text-ct-yellow" aria-hidden>
                <Trophy size={26} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl font-bold text-ct-text">You have seen how Oussama builds.</p>
                <p className="mt-1 text-sm leading-relaxed text-ct-subtext1">
                  In 2 minutes: a 6-layer document AI, an offline-first RAG pipeline, a live mobile product and a clear role-fit assessment. Next step is a conversation.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="/cv.pdf"
                  download
                  onClick={() => award("cv", 15, "Downloaded the CV")}
                  className="btn btn-primary"
                >
                  <Download size={15} aria-hidden /> CV
                </a>
                <a
                  href={`mailto:${site.email}`}
                  onClick={() => award("contact", 25, "Reached out")}
                  className="btn btn-ghost"
                >
                  <Mail size={15} aria-hidden /> Email
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]" data-split>
        <div className="card p-5 sm:p-6" data-journey="left">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-display text-lg font-bold">
              <ListChecks size={17} className="text-ct-blue" aria-hidden /> Bonus: 3 quick questions
            </p>
            <span className="font-mono text-xs text-ct-subtext0">
              {Math.min(quizDone, quizQuestions.length)}/{quizQuestions.length} correct
            </span>
          </div>
          <p className="text-sm text-ct-subtext0">
            Each right answer is worth 20 XP. Wrong answers explain the right one — no penalty.
          </p>

          <div className="mt-4 rounded-xl border border-ct-surface0/70 bg-ct-mantle/40 p-4">
            <p className="font-mono text-xs text-ct-mauve">
              Question {quizIndex + 1} of {quizQuestions.length}
            </p>
            <p className="mt-1.5 text-sm font-semibold text-ct-text">{currentQ.question}</p>
            <div className="mt-3 grid gap-1.5">
              {currentQ.options.map((opt, i) => {
                const isCorrect = i === currentQ.answer;
                const isChosen = picked === i;
                let cls =
                  "border-ct-surface1 bg-ct-mantle/40 text-ct-subtext1 hover:border-ct-mauve/60 hover:text-ct-text";
                if (answered && isCorrect) cls = "border-ct-green/50 bg-ct-green/10 text-ct-green";
                else if (answered && isChosen) cls = "border-ct-red/50 bg-ct-red/10 text-ct-red";
                else if (answered) cls = "border-ct-surface0/50 text-ct-subtext0 opacity-70";
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      setPicked(i);
                      if (isCorrect) award(`answer:${currentQ.id}`, 20, "Correct answer");
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${cls}`}
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-current font-mono text-xs">
                      {answered && isCorrect ? <Check size={11} aria-hidden /> : String.fromCharCode(65 + i)}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className="card-in mt-3 rounded-lg border border-ct-surface0/70 bg-ct-base/60 px-3 py-2.5">
                <p className="text-xs leading-relaxed text-ct-subtext1">{currentQ.explain}</p>
                {quizIndex < quizQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuizIndex((v) => v + 1);
                      setPicked(null);
                    }}
                    className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-ct-blue hover:text-ct-sapphire"
                  >
                    Next question <ArrowRight size={12} aria-hidden />
                  </button>
                ) : (
                  <p className="mt-2.5 font-mono text-xs text-ct-green">That is all three — nice work.</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="card p-5 sm:p-6" data-journey="right">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-display text-lg font-bold">
              <Trophy size={17} className="text-ct-yellow" aria-hidden /> Your badges
            </p>
            <span className="font-mono text-xs text-ct-subtext0">
              {badges.length}/{BADGES.length}
            </span>
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {badgeMeta.map((b) => {
              const earned = badges.includes(b.id);
              return (
                <li
                  key={b.id}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 ${
                    earned
                      ? "border-ct-yellow/40 bg-ct-yellow/10"
                      : "border-ct-surface0/60 bg-ct-mantle/30"
                  }`}
                  title={b.description}
                >
                  <span className={`shrink-0 ${earned ? "text-ct-yellow" : "text-ct-subtext0 opacity-50"}`} aria-hidden>
                    {(() => {
                      const Icon = badgeIcon[b.id] ?? Trophy;
                      return <Icon size={15} />;
                    })()}
                  </span>
                  <div className="min-w-0">
                    <p className={`truncate text-xs font-semibold ${earned ? "text-ct-text" : "text-ct-subtext0"}`}>
                      {b.name}
                    </p>
                    <p className="truncate text-xs text-ct-subtext0">{b.description}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-ct-blue/25 bg-ct-blue/5 px-3 py-2 text-xs text-ct-subtext1">
            <Lightbulb size={13} className="shrink-0 text-ct-blue" aria-hidden />
            Badges unlock automatically as you use the page. They are just for fun.
          </div>
        </div>
      </div>
    </section>
  );
}
