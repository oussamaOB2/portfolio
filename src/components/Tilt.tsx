"use client";

import { useRef } from "react";

/**
 * Lightweight pointer-tracking 3D tilt. Writes CSS custom properties on the element
 * and lets CSS apply the transform, so no animation library runs on the hero path.
 */
export function Tilt({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--tilt-rx", `${(-y * 6).toFixed(2)}deg`);
    el.style.setProperty("--tilt-ry", `${(x * 7).toFixed(2)}deg`);
    el.style.setProperty("--tilt-gx", `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--tilt-gy", `${((y + 0.5) * 100).toFixed(1)}%`);
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-rx", "0deg");
    el.style.setProperty("--tilt-ry", "0deg");
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`tilt-card ${className ?? ""}`}
    >
      {children}
      <div className="tilt-glare" aria-hidden />
    </div>
  );
}
