"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";

// Load the interview UI (voice, waveform, multilingual copy) only when opened,
// so it never adds to the initial page bundle or mobile TBT.
const InterviewMode = dynamic(() => import("@/components/InterviewMode").then((m) => m.InterviewMode), {
  ssr: false,
  loading: () => null,
});

/**
 * Two distinct entry points for the two assistant features:
 *  - FloatingChat: the corner chat balloon ("Ask Virtual Oussama", text/voice Q&A panel).
 *  - This mount: a dedicated "Voice interview" avatar launcher that opens the
 *    3D-avatar interview modal, plus the "open-interview" event used by the
 *    Hero / Atlas / CinematicStory CTAs.
 */
export function InterviewMount() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("open-interview", onOpen);
    return () => window.removeEventListener("open-interview", onOpen);
  }, []);

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="interview-launcher fixed bottom-4 right-20 z-[84] flex items-center gap-2 rounded-full border border-ct-mauve/45 bg-ct-mantle/90 py-1 pl-1 pr-3 text-left shadow-lg backdrop-blur transition-colors hover:border-ct-mauve sm:right-[9.75rem]"
          aria-label="Start the voice interview with Virtual Oussama"
          title="Voice interview with the 3D avatar of Oussama"
        >
          <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-full border border-ct-mauve/60">
            <Image src="/avatar-chat.webp" alt="" width={36} height={36} className="h-full w-full object-cover" />
          </span>
          <span className="hidden font-mono text-xs leading-tight text-ct-text sm:block">
            Voice interview
            <span className="block text-[10px] text-ct-subtext0">3D avatar · EN/FR/AR</span>
          </span>
        </button>
      )}
      {open && <InterviewMode open={open} onClose={() => setOpen(false)} />}
    </>
  );
}
