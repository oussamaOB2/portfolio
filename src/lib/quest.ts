export type Badge = {
  id: string;
  name: string;
  emoji: string;
  description: string;
};

export type QuestState = {
  xp: number;
  seen: string[];
  answers: string[];
  terminalCmds: number;
  aiQuestions: number;
  fitRuns: number;
  themeToggles: number;
  cvDownloads: number;
  contacted: boolean;
};

export const initialQuestState: QuestState = {
  xp: 0,
  seen: [],
  answers: [],
  terminalCmds: 0,
  aiQuestions: 0,
  fitRuns: 0,
  themeToggles: 0,
  cvDownloads: 0,
  contacted: false,
};

export const LEVELS = [
  { min: 0, name: "Visitor", icon: "◆" },
  { min: 40, name: "Talent Scout", icon: "◈" },
  { min: 100, name: "Stack Insider", icon: "✦" },
  { min: 180, name: "Hiring Legend", icon: "★" },
] as const;

export const BADGES: Badge[] = [
  { id: "scout", name: "Quick Check", emoji: "🧭", description: "Try 2 actions on the page" },
  { id: "case-explorer", name: "Case Explorer", emoji: "🔎", description: "Open 2 project case studies" },
  { id: "prompt-engineer", name: "Curious", emoji: "🤖", description: "Ask Virtual Oussama 2 questions" },
  { id: "role-matcher", name: "Role Matcher", emoji: "🎯", description: "Run a role-fit match" },
  { id: "quiz-ace", name: "Quiz Ace", emoji: "🧠", description: "Answer all 3 quiz questions correctly" },
  { id: "terminal-native", name: "Terminal Native", emoji: "⌨️", description: "Run 2 terminal commands" },
  { id: "cv-collector", name: "CV Collector", emoji: "📄", description: "Download the one-page CV" },
  { id: "connected", name: "Connected", emoji: "✉️", description: "Reach out via email or LinkedIn" },
  { id: "theme-hacker", name: "Theme Hacker", emoji: "🎨", description: "Switch the palette once" },
  { id: "legend", name: "Hiring Legend", emoji: "🏆", description: "Reach the Hiring Legend level" },
];

export type LevelInfo = {
  index: number;
  current: (typeof LEVELS)[number];
  next: (typeof LEVELS)[number] | null;
  progress: number;
};

export function levelFor(xp: number): LevelInfo {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].min) idx = i;
  }
  const current = LEVELS[idx];
  const next = LEVELS[idx + 1] ?? null;
  const progress = next ? Math.min(1, (xp - current.min) / (next.min - current.min)) : 1;
  return { index: idx, current, next, progress };
}

export function earnedBadges(state: QuestState): string[] {
  const out: string[] = [];
  if (state.xp >= 20) out.push("scout");
  if (state.seen.filter((s) => s.startsWith("project:")).length >= 2) out.push("case-explorer");
  if (state.aiQuestions >= 2) out.push("prompt-engineer");
  if (state.fitRuns >= 1) out.push("role-matcher");
  if (state.answers.length >= 3) out.push("quiz-ace");
  if (state.terminalCmds >= 2) out.push("terminal-native");
  if (state.cvDownloads >= 1) out.push("cv-collector");
  if (state.contacted) out.push("connected");
  if (state.themeToggles >= 1) out.push("theme-hacker");
  if (levelFor(state.xp).index >= 3) out.push("legend");
  return out;
}

export const REWARD_XP = 100;
