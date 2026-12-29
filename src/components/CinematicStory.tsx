"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, AudioLines } from "lucide-react";
import { storyState } from "@/lib/story";
import { ShinyText } from "@/components/ui/magic";

type Scene = {
  n: string;
  tag: string;
  title: string;
  line: string;
  cta?: boolean;
};

const SCENES: Scene[] = [
  {
    n: "01",
    tag: "Full-stack",
    title: "From database to pixel.",
    line: "React, Next.js and Flutter fronts over Spring Boot, .NET and FastAPI backends — shipped to production.",
  },
  {
    n: "02",
    tag: "Microservices",
    title: "Services that hold under load.",
    line: "AutoHub: Spring Cloud with Eureka and Gateway, a dedicated Garage microservice, 30 Postman requests with 53 assertions.",
  },
  {
    n: "03",
    tag: "Applied AI",
    title: "AI that cites its sources.",
    line: "SmartDocs AI at Legalyz: six layers from OCR to retrieval-augmented answers with citations and an offline extractive fallback.",
  },
  {
    n: "04",
    tag: "Agent ops",
    title: "Agents configured to run in production.",
    line: "MCP tools, reusable skills, AGENTS.md rules, guardrails, evals and observability — with approval gates before external actions.",
  },
  {
    n: "05",
    tag: "Next",
    title: "Let's build the next one.",
    line: "Open to freelance projects and engineering roles in Tunis or remote.",
    cta: true,
  },
];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Cinematic scroll story: a sticky stage inside a tall track. Scrolling scrubs
 * a sequence of five captions with an exponential follow (no snap), flat where
 * people read and steep between. One rAF loop writes opacity/transform only.
 * Under prefers-reduced-motion the CSS stacks every scene statically.
 */
export function CinematicStory() {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;
    const tracks = Array.from(stage.querySelectorAll<HTMLElement>("[data-story-scene]"));
    const dots = Array.from(stage.querySelectorAll<HTMLElement>("[data-story-dot]"));
    if (tracks.length === 0) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;
    let s = 0;
    let running = false;
    let lastActive = -1;
    const lastOp = tracks.map(() => -1);
    const lastTy = tracks.map(() => Number.NaN);
    const N = tracks.length;

    const showStatic = () => {
      for (const el of tracks) {
        el.style.opacity = "1";
        el.style.transform = "none";
        el.style.pointerEvents = "auto";
        el.style.visibility = "visible";
      }
      dots.forEach((d, i) => {
        d.dataset.active = i === 0 ? "1" : "0";
      });
      if (barRef.current) barRef.current.style.transform = "scaleX(1)";
      if (counterRef.current) counterRef.current.textContent = `01 / ${String(N).padStart(2, "0")}`;
      storyState.active = false;
    };

    const update = (now: number) => {
      raf = requestAnimationFrame(update);
      const dt = Math.min(now - last || 16.7, 50);
      last = now;
      const vh = window.innerHeight;
      const rect = root.getBoundingClientRect();
      const total = Math.max(1, rect.height - vh);
      const target = clamp01(-rect.top / total);
      // Exponential follow: same feel in both scroll directions.
      s += (target - s) * (1 - Math.exp(-dt / 120));
      if (Math.abs(target - s) < 0.0004) s = target;

      stage.style.setProperty("--story-s", s.toFixed(3));

      let active = 0;
      let best = Number.POSITIVE_INFINITY;
      for (let i = 0; i < N; i++) {
        const el = tracks[i];
        const mid = (i + 0.5) / N;
        const d = Math.abs(s - mid);
        if (d < best) {
          best = d;
          active = i;
        }
        const half = (1 / N) * 0.32;
        const fade = (1 / N) * 0.18;
        const v = clamp01(1 - (d - half) / fade);
        const slide = (s < mid ? 1 : -1) * (1 - v) * 22;
        if (Math.abs(v - lastOp[i]) > 0.004) {
          el.style.opacity = v.toFixed(3);
          el.style.visibility = v > 0.002 ? "visible" : "hidden";
          lastOp[i] = v;
        }
        if (Number.isNaN(lastTy[i]) || Math.abs(slide - lastTy[i]) > 0.3) {
          el.style.transform = `translate3d(0, ${slide.toFixed(1)}px, 0)`;
          lastTy[i] = slide;
        }
        const pe = v > 0.85 ? "auto" : "none";
        if (el.style.pointerEvents !== pe) el.style.pointerEvents = pe;
      }

      if (barRef.current) barRef.current.style.transform = `scaleX(${s.toFixed(4)})`;
      if (active !== lastActive) {
        lastActive = active;
        dots.forEach((d, i) => {
          d.dataset.active = i === active ? "1" : "0";
        });
        if (counterRef.current) counterRef.current.textContent = `${String(active + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}`;
      }
      storyState.value = s;
      storyState.active = rect.top < vh && rect.bottom > 0;
    };

    const start = () => {
      if (running || media.matches) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(update);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
      storyState.active = false;
    };

    let io: IntersectionObserver | null = null;
    const sync = () => {
      if (media.matches) {
        io?.disconnect();
        io = null;
        stop();
        showStatic();
        return;
      }
      if (!io) {
        io = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) start();
              else stop();
            }
          },
          { rootMargin: "15% 0px" },
        );
        io.observe(root);
      }
    };

    sync();
    media.addEventListener("change", sync);

    return () => {
      media.removeEventListener("change", sync);
      io?.disconnect();
      stop();
      storyState.active = false;
    };
  }, []);

  return (
    <section id="story" ref={rootRef} aria-label="Cinematic scroll story" className="story-track relative">
      <div ref={stageRef} className="story-stage sticky top-0 flex min-h-[100svh] flex-col justify-center overflow-hidden">
        <div className="story-scrim pointer-events-none absolute inset-0" aria-hidden />
        <div className="story-orbit pointer-events-none" aria-hidden>
          <span className="story-orbit-ring" />
          <span className="story-orbit-ring story-orbit-ring-2" />
          <span className="story-orbit-core" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="story-captions">
            {SCENES.map((sc, i) => (
              <div
                key={sc.n}
                data-story-scene={i}
                className="story-caption"
                style={
                  i === 0
                    ? { opacity: 1, visibility: "visible", transform: "none", pointerEvents: "auto" }
                    : { opacity: 0, visibility: "hidden", transform: "translate3d(0, 22px, 0)", pointerEvents: "none" }
                }
              >
                <p className="flex items-center gap-2.5 font-mono text-xs text-ct-subtext0">
                  <span className="text-ct-mauve">{sc.n}</span>
                  <span className="h-px w-6 bg-ct-surface2" aria-hidden />
                  <span>{sc.tag}</span>
                </p>
                <h2 className="story-title mt-3 max-w-[17ch] text-ct-text">
                  {sc.cta ? (
                    <>
                      Let&apos;s build <ShinyText>the next one</ShinyText>.
                    </>
                  ) : (
                    sc.title
                  )}
                </h2>
                <p className="type-lead mt-4 max-w-[52ch]">{sc.line}</p>
                {sc.cta ? (
                  <>
                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <Link href="/#work" className="btn btn-primary" onClick={() => window.dispatchEvent(new CustomEvent("story-cta"))}>
                        See selected work <ArrowRight size={16} aria-hidden />
                      </Link>
                      <button
                        type="button"
                        onClick={() => window.dispatchEvent(new CustomEvent("open-interview"))}
                        className="btn btn-ghost"
                      >
                        <AudioLines size={15} aria-hidden /> Interview with Oussama
                      </button>
                    </div>
                    <p className="mt-4 font-mono text-xs text-ct-subtext0">
                      <ArrowDown size={12} className="mr-1.5 inline" aria-hidden />
                      keep scrolling for the proof
                    </p>
                  </>
                ) : (
                  <p className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-ct-subtext0">
                    <ArrowDown size={12} aria-hidden /> scroll to continue
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 mx-auto max-w-6xl px-4 sm:bottom-7 sm:px-6" aria-hidden="true">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {SCENES.map((sc, i) => (
                <span
                  key={sc.n}
                  data-story-dot={i}
                  data-active={i === 0 ? "1" : "0"}
                  className="story-dot"
                >
                  {sc.tag}
                </span>
              ))}
            </div>
            <span ref={counterRef} className="font-mono text-xs tabular-nums text-ct-subtext0">
              01 / {String(SCENES.length).padStart(2, "0")}
            </span>
          </div>
          <span className="mt-2.5 block h-px w-full overflow-hidden rounded-full bg-ct-surface0/70">
            <span
              ref={barRef}
              className="block h-full origin-left bg-gradient-to-r from-ct-blue via-ct-mauve to-ct-pink"
              style={{ transform: "scaleX(0)" }}
            />
          </span>
        </div>
      </div>
    </section>
  );
}
