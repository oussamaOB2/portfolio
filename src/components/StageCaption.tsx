"use client";

import { useEffect, useState } from "react";
import { startPanelMotion } from "./motion";

// `from` is the scene's progress (0 to 1), matching the KEYS table in eventHorizonTimeline.ts
const CHAPTERS = [
  { from: 0, title: "The signal", line: "A cube wakes near a black hole." },
  { from: 0.2, title: "The approach", line: "Gravity bends the grid and the light." },
  { from: 0.38, title: "The plunge", line: "The cube stretches and is pulled in." },
  { from: 0.56, title: "The other side", line: "It returns as a swarm of particles." },
  { from: 0.7, title: "The mind", line: "The swarm organises itself." },
  { from: 0.86, title: "Big Bang", line: "The mind expands into a galaxy." },
  { from: 0.97, title: "Rebirth", line: "The cube is whole again. Start something." },
];

export function StageCaption() {
  const [progress, setProgress] = useState(0);

  useEffect(() => startPanelMotion(), []);

  useEffect(() => {
    // EventHorizon publishes its progress as data-eh-p; fall back to page scroll.
    const read = () => {
      const published = document.querySelector<HTMLElement>(".eh-scene [data-eh-p]")?.dataset.ehP;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const value = published !== undefined ? Number(published) : max > 0 ? window.scrollY / max : 0;
      setProgress(Math.round(value * 100) / 100);
    };
    read();
    const timer = window.setInterval(read, 100);
    return () => window.clearInterval(timer);
  }, []);

  let index = 0;
  CHAPTERS.forEach((chapter, i) => {
    if (progress >= chapter.from) index = i;
  });

  return (
    <div className="stage-caption" aria-hidden="true">
      {/* The key restarts the fade when the chapter changes. */}
      <div className="chapter" key={index}>
        <span>
          {index + 1} / {CHAPTERS.length}
        </span>
        <strong>{CHAPTERS[index].title}</strong>
        <span>{CHAPTERS[index].line}</span>
      </div>
      <progress max={1} value={progress} aria-label="Journey progress" />
    </div>
  );
}
