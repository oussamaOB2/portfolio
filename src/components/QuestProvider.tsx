"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BADGES, earnedBadges, initialQuestState, levelFor, type LevelInfo, type QuestState } from "@/lib/quest";
import { Zap } from "lucide-react";

type QuestContextValue = {
  state: QuestState;
  badges: string[];
  level: LevelInfo;
  xpToast: string | null;
  award: (key: string, xp: number, label: string, silent?: boolean) => void;
  markContacted: () => void;
  reset: () => void;
  interacted: boolean;
  hydrated: boolean;
};

const QuestContext = createContext<QuestContextValue | null>(null);
const STORAGE_KEY = "ob-portfolio-quest-v1";

export function QuestProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<QuestState>(initialQuestState);
  const [xpToast, setXpToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<QuestState>;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setState({ ...initialQuestState, ...parsed });
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage may be blocked
    }
  }, [state, hydrated]);

  const showToast = useCallback((label: string, xp: number) => {
    setXpToast(`+${xp} XP · ${label}`);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setXpToast(null), 2400);
  }, []);

  const award = useCallback(
    (key: string, xp: number, label: string, silent = false) => {
      setState((prev) => {
        if (key.startsWith("seen:") && prev.seen.includes(key)) return prev;
        if (key.startsWith("answer:") && prev.answers.includes(key)) return prev;

        const next: QuestState = { ...prev, xp: prev.xp + xp };
        if (key === "section" || key.startsWith("section:")) {
          if (!next.seen.includes(key)) next.seen = [...next.seen, key];
        } else if (key.startsWith("project:")) {
          if (!next.seen.includes(key)) next.seen = [...next.seen, key];
        } else if (key.startsWith("answer:")) {
          if (!next.answers.includes(key)) next.answers = [...next.answers, key];
        } else if (key === "terminal") {
          next.terminalCmds = prev.terminalCmds + 1;
        } else if (key === "ai") {
          next.aiQuestions = prev.aiQuestions + 1;
        } else if (key === "fit") {
          next.fitRuns = prev.fitRuns + 1;
        } else if (key === "theme") {
          next.themeToggles = prev.themeToggles + 1;
        } else if (key === "cv") {
          next.cvDownloads = prev.cvDownloads + 1;
        }

        if (!silent) showToast(label, xp);

        // Level up celebration
        const before = levelFor(prev.xp).index;
        const after = levelFor(next.xp).index;
        if (after > before && !silent) {
          setTimeout(() => showToast(`Level up: ${levelFor(next.xp).current.name}`, 0), 800);
        }
        return next;
      });
    },
    [showToast],
  );

  const markContacted = useCallback(() => {
    setState((prev) => (prev.contacted ? { ...prev, xp: prev.xp } : { ...prev, contacted: true }));
  }, []);

  const reset = useCallback(() => {
    setState(initialQuestState);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<QuestContextValue>(() => {
    const badges = earnedBadges(state);
    return {
      state,
      badges,
      level: levelFor(state.xp),
      xpToast,
      award,
      markContacted,
      reset,
      interacted: state.xp > 0,
      hydrated,
    };
  }, [state, xpToast, award, markContacted, reset, hydrated]);

  return (
    <QuestContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 left-1/2 z-[100] -translate-x-1/2 px-4">
        {xpToast && (
          <div className="quest-toast flex items-center gap-2 rounded-full border border-ct-mauve/40 bg-ct-base/95 px-4 py-2 text-sm font-medium text-ct-text shadow-lg">
            <Zap size={13} className="text-ct-yellow" aria-hidden />
            {xpToast}
          </div>
        )}
      </div>
    </QuestContext.Provider>
  );
}

export function useQuest() {
  const ctx = useContext(QuestContext);
  if (!ctx) throw new Error("useQuest must be used inside QuestProvider");
  return ctx;
}

export const badgeMeta = BADGES;
