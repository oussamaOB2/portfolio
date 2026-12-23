"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Load the interview UI (voice, waveform, multilingual copy) only when opened,
// so it never adds to the initial page bundle or mobile TBT.
const InterviewMode = dynamic(() => import("@/components/InterviewMode").then((m) => m.InterviewMode), {
  ssr: false,
  loading: () => null,
});

/**
 * Mounts the Interview with Virtual Oussama modal and opens it when any
 * "open-interview" event fires (from the Atlas section CTA or the navbar).
 */
export function InterviewMount() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("open-interview", onOpen);
    return () => window.removeEventListener("open-interview", onOpen);
  }, []);

  if (!open) return null;
  return <InterviewMode open={open} onClose={() => setOpen(false)} />;
}
