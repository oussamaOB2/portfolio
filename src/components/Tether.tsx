"use client";

import { useEffect, useRef } from "react";
import { startPanelMotion } from "./motion";

/**
 * Draws a live link from the block being read to the object in the scene.
 * Needs: `data-journey` or `data-tether` on blocks, and `data-eh-focus="x,y"` from EventHorizon.
 */
export default function Tether() {
  const path = useRef<SVGPathElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const end = useRef<SVGCircleElement>(null);

  useEffect(() => startPanelMotion(), []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let active: Element | null = null;
    let raf = 0;

    const pick = () => {
      let best: Element | null = null;
      let bestDistance = window.innerHeight * 0.45;
      document.querySelectorAll("main [data-journey], main [data-tether]").forEach((el) => {
        // Skips pinned story captions that are faded out
        if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return;
        const r = el.getBoundingClientRect();
        const distance = Math.abs(r.top + r.height / 2 - window.innerHeight / 2);
        // Tall blocks count as central while they cross the middle of the screen
        const score = r.top < window.innerHeight / 2 && r.bottom > window.innerHeight / 2 ? distance * 0.25 : distance;
        if (score < bestDistance) { best = el; bestDistance = score; }
      });
      return best as Element | null;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const next = pick();
      if (next !== active) {
        active?.removeAttribute("data-live");
        next?.setAttribute("data-live", "");
        active = next;
        if (next) window.dispatchEvent(new CustomEvent("eh:pulse"));
      }
      const line = path.current, runner = dot.current, ring = end.current;
      if (!line || !runner || !ring) return;
      const focus = document.querySelector<HTMLElement>("[data-eh-focus]")?.dataset.ehFocus?.split(",").map(Number);
      const show = !!active && !!focus && window.innerWidth >= 1024;
      line.style.opacity = runner.style.opacity = ring.style.opacity = show ? "1" : "0";
      if (!show || !active || !focus) return;
      const r = active.getBoundingClientRect();
      const x1 = r.right, y1 = Math.min(window.innerHeight - 40, Math.max(100, r.top + Math.min(r.height / 2, 60)));
      const [x2, y2] = focus;
      const bend = (x2 - x1) * 0.55;
      line.setAttribute("d", `M${x1},${y1} C${x1 + bend},${y1} ${x2 - bend},${y2} ${x2},${y2}`);
      const at = line.getTotalLength() * (reduce ? 0.5 : (now / 1600) % 1);
      const point = line.getPointAtLength(at);
      runner.setAttribute("cx", `${point.x}`);
      runner.setAttribute("cy", `${point.y}`);
      ring.setAttribute("cx", `${x2}`);
      ring.setAttribute("cy", `${y2}`);
    };
    raf = requestAnimationFrame(frame);

    return () => { cancelAnimationFrame(raf); active?.removeAttribute("data-live"); };
  }, []);

  return (
    <svg className="tether" aria-hidden>
      <path ref={path} />
      <circle ref={dot} r="3.5" />
      <circle ref={end} className="tether-end" r="7" />
    </svg>
  );
}
