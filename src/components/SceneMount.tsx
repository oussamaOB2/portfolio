"use client";

import dynamic from "next/dynamic";

const EventHorizon = dynamic(() => import("@/components/EventHorizon"), { ssr: false });

/**
 * Mounts the single Event Horizon WebGL scene (black hole, plunge, particle mind, Big Bang).
 * The scene parent is z-0 behind every section (main is z-10); it never takes pointer
 * events (pointer-events:none) except for cube drag detection on the host element.
 * The journey spans the whole page and is anchored to real section positions.
 */
export function SceneMount() {
  return (
    <div className="eh-scene" aria-hidden>
      <EventHorizon />
    </div>
  );
}
