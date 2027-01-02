"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Mail, MapPin, Phone } from "lucide-react";
import { GithubIcon, LinkedinIcon, WhatsappIcon } from "@/components/BrandIcons";
import { faqs, services, site } from "@/data/portfolio";
import { useQuest } from "@/components/QuestProvider";
import { Tilt } from "@/components/Tilt";
import { WordReveal } from "@/components/ui/WordReveal";

export function Contact() {
  const [copied, setCopied] = useState(false);
  const { award, markContacted, state } = useQuest();

  const subject = encodeURIComponent("Project enquiry — Oussama");
  const body = encodeURIComponent(
    "Hi Oussama,\n\nI found your portfolio and would like to talk about:\n\n- Project / role:\n- Timeline:\n- Budget or range:\n\nThanks!",
  );

  const emailHref = `mailto:${site.email}?subject=${subject}&body=${body}`;

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const ping = (kind: "contact") => {
    award(kind, 25, "Reached out");
    markContacted();
  };

  return (
    <section id="contact" data-cinema data-chapter="06" data-scene="6" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="cin-beam-top card relative overflow-clip p-6 sm:p-10" data-journey>
        <div className="aurora pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="cin-orbit" aria-hidden>
          <span className="cin-orbit-ring" />
          <span className="cin-orbit-ring-2" />
        </div>
        <div className="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center" data-split>
          <div className="min-w-0">
            <p className="section-label mb-2" data-cin-reveal>Contact</p>
            <WordReveal as="h2" className="type-h2" text="Have a product to build or a role to fill?" />
            <WordReveal
              className="mt-3 max-w-lg text-ct-subtext1"
              text="Available for freelance projects and internship/junior roles in Tunis or remote. Tell me the goal, the constraint and the deadline — you get a reply within 24 hours."
            />

            <div className="mt-6 flex flex-wrap gap-3" data-cin-reveal="fade" style={{ ["--cin-delay" as string]: "180ms" }}>
              <a
                href={site.whatsapp}
                target="_blank"
                rel="noreferrer"
                onClick={() => ping("contact")}
                className="btn btn-whatsapp"
              >
                <WhatsappIcon width={16} height={16} aria-hidden /> WhatsApp Oussama
              </a>
              <a href={emailHref} onClick={() => ping("contact")} className="btn btn-primary">
                <Mail size={16} aria-hidden /> Email Oussama
              </a>
              <a
                href={site.linkedin}
                target="_blank"
                rel="noreferrer"
                onClick={() => ping("contact")}
                className="btn btn-ghost"
              >
                <LinkedinIcon width={16} height={16} aria-hidden /> Connect on LinkedIn
              </a>
              <a
                href="/cv.pdf"
                download
                onClick={() => award("cv", 15, "Downloaded the CV")}
                className="btn btn-ghost"
              >
                <Download size={16} aria-hidden /> Download CV
              </a>
            </div>

            <div className="mt-7 grid gap-2 text-sm text-ct-subtext1 sm:grid-cols-2" data-cin-reveal="fade" style={{ ["--cin-delay" as string]: "240ms" }}>
              <button
                type="button"
                onClick={copyEmail}
                className="flex items-center gap-2 rounded-lg border border-ct-surface0/70 bg-ct-mantle/40 px-3 py-2.5 text-left transition-colors hover:border-ct-mauve"
              >
                {copied ? <Check size={15} className="text-ct-green" aria-hidden /> : <Copy size={15} className="text-ct-mauve" aria-hidden />}
                <span className="truncate font-mono text-xs">{copied ? "Email copied!" : site.email}</span>
              </button>
              <a
                href={`tel:${site.phone.replace(/\s/g, "")}`}
                className="flex items-center gap-2 rounded-lg border border-ct-surface0/70 bg-ct-mantle/40 px-3 py-2.5 font-mono text-xs transition-colors hover:border-ct-mauve"
              >
                <Phone size={15} className="text-ct-green" aria-hidden /> {site.phone}
              </a>
              <a
                href={site.whatsapp}
                target="_blank"
                rel="noreferrer"
                onClick={() => ping("contact")}
                className="flex items-center gap-2 rounded-lg border border-ct-surface0/70 bg-ct-mantle/40 px-3 py-2.5 font-mono text-xs transition-colors hover:border-ct-green"
              >
                <WhatsappIcon width={15} height={15} className="text-ct-green" aria-hidden /> WhatsApp
              </a>
              <span className="flex items-center gap-2 rounded-lg border border-ct-surface0/70 bg-ct-mantle/40 px-3 py-2.5 font-mono text-xs">
                <MapPin size={15} className="text-ct-peach" aria-hidden /> {site.location}
              </span>
              <a
                href={site.github}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-lg border border-ct-surface0/70 bg-ct-mantle/40 px-3 py-2.5 font-mono text-xs transition-colors hover:border-ct-mauve"
              >
                <GithubIcon width={15} height={15} className="text-ct-blue" aria-hidden /> github.com/oussamaOB2
              </a>
            </div>
          </div>

          <Tilt className="min-w-0 [perspective:1200px]">
          <div className="cin-sheen terminal reveal min-w-0 p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-ct-red" aria-hidden />
              <span className="h-2.5 w-2.5 rounded-full bg-ct-yellow" aria-hidden />
              <span className="h-2.5 w-2.5 rounded-full bg-ct-green" aria-hidden />
              <span className="ml-2 font-mono text-xs text-ct-subtext0">contact.json</span>
            </div>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-ct-subtext1" data-cin-reveal style={{ ["--cin-delay" as string]: "120ms" }}>{`{
  "name": "${site.name}",
  "role": "${site.role}",
  "location": "${site.location}",
  "email": "${site.email}",
  "phone": "${site.phone}",
  "status": "${site.available}",
  "response_time": "< 24h",
  "languages": ${JSON.stringify(site.languages)},
  "services": ${JSON.stringify(services.map((s) => s.title))}
}`}</pre>
            <div className="mt-4 flex items-center justify-between rounded-lg border border-ct-green/25 bg-ct-green/10 px-3 py-2 font-mono text-xs text-ct-green">
              <span>{state.contacted ? "Contact tracked — +25 XP earned" : "Reaching out unlocks the Connected badge"}</span>
              <ArrowUpRight size={12} aria-hidden />
            </div>
          </div>
          </Tilt>
        </div>
      </div>

      <Faq />
    </section>
  );
}

function Faq() {
  return (
      <div id="faq" className="mt-16">
        <div className="mb-6 max-w-2xl">
          <p className="section-label mb-2" data-cin-reveal>FAQ</p>
          <h2 className="type-h2-sm" data-cin-reveal style={{ ["--cin-delay" as string]: "60ms" }}>
            Questions recruiters and clients ask
          </h2>
        </div>
      <div className="grid gap-3 md:grid-cols-2">
        {faqs.map((f) => (
          <details
            key={f.q}
            data-journey
            className="reveal group rounded-xl border border-ct-surface0/70 bg-ct-mantle/40 px-4 py-3.5 open:border-ct-mauve/40"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold leading-snug text-ct-text marker:hidden">
              {f.q}
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-ct-surface1 font-mono text-xs text-ct-subtext0 transition-colors group-open:border-ct-mauve group-open:text-ct-mauve" aria-hidden>
                <span className="group-open:hidden">+</span>
                <span className="hidden group-open:inline">−</span>
              </span>
            </summary>
            <p className="type-body mt-2.5 text-sm">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
