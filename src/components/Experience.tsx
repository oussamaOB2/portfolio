import { Briefcase, ExternalLink, MapPin } from "lucide-react";
import { experiences, workProcess as process, services } from "@/data/portfolio";

export function Experience() {
  return (
    <section id="experience" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="mb-8 max-w-2xl">
        <p className="section-label mb-2">Experience</p>
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Work that reached production
        </h2>
        <p className="mt-3 text-ct-subtext1">
          Freelance delivery, startup internships and a QA automation role — each with a clear scope, a stack and outcomes.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
        <ol className="relative space-y-4 border-l border-ct-surface0 pl-5 sm:pl-6" data-scroll-group>
          {experiences.map((e) => (
            <li key={e.company} className="relative">
              <span
                className="absolute -left-[27px] top-5 grid h-4 w-4 place-items-center rounded-full border border-ct-base bg-ct-mauve sm:-left-[31px]"
                aria-hidden
              />
              <article className="card card-hover p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-ct-text">{e.role}</h3>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ct-mauve">
                      <Briefcase size={13} aria-hidden /> {e.company}
                      <span className="text-ct-subtext0">·</span>
                      <span className="font-mono text-xs text-ct-subtext0">{e.type}</span>
                    </p>
                  </div>
                  <span className="rounded-full border border-ct-surface1 px-2.5 py-0.5 font-mono text-[11px] text-ct-subtext0">
                    {e.period}
                  </span>
                </div>

                <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-ct-subtext0">
                  <MapPin size={11} aria-hidden /> {e.location}
                </p>

                <p className="mt-3 text-sm leading-relaxed text-ct-subtext1">{e.blurb}</p>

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
          <div id="services" className="card scroll-mt-24 p-5" data-scroll-card>
            <p className="section-label mb-2">Services for clients</p>
            <ul className="space-y-3">
              {services.map((s) => (
                <li key={s.title} className="border-b border-ct-surface0/60 pb-3 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-ct-text">{s.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ct-subtext0">{s.detail}</p>
                  <p className="mt-1 font-mono text-[10.5px] text-ct-green">→ {s.deliverable}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-5" data-scroll-card>
            <p className="section-label mb-2">How I work</p>
            <ol className="space-y-3">
              {process.map((p, i) => (
                <li key={p.step} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-ct-surface1 bg-ct-mantle font-mono text-[11px] text-ct-mauve">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ct-text">{p.step}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ct-subtext0">{p.detail}</p>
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
