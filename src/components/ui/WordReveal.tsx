"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/**
 * Scroll-scrubbed word reveal (scroll-scrubbed-word-reveal skill).
 * Splits plain text into word spans once, then each word settles upward from
 * a small offset as the paragraph itself crosses the viewport. Progress is
 * local to the element (not the section), so it behaves the same on tall
 * mobile stacks and short desktop rows. Transform-only, full contrast at all
 * times, natural DOM reading order, paused when off-screen and pinned to the
 * final state under reduced motion.
 */
export function WordReveal({
  text,
  className,
  as: Tag = "p",
}: {
  text: string;
  className?: string;
  as?: "p" | "span" | "h2" | "h3";
}) {
  const ref = useRef<HTMLElement>(null);
  const tokens = text.split(/(\s+)/);
  const total = tokens.filter((t) => t.trim().length > 0).length;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--wr-reveal", "1");
      return;
    }
    let raf = 0;
    let visible = false;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // 0 when the paragraph top sits at 92% of the viewport, 1 once it reaches 42%.
      const raw = (vh * 0.92 - rect.top) / (vh * 0.5);
      const reveal = Math.min(1, Math.max(0, (Number.isFinite(raw) ? raw : 1) * 0.85 + 0.15));
      if (Math.abs(reveal - Number(el.dataset.wr || "0")) > 0.004) {
        el.style.setProperty("--wr-reveal", reveal.toFixed(3));
        el.dataset.wr = reveal.toFixed(3);
      }
      if (visible) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) {
          if (!raf) raf = requestAnimationFrame(update);
        } else {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: "20% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  let wordIndex = 0;
  return (
    <Tag
      ref={ref as never}
      className={`wr-p ${className ?? ""}`}
      data-word-reveal
      style={{ ["--wc" as string]: total } as CSSProperties}
    >
      {tokens.map((t, i) =>
        /^\s+$/.test(t) ? (
          <span key={i}>{t}</span>
        ) : (
          <span
            key={i}
            className="wr-word"
            style={{ ["--wi" as string]: wordIndex++ } as CSSProperties}
          >
            {t}
          </span>
        ),
      )}
    </Tag>
  );
}
