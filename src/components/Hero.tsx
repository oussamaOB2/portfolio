"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Copy, Download, Mail, MapPin, Sparkles } from "lucide-react";
import { site, stats } from "@/data/portfolio";
import { useQuest } from "@/components/QuestProvider";
import { Tilt } from "@/components/Tilt";
import { GithubIcon, LinkedinIcon, WhatsappIcon } from "@/components/BrandIcons";
import { BorderBeam, Marquee } from "@/components/ui/magic";
import { NumberTicker } from "@/components/ui/NumberTicker";

const terminalLines = [
  { prompt: "$", text: "whoami", tone: "text-ct-green" },
  { prompt: ">", text: "software engineer · full-stack · devops · applied ai · agent ops", tone: "text-ct-text" },
  { prompt: "$", text: "cat stack.txt", tone: "text-ct-green" },
  { prompt: ">", text: "typescript react next.js flutter spring .net fastapi pytorch mcp evals", tone: "text-ct-subtext1" },
  { prompt: "$", text: "ls ./shipped", tone: "text-ct-green" },
  { prompt: ">", text: "smartdocs-ai  castiro7ek  autohub  english-connect  aml-ensembles", tone: "text-ct-blue" },
];

export function Hero() {
  const { award } = useQuest();
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };

  return (
    <section id="home" className="relative overflow-hidden pb-16 pt-28 sm:pt-32">
      <div className="aurora pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10" aria-hidden />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div>
          <div
            className="hero-rise mb-6 inline-flex items-center gap-2 rounded-full border border-ct-green/30 bg-ct-green/10 px-3 py-1.5 font-mono text-xs font-medium text-ct-green"
            style={{ animationDelay: "0ms" }}
          >
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-ct-green" aria-hidden />
            {site.available}
          </div>

          <h1
            className="type-display hero-rise text-ct-text"
            style={{ animationDelay: "60ms" }}
          >
            I build software that{" "}
            <span className="relative whitespace-nowrap text-ct-mauve">
              survives real users
              <svg
                className="absolute -bottom-2 left-0 h-2.5 w-full text-ct-mauve/50"
                viewBox="0 0 300 12"
                preserveAspectRatio="none"
                aria-hidden
              >
                <path d="M2 8 C 70 1, 160 12, 298 5" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            <span className="text-ct-blue">.</span>
          </h1>

          <p
            className="type-lead hero-rise mt-6 max-w-xl"
            style={{ animationDelay: "120ms" }}
          >
            {site.subhead}
          </p>

          <div className="hero-rise mt-7 flex flex-wrap items-center gap-3" style={{ animationDelay: "180ms" }}>
            <a
              href={site.whatsapp}
              target="_blank"
              rel="noreferrer"
              onClick={() => award("contact", 25, "Reached out")}
              className="btn btn-whatsapp"
              aria-label="WhatsApp Oussama"
            >
              <WhatsappIcon width={16} height={16} aria-hidden /> WhatsApp Oussama
            </a>
            <button
              type="button"
              onClick={() => {
                award("ai", 15, "Started an interview with Virtual Oussama");
                window.dispatchEvent(new CustomEvent("open-interview"));
              }}
              className="btn btn-primary"
            >
              <Sparkles size={16} aria-hidden /> Start interviewing with Oussama
            </button>
            <a href="#contact" className="btn btn-ghost" onClick={() => award("section:contact", 10, "Explored a section", true)}>
              <Mail size={16} aria-hidden /> Start a project
            </a>
            <a href="/cv.pdf" download onClick={() => award("cv", 15, "Downloaded the CV")} className="btn btn-ghost">
              <Download size={16} aria-hidden /> Download CV (1 page)
            </a>
            <a href={site.github} target="_blank" rel="noreferrer" className="btn btn-ghost" aria-label="GitHub profile">
              <GithubIcon width={16} height={16} aria-hidden /> GitHub
            </a>
            <a href={site.linkedin} target="_blank" rel="noreferrer" className="btn btn-ghost" aria-label="LinkedIn profile">
              <LinkedinIcon width={16} height={16} aria-hidden /> LinkedIn
            </a>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ct-subtext0">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-ct-peach" aria-hidden /> {site.location}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs">
              <span className="text-ct-subtext0">EN · FR · AR</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs">
              <span className="text-ct-yellow">✦</span> {site.role}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ct-green">
              <Sparkles size={12} aria-hidden /> Replies in under 24h · live projects below
            </span>
          </div>

          <dl className="mt-9 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-ct-surface0/70 bg-ct-mantle/50 px-3 py-2.5">
                <dt className="type-meta order-2">{s.label}</dt>
                <dd className="font-display text-2xl font-bold tracking-tight text-ct-text">
                  <NumberTicker value={s.value} />
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 max-w-lg">
            <Marquee
              ariaLabel="Core stack"
              items={["TypeScript", "Next.js", "Flutter", "Spring Boot", ".NET 10", "FastAPI", "PyTorch", "MCP", "Evals", "Playwright", "Docker", "PostgreSQL"]}
            />
          </div>
        </div>

        <div className="hero-rise relative [perspective:1200px]" style={{ animationDelay: "150ms" }}>
          <Tilt className="relative">
            <BorderBeam duration={7}>
            <div className="scan-line terminal relative shadow-2xl shadow-ct-crust/60">
              <div className="terminal-bar flex items-center gap-2 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-ct-red" aria-hidden />
                <span className="h-2.5 w-2.5 rounded-full bg-ct-yellow" aria-hidden />
                <span className="h-2.5 w-2.5 rounded-full bg-ct-green" aria-hidden />
                <span className="ml-2 font-mono text-xs text-ct-subtext0">~/oussamabelgacem</span>
              </div>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("open-terminal"))}
                className="group block w-full cursor-pointer px-4 py-4 text-left font-mono text-sm leading-relaxed transition-colors hover:bg-ct-surface0/25 focus-visible:bg-ct-surface0/25 sm:px-5 sm:text-sm"
                title="Open the interactive terminal"
              >
                <span className="block space-y-1.5">
                  {terminalLines.map((line, i) => (
                    <span
                      key={`${line.prompt}-${i}`}
                      className="terminal-line block break-words"
                      style={{ animationDelay: `${350 + i * 120}ms` }}
                    >
                      <span className="mr-2 text-ct-mauve">{line.prompt}</span>
                      <span className={line.tone}>{line.text}</span>
                    </span>
                  ))}
                  <span className="block">
                    <span className="mr-2 text-ct-mauve">$</span>
                    <span className="caret" aria-hidden />
                  </span>
                </span>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-ct-surface1/80 px-2.5 py-1 text-xs text-ct-subtext0 transition-colors group-hover:border-ct-green group-hover:text-ct-green">
                  click to open the interactive terminal
                </span>
              </button>
              <div className="flex items-center gap-3 border-t border-ct-surface0/70 px-4 py-3 sm:px-5">
                <Image
                  src="/avatar.png"
                  alt="Portrait of Mouhamed Oussama Ben Belgacem"
                  width={44}
                  height={44}
                  className="h-11 w-11 rounded-full border border-ct-surface2 object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold text-ct-text">{site.name}</p>
                  <p className="truncate font-mono text-xs text-ct-subtext0">{site.email}</p>
                </div>
                <button
                  type="button"
                  onClick={copyEmail}
                  className="ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-ct-surface1 text-ct-subtext1 transition-colors hover:border-ct-mauve hover:text-ct-mauve"
                  aria-label={copied ? "Email copied" : "Copy email address"}
                  title={copied ? "Email copied" : "Copy email address"}
                >
                  {copied ? <Check size={15} className="text-ct-green" aria-hidden /> : <Copy size={15} aria-hidden />}
                </button>
              </div>
            </div>
            </BorderBeam>
          </Tilt>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-ct-surface0/70 bg-ct-mantle/40 px-4 py-2.5 font-mono text-xs text-ct-subtext0">
            <span>tip: click the terminal or press ⌘K / Ctrl+K</span>
            <span className="text-ct-teal">cursor: open</span>
          </div>
        </div>
      </div>
    </section>
  );
}
