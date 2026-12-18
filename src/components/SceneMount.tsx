"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const ScrollScene3D = dynamic(() => import("@/components/ScrollScene3D"), { ssr: false });

/** Returns true when the browser exposes a hardware-accelerated WebGL context (not SwiftShader/llvmpipe). */
function hasHardwareWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return true;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? "").toLowerCase();
    return !/swiftshader|llvmpipe|software|basic render/.test(renderer);
  } catch {
    return false;
  }
}

export function SceneMount() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!hasHardwareWebGL()) return;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(() => setReady(true), { timeout: 900 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setReady(true), 250);
    return () => window.clearTimeout(id);
  }, []);

  if (!ready) return null;
  return <ScrollScene3D />;
}
