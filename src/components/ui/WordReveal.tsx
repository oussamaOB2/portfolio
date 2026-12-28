"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/**
 * Scroll-scrubbed word reveal (scroll-scrubbed-word-reveal skill).
 * Splits plain text into word spans once, then each word settles upward from
 * a small offset as the parent section's --cin-p advances through the
 * viewport. Transform-only, full contrast at all times, natural DOM reading
 * order, paused when off-screen and paused entirely under reduced motion.
 */
export function WordReveal({
  text,
  className,
  as: Tag = "p",
}: {
  text: string;
  className?: string;
  as?: "p" | "span";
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
    const section = el.closest<HTMLElement>("[data-cinema]");
    if (!section) {
      el.style.setProperty("--wr-reveal", "1");
      return;
    }
    let raf = 0;
    let visible = false;
    const update = () => {
      raf = 0;
      const p = Number.parseFloat(section.style.getPropertyValue("--cin-p") || "0");
      const reveal = Math.min(1, Math.max(0, ((Number.isFinite(p) ? p : 0) - 0.08) * 1.55));
      if (Math.abs(reveal - Number(el.dataset.wr || "0")) > 0.004) {
        el.style.setProperty("--wr-reveal", reveal.toFixed(3));
        el.dataset.wr = reveal.toFixed(3);
      }
      if (visible) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible && !raf) raf = requestAnimationFrame(update);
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

