"use client";

import { useEffect } from "react";
import { useQuest } from "@/components/QuestProvider";

export function CaseTracker({ slug }: { slug: string }) {
  const { award, hydrated } = useQuest();

  useEffect(() => {
    if (!hydrated) return;
    award(`project:${slug}`, 10, "Opened a case study");
  }, [award, hydrated, slug]);

  return null;
}
