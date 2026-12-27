"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Magic UI-style Number Ticker: counts up once when scrolled into view.
 * Server-renders the final value (readable without JS), and skips the animation
 * for prefers-reduced-motion. Accepts a plain positive integer string.
 */
export function NumberTicker({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const target = /^\d+$/.test(value) ? Number(value) : null;
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || target === null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let startedAt = 0;
    const duration = 900;
    const animate = (now: number) => {
      if (!startedAt) startedAt = now;
      const t = Math.min(1, (now - startedAt) / duration);
      setShown(String(Math.round(target * (1 - Math.pow(1 - t, 3)))));
      if (t < 1) raf = requestAnimationFrame(animate);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.disconnect();
          raf = requestAnimationFrame(animate);
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target]);

  return (
    <span ref={ref} className={className}>
      {shown}
    </span>
  );
}
