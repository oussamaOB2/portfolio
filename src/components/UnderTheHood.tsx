"use client";

import { useEffect, useState } from "react";

type Stats = { fps: number; worst: number; scroll: number; canvas: string; gpu: string };

const ROWS: { key: keyof Stats; label: string; format: (s: Stats) => string }[] = [
  { key: "fps", label: "Frame rate", format: (s) => `${s.fps} fps` },
  { key: "worst", label: "Slowest frame", format: (s) => `${s.worst} ms` },
  { key: "scroll", label: "Scroll", format: (s) => `${s.scroll}%` },
  { key: "canvas", label: "Canvas", format: (s) => s.canvas },
  { key: "gpu", label: "GPU", format: (s) => s.gpu },
];

/**
 * "Under the hood": live readout of the running scene. Every number is measured
 * in the visitor's own browser — nothing is fetched, nothing is guessed.
 * The X-ray button dispatches an `eh:xray` window event that EventHorizon listens
 * for (wireframe cube, grid and particles, debug view for the black hole).
 */
export function UnderTheHood() {
  const [open, setOpen] = useState(false);
  const [xray, setXray] = useState(false);
  const [stats, setStats] = useState<Stats>({ fps: 0, worst: 0, scroll: 0, canvas: "-", gpu: "-" });

  useEffect(() => {
    if (!open) return;
    const canvas = document.querySelector<HTMLCanvasElement>(".eh-scene canvas");
    let gpu = "not reported";
    try {
      const probe = document.createElement("canvas");
      const gl = (probe.getContext("webgl2") ?? probe.getContext("webgl")) as WebGLRenderingContext | null;
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      if (gl && info) gpu = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      /* GPU name is optional */
    }

    let raf = 0;
    let frames = 0;
    let worst = 0;
    let last = performance.now();
    let since = last;
    const tick = (now: number) => {
      frames += 1;
      worst = Math.max(worst, now - last);
      last = now;
      if (now - since >= 500) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setStats({
          fps: Math.round((frames * 1000) / (now - since)),
          worst: Math.round(worst),
          scroll: max > 0 ? Math.round((window.scrollY / max) * 100) : 0,
          canvas: canvas ? `${canvas.width} × ${canvas.height}` : "off",
          gpu,
        });
        frames = 0;
        worst = 0;
        since = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const toggleXray = () => {
    window.dispatchEvent(new CustomEvent("eh:xray", { detail: !xray }));
    setXray((v) => !v);
  };

  return (
    <div
      className="fixed bottom-4 left-4 z-[60]"
      style={{ font: "12px ui-monospace, SFMono-Regular, Menlo, monospace" }}
    >
      {open && (
        <div className="uth-panel" role="region" aria-label="Scene performance">
          {ROWS.map((row) => (
            <div key={row.key} style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 6 }}>
              <span style={{ opacity: 0.72 }}>{row.label}</span>
              <span style={{ textAlign: "right" }}>{row.format(stats)}</span>
            </div>
          ))}
          <p style={{ margin: "10px 0", lineHeight: 1.55 }}>
            Black hole: light paths are integrated per pixel in a fragment shader. Particles move on the GPU with
            curl noise. Measured live in this browser.
          </p>
          <button type="button" className="uth-btn" aria-pressed={xray} onClick={toggleXray}>
            {xray ? "Leave X-ray" : "X-ray the scene"}
          </button>
        </div>
      )}
      <button
        type="button"
        className="uth-btn"
        aria-expanded={open}
        aria-label="Under the hood — live scene performance"
        onClick={() => setOpen((v) => !v)}
      >
        Under the hood
      </button>
    </div>
  );
}
