"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "work", label: "Work" },
  { id: "atlas", label: "Atlas AI" },
  { id: "fit", label: "Role fit" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "quest", label: "Quest" },
  { id: "contact", label: "Contact" },
];

export function ScrollUI() {
  const [active, setActive] = useState("home");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      setProgress(Math.min(Math.max(window.scrollY / max, 0), 1));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer.disconnect();
    };
  }, []);

  const activeIndex = Math.max(
    SECTIONS.findIndex((s) => s.id === active),
    0,
  );

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]" aria-hidden>
        <div
          className="h-full origin-left bg-gradient-to-r from-ct-blue via-ct-mauve to-ct-pink transition-transform duration-150"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <nav
        aria-label="Scroll journey"
        className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-2 xl:flex"
      >
        {SECTIONS.map((s, i) => {
          const isActive = i === activeIndex;
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              aria-label={`Go to ${s.label}`}
              aria-current={isActive ? "true" : undefined}
              className="group flex items-center gap-2"
            >
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] transition-all ${
                  isActive
                    ? "border-ct-mauve/40 bg-ct-mantle/90 text-ct-mauve opacity-100"
                    : "border-transparent text-ct-subtext0 opacity-0 group-hover:border-ct-surface1 group-hover:bg-ct-mantle/90 group-hover:opacity-100"
                }`}
              >
                {s.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? "h-6 w-1.5 bg-ct-mauve shadow-[0_0_12px_var(--ct-mauve)]"
                    : "h-1.5 w-1.5 bg-ct-surface2 group-hover:bg-ct-blue"
                }`}
              />
            </a>
          );
        })}
      </nav>
    </>
  );
}
