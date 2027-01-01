"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, Layers, Target, X } from "lucide-react";
import { GithubIcon } from "@/components/BrandIcons";
import { projects, type Project } from "@/data/portfolio";
import { useQuest } from "@/components/QuestProvider";
import { WordReveal } from "@/components/ui/WordReveal";

const categoryColor: Record<Project["category"], string> = {
  "AI & Data": "text-ct-peach border-ct-peach/30 bg-ct-peach/10",
  "Full-Stack": "text-ct-blue border-ct-blue/30 bg-ct-blue/10",
  Mobile: "text-ct-mauve border-ct-mauve/30 bg-ct-mauve/10",
  Microservices: "text-ct-green border-ct-green/30 bg-ct-green/10",
  "Web & SEO": "text-ct-teal border-ct-teal/30 bg-ct-teal/10",
};

export function Work() {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [filter, setFilter] = useState<"All" | Project["category"]>("All");
  const { award } = useQuest();

  useEffect(() => {
    const onOpen = (e: Event) => {
      const slug = (e as CustomEvent<string>).detail;
      if (projects.some((p) => p.slug === slug)) {
        setFilter("All");
        setOpenSlug(slug);
        award(`project:${slug}`, 10, "Opened a case study");
      }
    };
    window.addEventListener("open-project", onOpen);
    return () => window.removeEventListener("open-project", onOpen);
  }, [award]);

  const active = projects.find((p) => p.slug === openSlug) ?? null;
  const shown = filter === "All" ? projects : projects.filter((p) => p.category === filter);
  const categories: ("All" | Project["category"])[] = ["All", "AI & Data", "Full-Stack", "Mobile", "Microservices", "Web & SEO"];

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenSlug(null);
    };
    window.addEventListener("keydown", onKey);
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      // Restore whatever was there before, so nested/rapid open-close never leaves scroll locked.
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [active]);

  return (
    <section id="work" data-cinema data-chapter="01" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="cin-rise mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="section-label mb-2" data-cin-reveal>Selected work</p>
          <WordReveal as="h2" className="type-h2" text="Products, platforms & case studies" />
          <WordReveal
            className="type-lead mt-3"
            text="Real systems delivered for startups, clients and coursework — with the problem, the architecture and the numbers behind each one."
          />
          <span className="cin-rule" aria-hidden />
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter projects by category" data-cin-reveal="fade" style={{ ["--cin-delay" as string]: "180ms" }}>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={filter === c}
              onClick={() => setFilter(c)}
              className={`rounded-full border px-3 py-1.5 font-mono text-xs transition-colors ${
                filter === c
                  ? "border-ct-mauve bg-ct-mauve/15 text-ct-mauve"
                  : "border-ct-surface1 text-ct-subtext0 hover:border-ct-surface2 hover:text-ct-text"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-2 min-[1700px]:grid-cols-3" data-cards="3"
        onPointerMove={(e) => {
          const card = (e.target as Element | null)?.closest<HTMLElement>("[data-magic-card]");
          if (!card) return;
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mg-x", `${((e.clientX - r.left) / r.width) * 100}%`);
          card.style.setProperty("--mg-y", `${((e.clientY - r.top) / r.height) * 100}%`);
        }}
      >
        {shown.map((p, idx) => {
          const featured = p.featured && filter === "All";
          return (
            <article
              key={p.slug}
              data-magic-card
              data-depth
              data-journey
              className={`reveal card card-hover magic-card group flex flex-col overflow-hidden ${
                featured && idx === 0 ? "md:col-span-2 lg:col-span-2" : ""
              }`}
            >
              {p.images.length > 0 && (
                <Link
                  href={`/work/${p.slug}`}
                  prefetch={false}
                  className="relative block aspect-[16/9] w-full overflow-hidden border-b border-ct-surface0/70 bg-ct-crust text-left"
                  aria-label={`Open ${p.title} case study — ${p.category}`}
                >
                  {p.slug === "castiro7ek" ? (
                    <div className="flex h-full items-center justify-center gap-3 bg-gradient-to-br from-ct-crust via-ct-mantle to-ct-surface0/40 px-4">
                      {p.images.slice(0, 3).map((img) => (
                        <Image
                          key={img.src}
                          src={img.src}
                          alt={img.alt}
                          width={img.width}
                          height={img.height}
                          className="h-[86%] w-auto rounded-lg border border-ct-surface1/70 object-cover shadow-lg transition-transform duration-300 group-hover:-translate-y-1"
                        />
                      ))}
                    </div>
                  ) : (
                    <Image
                      src={p.images[0].src}
                      alt={p.images[0].alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}
                  <span className={`absolute left-3 top-3 rounded-full border px-2.5 py-0.5 font-mono text-xs ${categoryColor[p.category]}`}>
                    {p.category}
                  </span>
                </Link>
              )}

              <div className="flex flex-1 flex-col p-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold leading-snug tracking-tight text-ct-text">
                    <Link href={`/work/${p.slug}`} prefetch={false} className="hover:text-ct-mauve">
                      {p.title}
                    </Link>
                  </h3>
                  <span className="font-mono text-xs text-ct-subtext0">{p.year}</span>
                </div>
                <p className="text-sm font-medium text-ct-mauve">{p.tagline}</p>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ct-subtext1">{p.summary}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {p.stack.slice(0, 5).map((s) => (
                    <span key={s} className="chip">
                      {s}
                    </span>
                  ))}
                  {p.stack.length > 5 && <span className="chip">+{p.stack.length - 5}</span>}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-ct-surface0/60 pt-4">
                  <Link
                    href={`/work/${p.slug}`}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-ct-blue transition-colors hover:text-ct-sapphire"
                  >
                    Case study <ArrowUpRight size={15} aria-hidden />
                  </Link>
                  <div className="flex items-center gap-2">
                    {p.links.map((l) => (
                      <a
                        key={l.href}
                        href={l.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs text-ct-subtext0 transition-colors hover:text-ct-mauve"
                      >
                        {l.label === "GitHub" ? <GithubIcon width={13} height={13} aria-hidden /> : <ExternalLink size={13} aria-hidden />}
                        {l.label}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {active && (
          <div
            className="modal-in fixed inset-0 z-[80] flex items-end justify-center bg-ct-crust/80 p-0 sm:items-center sm:p-6"
            onClick={() => setOpenSlug(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`${active.title} case study`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="modal-card-in max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-ct-surface1 bg-ct-base shadow-2xl sm:rounded-2xl"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-ct-surface0/70 bg-ct-base/95 px-5 py-4">
                <div>
                  <p className="font-mono text-xs text-ct-subtext0">{active.role}</p>
                  <h3 className="font-display text-2xl font-bold leading-tight tracking-tight">{active.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenSlug(null)}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-ct-surface1 text-ct-subtext1 hover:border-ct-red hover:text-ct-red"
                  aria-label="Close case study"
                >
                  <X size={17} aria-hidden />
                </button>
              </div>

              <div className="space-y-6 p-5 sm:p-6">
                {active.images.length > 0 && (
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {active.images.map((img) => (
                      <Image
                        key={img.src}
                        src={img.src}
                        alt={img.alt}
                        width={img.width}
                        height={img.height}
                        className="h-48 w-auto shrink-0 rounded-xl border border-ct-surface0 bg-ct-mantle object-contain sm:h-64"
                      />
                    ))}
                  </div>
                )}

                <p className="text-base leading-relaxed text-ct-subtext1">{active.summary}</p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-ct-surface0/70 bg-ct-mantle/50 p-4">
                    <p className="mb-1.5 flex items-center gap-1.5 font-mono text-xs text-ct-red">
                      <Target size={13} aria-hidden /> Problem
                    </p>
                    <p className="text-sm leading-relaxed text-ct-subtext1">{active.problem}</p>
                  </div>
                  <div className="rounded-xl border border-ct-surface0/70 bg-ct-mantle/50 p-4">
                    <p className="mb-1.5 flex items-center gap-1.5 font-mono text-xs text-ct-green">
                      <Layers size={13} aria-hidden /> Solution
                    </p>
                    <p className="text-sm leading-relaxed text-ct-subtext1">{active.solution}</p>
                  </div>
                </div>

                <div>
                  <p className="section-label mb-2">What I built</p>
                  <ul className="space-y-2">
                    {active.highlights.map((h) => (
                      <li key={h} className="flex gap-2.5 text-sm leading-relaxed text-ct-subtext1">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ct-mauve" aria-hidden />
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>

                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {active.metrics.map((m) => (
                    <div key={m.label} className="rounded-xl border border-ct-surface0/70 bg-ct-mantle/40 p-3">
                      <dd className="font-display text-2xl font-bold text-ct-blue">{m.value}</dd>
                      <dt className="mt-0.5 text-xs leading-snug text-ct-subtext0">{m.label}</dt>
                    </div>
                  ))}
                </dl>

                <div>
                  <p className="section-label mb-2">Stack</p>
                  <div className="flex flex-wrap gap-1.5">
                    {active.stack.map((s) => (
                      <span key={s} className="chip">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {active.links.length > 0 && (
                  <div className="flex flex-wrap gap-2 border-t border-ct-surface0/60 pt-5">
                    {active.links.map((l) => (
                      <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="btn btn-ghost">
                        {l.label === "GitHub" ? <GithubIcon width={15} height={15} aria-hidden /> : <ExternalLink size={15} aria-hidden />}
                        {l.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
    </section>
  );
}
