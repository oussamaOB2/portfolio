"use client";

import { useMemo, useState } from "react";
import { m as motion } from "framer-motion";
import { CheckCircle2, Gauge, Target } from "lucide-react";
import { roles } from "@/data/portfolio";
import { scoreRole } from "@/lib/assistant";
import { useQuest } from "@/components/QuestProvider";

export function RoleMatch() {
  const [roleId, setRoleId] = useState(roles[0].id);
  const [selected, setSelected] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [ran, setRan] = useState(false);
  const { award } = useQuest();

  const chips = useMemo(() => {
    const role = roles.find((r) => r.id === roleId) ?? roles[0];
    return Object.keys(role.weights);
  }, [roleId]);

  const result = useMemo(() => {
    if (!ran) return null;
    return scoreRole(roleId, `${selected.join(" ")} ${text}`);
  }, [ran, roleId, selected, text]);

  const run = () => {
    setRan(true);
    award("fit", 40, "Ran a role match");
  };

  return (
    <div className="card p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-label mb-1">AI role-fit matcher</p>
          <h3 className="font-display text-xl font-bold">How well does Oussama fit your role?</h3>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ct-blue/30 bg-ct-blue/10 px-2.5 py-1 font-mono text-[11px] text-ct-blue">
          <Gauge size={12} aria-hidden /> on-device scoring
        </span>
      </div>

      <div className="mb-4">
        <label htmlFor="role-select" className="mb-1.5 block text-xs font-medium text-ct-subtext0">
          Pick the role you are hiring for
        </label>
        <select
          id="role-select"
          value={roleId}
          onChange={(e) => {
            setRoleId(e.target.value);
            setSelected([]);
            setRan(false);
          }}
          className="w-full rounded-lg border border-ct-surface1 bg-ct-base px-3 py-2.5 text-sm text-ct-text focus:border-ct-mauve focus:outline-none sm:w-auto"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-4">
        <p className="mb-2 text-xs font-medium text-ct-subtext0">
          Tick the skills your role requires (or paste your job description)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => {
            const on = selected.includes(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setSelected((prev) => (on ? prev.filter((x) => x !== c) : [...prev, c]));
                  setRan(false);
                }}
                className={`rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  on
                    ? "border-ct-mauve bg-ct-mauve/20 text-ct-mauve"
                    : "border-ct-surface1 text-ct-subtext0 hover:border-ct-surface2"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      <label htmlFor="jd" className="mb-1.5 block text-xs font-medium text-ct-subtext0">
        Or paste a job description (keywords are matched locally)
      </label>
      <textarea
        id="jd"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setRan(false);
        }}
        rows={3}
        placeholder="e.g. Looking for a backend engineer with Spring Boot, Kafka and PostgreSQL…"
        className="mb-4 w-full resize-y rounded-lg border border-ct-surface1 bg-ct-base px-3 py-2.5 text-sm text-ct-text placeholder:text-ct-subtext0 focus:border-ct-mauve focus:outline-none"
      />

      <button type="button" onClick={run} className="btn btn-primary">
        <Target size={15} aria-hidden /> Run match
      </button>

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 10, rotateX: 8 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          style={{ transformPerspective: 900 }}
          className="mt-5 rounded-xl border border-ct-surface0/70 bg-ct-mantle/50 p-4"
        >
          <div className="flex items-center gap-4">
            <div className="relative grid h-16 w-16 shrink-0 place-items-center">
              <svg viewBox="0 0 44 44" className="h-16 w-16 -rotate-90" aria-hidden>
                <circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="4" className="text-ct-surface0" />
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${(result.score / 100) * 113} 113`}
                  className="text-ct-green"
                />
              </svg>
              <span className="absolute font-mono text-sm font-bold text-ct-text">{result.score}</span>
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg font-bold">{result.role}</p>
              <p className="text-xs text-ct-subtext0">
                {result.score >= 85 ? "Strong match" : result.score >= 70 ? "Good match" : "Partial match"} based on ticked skills and job text.
              </p>
            </div>
          </div>

          {result.matched.length > 0 && (
            <div className="mt-3">
              <p className="mb-1.5 font-mono text-[11px] text-ct-subtext0">Matched requirements</p>
              <div className="flex flex-wrap gap-1.5">
                {result.matched.map((m) => (
                  <span key={m} className="inline-flex items-center gap-1 rounded-full border border-ct-green/30 bg-ct-green/10 px-2 py-0.5 font-mono text-[11px] text-ct-green">
                    <CheckCircle2 size={10} aria-hidden /> {m}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 font-mono text-[11px] text-ct-subtext0">Evidence from the portfolio</p>
              <ul className="space-y-1.5">
                {result.evidence.map((e) => (
                  <li key={e} className="flex gap-2 text-xs leading-relaxed text-ct-subtext1">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ct-blue" aria-hidden /> {e}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 font-mono text-[11px] text-ct-subtext0">Questions worth asking in an interview</p>
                <ul className="space-y-1.5">
                  {result.questions.map((q) => (
                    <li key={q} className="flex gap-2 text-xs leading-relaxed text-ct-subtext1">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ct-mauve" aria-hidden /> {q}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1.5 font-mono text-[11px] text-ct-subtext0">Honest gaps to probe</p>
                <ul className="space-y-1.5">
                  {result.gaps.map((g) => (
                    <li key={g} className="flex gap-2 text-xs leading-relaxed text-ct-subtext0">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ct-peach" aria-hidden /> {g}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
