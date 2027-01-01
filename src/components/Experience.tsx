import { Briefcase, ExternalLink, MapPin } from "lucide-react";
import { experiences, workProcess as process, services } from "@/data/portfolio";
import { WordReveal } from "@/components/ui/WordReveal";

export function Experience() {
  return (
    <section id="experience" data-cinema data-chapter="03" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="cin-rise mb-8 max-w-2xl">
        <p className="section-label mb-2" data-cin-reveal>Experience</p>
        <WordReveal as="h2" className="type-h2" text="Work that reached production" />
        <WordReveal
          className="type-lead mt-3"
          text="Freelance delivery, startup internships and a QA automation role — each with a clear scope, a stack and outcomes."
        />
        <span className="cin-rule" aria-hidden />
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]" data-split>
        <ol
          className="cin-timeline relative space-y-4 border-l border-ct-surface0 pl-5 sm:pl-6"
          data-scroll-group
          style={{ ["--cin-n" as string]: experiences.length }}
        >
          {experiences.map((e, i) => (
            <li key={e.company} className="relative" style={{ ["--cin-i" as string]: i }}>
              <span
                className="cin-chapter font-display"
                aria-hidden
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                className="cin-node absolute -left-[27px] top-5 grid h-4 w-4 place-items-center rounded-full border border-ct-base bg-ct-mauve sm:-left-[31px]"
                aria-hidden
              />
              <article className="card card-hover p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-bold leading-snug tracking-tight text-ct-text">{e.role}</h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-ct-mauve">
                      <Briefcase size={13} aria-hidden /> {e.company}
                      <span className="text-ct-subtext0">·</span>
                      <span className="font-mono text-xs text-ct-subtext0">{e.type}</span>
                    </p>
                  </div>
                  <span className="rounded-full border border-ct-surface1 px-2.5 py-0.5 font-mono text-xs text-ct-subtext0">
                    {e.period}
                  </span>
                </div>

                <p className="mt-2 flex items-center gap-1.5 font-mono text-xs text-ct-subtext0">
                  <MapPin size={11} aria-hidden /> {e.location}
                </p>

                <p className="type-body mt-3">{e.blurb}</p>

                {e.highlights.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {e.highlights.map((h) => (
                      <li key={h} className="flex gap-2.5 text-sm leading-relaxed text-ct-subtext1">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ct-blue" aria-hidden />
                        {h}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {e.stack.map((s) => (
                    <span key={s} className="chip">
                      {s}
                    </span>
                  ))}
                </div>

                {e.link && (
                  <a
                    href={e.link}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ct-blue hover:text-ct-sapphire"
                  >
                    Visit live product <ExternalLink size={13} aria-hidden />
                  </a>
                )}
              </article>
            </li>
          ))}
        </ol>

        <div className="space-y-4">
          <div id="services" className="cin-sheen card scroll-mt-24 p-5" data-journey="right">
            <p className="section-label mb-2">Services for clients</p>
            <ul className="space-y-3">
              {services.map((s) => (
                <li key={s.title} className="border-b border-ct-surface0/60 pb-3 last:border-0 last:pb-0">
                  <p className="text-[15px] font-semibold leading-snug text-ct-text">{s.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ct-subtext1">{s.detail}</p>
                  <p className="mt-1 font-mono text-xs text-ct-green">{s.deliverable}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="cin-sheen card p-5" data-journey="right">
            <p className="section-label mb-2">How I work</p>
            <ol className="space-y-3">
              {process.map((p, i) => (
                <li key={p.step} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-ct-surface1 bg-ct-mantle font-mono text-xs text-ct-mauve">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ct-text">{p.step}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ct-subtext1">{p.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
