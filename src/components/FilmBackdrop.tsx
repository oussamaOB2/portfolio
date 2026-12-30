"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Bloodshot-rendered cinematic film as the intro backdrop.
 * 5s loop, 720p H.264 (~420 KB) + WebP poster. Lazy: only mounts inside the
 * opening curtain, muted + playsInline + loop, and pauses on reduced motion,
 * where it shows the poster still instead of moving video.
 */
export function FilmBackdrop() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.pause();
      return;
    }
    const start = () => {
      v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    };
    if (v.readyState >= 2) start();
    else v.addEventListener("loadeddata", start, { once: true });
    return () => v.removeEventListener("loadeddata", start);
  }, []);

  return (
    <div className="intro-film pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <video
        ref={videoRef}
        className={`intro-film-video h-full w-full object-cover ${playing ? "is-playing" : ""}`}
        src="/film/intro-atmo-720.mp4"
        poster="/film/intro-atmo-poster.webp"
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
      />
      <div className="intro-film-vignette absolute inset-0" />
    </div>
  );
}
