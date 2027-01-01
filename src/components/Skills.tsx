import { Award, GraduationCap, Languages } from "lucide-react";
import { WordReveal } from "@/components/ui/WordReveal";
import { certifications, education, skillGroups, spokenLanguages } from "@/data/portfolio";

const toneBorder: Record<string, string> = {
  blue: "border-t-ct-blue",
  mauve: "border-t-ct-mauve",
  green: "border-t-ct-green",
  peach: "border-t-ct-peach",
  teal: "border-t-ct-teal",
  yellow: "border-t-ct-yellow",
};

const toneText: Record<string, string> = {
  blue: "text-ct-blue",
  mauve: "text-ct-mauve",
  green: "text-ct-green",
  peach: "text-ct-peach",
  teal: "text-ct-teal",
  yellow: "text-ct-yellow",
};

// Static class names so Tailwind emits the background utilities.
const toneBar: Record<string, string> = {
  blue: "bg-ct-blue",
  mauve: "bg-ct-mauve",
  green: "bg-ct-green",
  peach: "bg-ct-peach",
  teal: "bg-ct-teal",
  yellow: "bg-ct-yellow",
};

export function Skills() {
  return (
    <section id="skills" data-cinema data-chapter="04" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="cin-rise mb-8 max-w-2xl">
        <p className="section-label mb-2" data-cin-reveal>Skills &amp; education</p>
        <WordReveal as="h2" className="type-h2" text="A stack chosen for shipping" />
        <WordReveal
          className="type-lead mt-3"
          text="Six areas, each anchored in delivered projects — from full-stack and DevOps to AI agent management, MCP configuration and evals. Levels reflect real project usage, not tutorials."
        />
        <span className="cin-rule" aria-hidden />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2 min-[1700px]:grid-cols-3" data-cards="3">
        {skillGroups.map((g) => (
          <div
            key={g.title}
            className={`cin-sheen card relative overflow-clip border-t-2 p-5 ${toneBorder[g.tone]}`}
            data-journey
          >
            <h3 className={`font-display text-lg font-bold leading-snug tracking-tight ${toneText[g.tone]}`}>{g.title}</h3>
            <ul className="mt-3.5 space-y-2.5">
              {g.items.map((item) => (
                <li key={item.name}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[15px] leading-snug text-ct-text">{item.name}</span>
                    <span
                      className="relative block h-1.5 w-14 overflow-hidden rounded-full bg-ct-surface1"
                      role="img"
                      aria-label={`${item.level} out of 5`}
                    >
                      <span
                        className={`cin-bar absolute inset-y-0 left-0 rounded-full ${toneBar[g.tone]}`}
                        style={{ width: `${item.level * 20}%` }}
                      />
                    </span>
                  </div>
                  {item.note && <p className="mt-0.5 font-mono text-xs leading-snug text-ct-subtext0">{item.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div id="education" className="mt-12 grid gap-4 lg:grid-cols-[1.4fr_0.6fr]" data-split>
        <div className="cin-sheen card p-5 sm:p-6" data-journey="left">
          <p className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
            <GraduationCap size={18} className="text-ct-mauve" aria-hidden /> Education
          </p>
          <ol className="space-y-4">
            {education.map((ed) => (
              <li key={ed.degree} className="border-b border-ct-surface0/60 pb-4 last:border-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-ct-text">{ed.degree}</p>
                  <span className="font-mono text-xs text-ct-subtext0">{ed.period}</span>
                </div>
                <p className="mt-0.5 text-sm text-ct-mauve">{ed.school}</p>
                <p className="mt-1 font-mono text-xs text-ct-subtext0">{ed.place}</p>
                {ed.note && <p className="mt-1.5 text-xs leading-relaxed text-ct-subtext0">{ed.note}</p>}
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-4">
          <div className="card p-5" data-journey="right">
            <p className="mb-3 flex items-center gap-2 font-display text-base font-bold">
              <Award size={16} className="text-ct-yellow" aria-hidden /> Certifications
            </p>
            <ul className="space-y-2.5">
              {certifications.map((c) => (
                <li key={c.name} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ct-yellow" aria-hidden />
                  <div>
                    <p className="text-sm text-ct-text">{c.name}</p>
                    <p className="text-xs text-ct-subtext0">{c.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-5">
            <p className="mb-3 flex items-center gap-2 font-display text-base font-bold">
              <Languages size={16} className="text-ct-teal" aria-hidden /> Languages
            </p>
            <ul className="space-y-2">
              {spokenLanguages.map((l) => (
                <li key={l.name} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-ct-text">{l.name}</span>
                  <span className="font-mono text-xs text-ct-subtext0">{l.level}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
