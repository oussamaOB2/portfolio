"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const RelativityBackground = dynamic(() => import("@/components/RelativityBackground"), { ssr: false });

/**
 * Mounts the single background WebGL scene (spacetime grid + black hole + cube)
 * on every viewport. RelativityBackground handles adaptive quality, software-GL
 * single-frame mode and its own static fallback; reduced-motion skips WebGL too.
 */
export function SceneMount() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => setReady(true), { timeout: 700 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setReady(true), 200);
    return () => window.clearTimeout(id);
  }, []);

  if (!ready) return null;
  return <RelativityBackground />;
}
