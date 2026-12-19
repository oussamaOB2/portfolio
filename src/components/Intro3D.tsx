"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Code2 } from "lucide-react";

const IntroScene3D = dynamic(() => import("@/components/IntroScene3D"), { ssr: false });

const STORAGE_KEY = "ob-portfolio-intro-seen";

function hardwareWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return true;
    const name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? "").toLowerCase();
    return !/swiftshader|llvmpipe|software|basic render/.test(name);
  } catch {
    return false;
  }
}

/**
 * Cinematic 3D opening: draggable PBR scene from Three.js on hardware-accelerated
 * desktops and an interactive CSS-3D cube everywhere else. Shown once per session.
 *
 * Server-rendered so its headline is the first paint (LCP). Safety nets:
 * <noscript> hides it when JS is off, and a CSS failsafe animation reveals the
 * portfolio after 12s even if hydration never completes.
 */
export function Intro3D() {
  const [phase, setPhase] = useState<"shown" | "leaving" | "gone">("shown");
  const [webgl, setWebgl] = useState(false);
  const cubeRef = useRef<HTMLDivElement>(null);
  const leavingRef = useRef(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      // storage blocked: show the intro
    }
    if (seen || document.documentElement.dataset.intro === "off") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhase("gone");
      return;
    }
    document.body.style.overflow = "hidden";
    if (window.matchMedia("(min-width: 1024px)").matches && hardwareWebGL()) setWebgl(true);
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // Interactive CSS-3D cube: CSS handles idle spin; pointer events override it (no rAF loop).
  useEffect(() => {
    if (phase !== "shown" || webgl) return;
    const el = cubeRef.current;
    if (!el) return;
    let rx = -18;
    let ry = 0;
    let dragging = false;
    let lx = 0;
    let ly = 0;

    const onMove = (e: PointerEvent) => {
      if (dragging) {
        ry += (e.clientX - lx) * 0.45;
        rx -= (e.clientY - ly) * 0.3;
        rx = Math.max(-75, Math.min(75, rx));
        lx = e.clientX;
        ly = e.clientY;
        el.style.animation = "none";
        el.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      }
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lx = e.clientX;
      ly = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [phase, webgl]);

  const enter = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setPhase("leaving");
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    document.documentElement.dataset.intro = "off";
    window.dispatchEvent(new CustomEvent("intro-entered"));
    window.setTimeout(() => {
      setPhase("gone");
      document.body.style.overflow = "";
    }, 650);
  }, []);

  useEffect(() => {
    if (phase !== "shown") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === "Escape" || e.key === " ") {
        e.preventDefault();
        enter();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, enter]);

  if (phase === "gone") return null;
  const leaving = phase === "leaving";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio 3D intro"
      className={`intro-root fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-ct-crust text-ct-text transition-all duration-[600ms] ${
        leaving ? "pointer-events-none scale-[1.04] opacity-0" : "opacity-100"
      }`}
      style={{ transitionTimingFunction: "cubic-bezier(0.22, 0.9, 0.3, 1)" }}
    >
      <div className="aurora pointer-events-none absolute inset-0 opacity-80" aria-hidden />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden />

      {webgl ? (
        <IntroScene3D />
      ) : (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center [perspective:900px]" aria-hidden>
          <div ref={cubeRef} className="intro-cube relative h-44 w-44 [transform-style:preserve-3d]">
            {["front", "back", "right", "left", "top", "bottom"].map((side) => (
              <span key={side} className={`intro-cube-face intro-cube-${side}`} />
            ))}
            <span className="intro-cube-core" />
          </div>
          <div className="intro-orbit" aria-hidden />
        </div>
      )}

      <div className="pointer-events-none relative z-10 mx-auto max-w-xl px-6 text-center">
        <div className="pointer-events-auto mb-5 inline-flex items-center gap-2 rounded-full border border-ct-mauve/40 bg-ct-mantle/80 px-3 py-1.5 font-mono text-[11px] text-ct-mauve">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-ct-green" aria-hidden />
          oussamabelgacem — interactive opening
        </div>
        <p className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          Software that
          <br />
          <span className="text-ct-mauve">survives real users</span>
        </p>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ct-subtext1 sm:text-base">
          Mouhamed Oussama Ben Belgacem — software engineer in Tunis. Drag the object to spin it, then step into the work.
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            enter();
          }}
          className="btn btn-primary pointer-events-auto mt-7 px-6 py-3 text-base"
          autoFocus
        >
          <Code2 size={17} aria-hidden /> Enter portfolio <ArrowRight size={16} aria-hidden />
        </button>
        <p className="mt-3 font-mono text-[11px] text-ct-subtext0">drag to spin · press Enter or click the button to continue</p>
      </div>
    </div>
  );
}
