"use client";

import { useState } from "react";
import { Copy, Check, Download, Info, Share2 } from "lucide-react";
import { projects, site, skillGroups } from "@/data/portfolio";
import { useQuest } from "@/components/QuestProvider";

const SUMMARY = `${site.name} — ${site.role}
${site.location} · ${site.available}

Projects: ${projects.filter((p) => p.featured).map((p) => p.title).join(", ")}
Core stack: TypeScript, React, Next.js, Flutter, Spring Boot, .NET, FastAPI, PostgreSQL, Docker
Highlights:
- CastiRo7ek (live): Flutter FR/AR app + .NET 10 + PostgreSQL + Next.js portals
- SmartDocs AI (Legalyz): 6-layer document intelligence, RAG with citations, offline-first
- AutoHub: Spring Cloud microservices incl. Garage microservice, 30 requests / 53 assertions

Contact: ${site.email} · ${site.phone}
LinkedIn: ${site.linkedin}
GitHub: ${site.github}
CV: ${site.url}/cv.pdf`;

function drawBrief(canvas: HTMLCanvasElement) {
  const W = 1200;
  const H = 630;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#181825";
  ctx.fillRect(0, 0, W, H);

  // subtle grid
  ctx.strokeStyle = "rgba(137,180,250,0.06)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // glow
  const g = ctx.createRadialGradient(950, 80, 0, 950, 80, 420);
  g.addColorStop(0, "rgba(203,166,247,0.22)");
  g.addColorStop(1, "rgba(203,166,247,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const g2 = ctx.createRadialGradient(120, 600, 0, 120, 600, 380);
  g2.addColorStop(0, "rgba(137,180,250,0.16)");
  g2.addColorStop(1, "rgba(137,180,250,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // top bar
  ctx.fillStyle = "#cba6f7";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(56 + i * 26, 48, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#9399b2";
  ctx.font = '500 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("~/oussamabelgacem — hiring brief", 150, 54);

  // label
  ctx.fillStyle = "#94e2d5";
  ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("HIRING BRIEF · PREPARED FOR YOU", 60, 128);

  // name
  ctx.fillStyle = "#cdd6f4";
  ctx.font = '700 62px "Bricolage Grotesque", "Manrope", ui-sans-serif, sans-serif';
  ctx.fillText("Oussama Ben Belgacem", 60, 202);

  // role
  ctx.fillStyle = "#89b4fa";
  ctx.font = '600 28px "Manrope", ui-sans-serif, sans-serif';
  ctx.fillText("Software Engineer · Full-Stack, DevOps & Applied AI", 60, 246);

  // divider
  ctx.fillStyle = "rgba(69,71,90,0.9)";
  ctx.fillRect(60, 274, 1080, 1.5);

  // left column - highlights
  ctx.fillStyle = "#cba6f7";
  ctx.font = '700 20px "Manrope", ui-sans-serif, sans-serif';
  ctx.fillText("WHAT I SHIPPED", 60, 318);
  const bullets = [
    "CastiRo7ek — live casting platform: Flutter FR/AR app,",
    "  .NET 10 + PostgreSQL API, Next.js recruiter portals",
    "SmartDocs AI — 6-layer document intelligence, RAG",
    "  with citations, offline-first at Legalyz",
    "AutoHub — Spring Cloud microservices, Garage service,",
    "  30 requests / 53 assertions Postman suite",
  ];
  ctx.fillStyle = "#bac2de";
  ctx.font = '400 21px "Manrope", ui-sans-serif, sans-serif';
  bullets.forEach((b, i) => ctx.fillText(b, 60, 354 + i * 32));

  // right column - stack
  ctx.fillStyle = "#a6e3a1";
  ctx.font = '700 20px "Manrope", ui-sans-serif, sans-serif';
  ctx.fillText("STACK", 700, 318);
  ctx.fillStyle = "#bac2de";
  ctx.font = '400 20px "Manrope", ui-sans-serif, sans-serif';
  const stack = skillGroups.flatMap((s) => s.items.slice(0, 3).map((i) => i.name)).slice(0, 9);
  stack.forEach((s, i) => ctx.fillText(`· ${s}`, 700, 354 + i * 28));

  // bottom bar
  ctx.fillStyle = "rgba(30,30,46,0.9)";
  ctx.fillRect(0, 548, W, 82);
  ctx.fillStyle = "rgba(69,71,90,0.9)";
  ctx.fillRect(0, 548, W, 1.5);
  ctx.fillStyle = "#f9e2af";
  ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(site.email, 60, 596);
  ctx.fillStyle = "#94e2d5";
  ctx.font = '500 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = "right";
  ctx.fillText(`${site.location} · open to freelance & internships`, W - 60, 596);
  ctx.textAlign = "left";
}

export function HiringBrief() {
  const [copied, setCopied] = useState(false);
  const { state, level } = useQuest();

  const download = () => {
    const canvas = document.createElement("canvas");
    drawBrief(canvas);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Oussama-Ben-Belgacem-Hiring-Brief.png";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Revoking synchronously can cancel the download before Chrome starts
      // reading the blob (flaky under load); release the URL after it settles.
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }, "image/png");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SUMMARY);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const share = async () => {
    const data = {
      title: `${site.name} — Hiring Brief`,
      text: SUMMARY,
      url: site.url,
    };
    try {
      if (navigator.share) await navigator.share(data);
      else await copy();
    } catch {
      // user cancelled share
    }
  };

  return (
    <section id="brief" data-cinema data-chapter="07" className="mx-auto max-w-6xl px-4 pb-4 pt-6 sm:px-6">
      <div className="cin-beam-top card relative overflow-clip p-5 sm:p-7" data-journey>
        <div className="cin-orbit" aria-hidden>
          <span className="cin-orbit-ring" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center" data-split>
          <div>
            <p className="section-label mb-2">Take it with you</p>
            <h2 className="type-h2-sm">
              A one-page hiring brief in your inbox or notes
            </h2>
            <p className="type-body mt-2 max-w-xl text-sm">
              Save a ready-to-forward summary card or copy the plain-text brief. It includes the shipped projects, the stack and the fastest way to reach Oussama — so the context survives after you close this tab.
            </p>
            <p className="mt-3 font-mono text-xs text-ct-subtext0">
              {state.xp > 0
                ? `Your visit: ${level.current.name} · ${state.xp} XP · ${Math.min(state.seen.filter((s) => s.startsWith("project:")).length, projects.length)} case studies opened`
                : "Tip: run the Recruiter Quest above first — the brief gets better with context."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 lg:flex-col">
            <button type="button" onClick={download} className="btn btn-primary">
              <Download size={15} aria-hidden /> Save brief card (PNG)
            </button>
            <button type="button" onClick={copy} className="btn btn-ghost">
              {copied ? <Check size={15} className="text-ct-green" aria-hidden /> : <Copy size={15} aria-hidden />}
              {copied ? "Copied to clipboard" : "Copy text brief"}
            </button>
            <button type="button" onClick={share} className="btn btn-ghost">
              <Share2 size={15} aria-hidden /> Share portfolio
            </button>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-2 rounded-lg border border-ct-blue/25 bg-ct-blue/5 px-3 py-2 font-mono text-xs text-ct-subtext1">
          <Info size={13} className="shrink-0 text-ct-blue" aria-hidden />
          The brief is generated locally in your browser as a 1200×630 PNG — no upload, no tracking, no signup.
        </div>
      </div>
    </section>
  );
}
