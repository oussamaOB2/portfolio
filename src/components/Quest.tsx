"use client";

import { useState } from "react";
import { m as motion } from "framer-motion";
import { Check, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { badgeMeta, useQuest } from "@/components/QuestProvider";
import { quizQuestions } from "@/data/portfolio";
import { LEVELS } from "@/lib/quest";

export function Quest() {
  const { state, badges, level, award, reset } = useQuest();
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [showBadges, setShowBadges] = useState(false);

  const answer = (qid: string, idx: number) => {
    if (selected[qid] !== undefined) return;
    setSelected((s) => ({ ...s, [qid]: idx }));
    const q = quizQuestions.find((x) => x.id === qid);
    if (q && idx === q.answer) {
      award(`answer:${qid}`, 20, "Answered a quiz question correctly");
    }
  };

  const correctCount = quizQuestions.filter((q) => selected[q.id] === q.answer).length;

  return (
    <section id="quest" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="mb-8 max-w-2xl">
        <p className="section-label mb-2">Recruiter Quest</p>
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Evaluate Oussama. Earn XP while you do.
        </h2>
        <p className="mt-3 text-ct-subtext1">
          A light gamified layer over real content: explore case studies, quiz yourself on architecture decisions, run a role match and unlock badges. Progress is saved in your browser.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4 }}
          className="card relative overflow-hidden p-5 sm:p-6"
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-ct-yellow/10 blur-2xl" aria-hidden />
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-xl border border-ct-yellow/30 bg-ct-yellow/10 font-display text-2xl text-ct-yellow" aria-hidden>
              {level.current.icon}
            </span>
            <div>
              <p className="font-mono text-[11px] text-ct-subtext0">Your level</p>
              <p className="font-display text-xl font-bold text-ct-text">{level.current.name}</p>
            </div>
            <span className="ml-auto rounded-full border border-ct-yellow/30 bg-ct-yellow/10 px-3 py-1 font-mono text-xs text-ct-yellow">
              {state.xp} XP
            </span>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex justify-between font-mono text-[11px] text-ct-subtext0">
              <span>{level.next ? `Next: ${level.next.name}` : "Max level reached"}</span>
              <span>{level.next ? `${level.next.min - state.xp} XP to go` : "100%"}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-ct-surface0">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-ct-blue via-ct-mauve to-ct-pink"
                animate={{ width: `${Math.round(level.progress * 100)}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            {state.seen.filter((s) => s.startsWith("project:")).length > 0 && (
              <div className="rounded-lg border border-ct-surface0/70 bg-ct-mantle/50 px-3 py-2">
                <p className="font-mono text-[10px] text-ct-subtext0">projects explored</p>
                <p className="font-display text-lg font-bold">{state.seen.filter((s) => s.startsWith("project:")).length}</p>
              </div>
            )}
            <div className="rounded-lg border border-ct-surface0/70 bg-ct-mantle/50 px-3 py-2">
              <p className="font-mono text-[10px] text-ct-subtext0">AI questions</p>
              <p className="font-display text-lg font-bold">{state.aiQuestions}</p>
            </div>
            <div className="rounded-lg border border-ct-surface0/70 bg-ct-mantle/50 px-3 py-2">
              <p className="font-mono text-[10px] text-ct-subtext0">quiz correct</p>
              <p className="font-display text-lg font-bold">
                {correctCount}/{quizQuestions.length}
              </p>
            </div>
            <div className="rounded-lg border border-ct-surface0/70 bg-ct-mantle/50 px-3 py-2">
              <p className="font-mono text-[10px] text-ct-subtext0">badges</p>
              <p className="font-display text-lg font-bold">
                {badges.length}/{badgeMeta.length}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBadges((v) => !v)}
            className="btn btn-ghost mt-5 w-full"
            aria-expanded={showBadges}
          >
            <Trophy size={15} aria-hidden /> {showBadges ? "Hide" : "Show"} badge wall
          </button>

          {showBadges && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {badgeMeta.map((b) => {
                const earned = badges.includes(b.id);
                return (
                  <div
                    key={b.id}
                    className={`rounded-lg border px-3 py-2.5 transition-colors ${
                      earned
                        ? "border-ct-yellow/40 bg-ct-yellow/10"
                        : "border-ct-surface0/60 bg-ct-mantle/30 opacity-60"
                    }`}
                    title={b.description}
                  >
                    <span className="text-lg" aria-hidden>
                      {earned ? b.emoji : "🔒"}
                    </span>
                    <p className="mt-1 text-xs font-semibold text-ct-text">{b.name}</p>
                    <p className="text-[10.5px] leading-snug text-ct-subtext0">{b.description}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-ct-surface0/60 pt-3">
            <p className="font-mono text-[10.5px] text-ct-subtext0">
              {LEVELS.length} levels · {badgeMeta.length} badges
            </p>
            <button
              type="button"
              onClick={() => {
                reset();
                setSelected({});
              }}
              className="inline-flex items-center gap-1 font-mono text-[11px] text-ct-subtext0 transition-colors hover:text-ct-red"
            >
              <RotateCcw size={11} aria-hidden /> reset progress
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="card p-5 sm:p-6"
        >
          <p className="flex items-center gap-2 font-display text-lg font-bold">
            <Sparkles size={17} className="text-ct-blue" aria-hidden /> Architecture quiz
          </p>
          <p className="mt-1 text-sm text-ct-subtext0">
            Three questions based on the case studies. Correct answers are worth 20 XP.
          </p>

          <ol className="mt-5 space-y-5">
            {quizQuestions.map((q) => {
              const chosen = selected[q.id];
              const answered = chosen !== undefined;
              return (
                <li key={q.id}>
                  <p className="text-sm font-semibold text-ct-text">{q.question}</p>
                  <div className="mt-2 grid gap-1.5">
                    {q.options.map((opt, i) => {
                      const isCorrect = i === q.answer;
                      const isChosen = chosen === i;
                      let cls = "border-ct-surface1 bg-ct-mantle/40 text-ct-subtext1 hover:border-ct-mauve/60 hover:text-ct-text";
                      if (answered && isCorrect) cls = "border-ct-green/50 bg-ct-green/10 text-ct-green";
                      else if (answered && isChosen && !isCorrect) cls = "border-ct-red/50 bg-ct-red/10 text-ct-red";
                      else if (answered) cls = "border-ct-surface0/50 bg-ct-mantle/20 text-ct-subtext0";
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={answered}
                          onClick={() => answer(q.id, i)}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${cls}`}
                        >
                          <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-current font-mono text-[9px]">
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="flex-1">{opt}</span>
                          {answered && isCorrect && <Check size={14} aria-hidden />}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2 rounded-lg border border-ct-surface0/70 bg-ct-mantle/40 px-3 py-2 text-xs leading-relaxed text-ct-subtext1"
                    >
                      {q.explain}
                    </motion.p>
                  )}
                </li>
              );
            })}
          </ol>
        </motion.div>
      </div>
    </section>
  );
}
