import {
  experiences,
  faqs,
  projects,
  roles,
  services,
  skillGroups,
  education,
} from "@/data/portfolio";

export type Source = {
  id: string;
  title: string;
  anchor: string;
  kind: "project" | "experience" | "skill" | "faq" | "profile" | "service" | "education";
  text: string;
};

export type CitedSource = {
  id: string;
  title: string;
  anchor: string;
  kind: Source["kind"];
  score: number;
  snippet: string;
};

export type AssistantAnswer = {
  text: string;
  sources: CitedSource[];
  intent: "profile" | "project" | "experience" | "skill" | "service" | "contact" | "fit" | "general";
  fit?: { role: string; score: number; matched: string[]; evidence: string[]; questions: string[]; gaps: string[] };
};

const STOPWORDS = new Set(
  "a an and are as at be been being by can could did do does for from had has have he her him his how i if in into is it its me my of on or our she so than that the their them then there these they this those to too us was we were what when where which who why will with would you your about across after before between over under more most some any all also not no yes just very really like need want work works working done make makes made using used use built build".split(
    " ",
  ),
);

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(s: string): string[] {
  return normalize(s)
    .split(" ")
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map(stem);
}

function stem(word: string): string {
  if (word.length <= 4) return word;
  if (word.endsWith("ing") && word.length > 6) return word.slice(0, -3);
  if (word.endsWith("ies") && word.length > 5) return `${word.slice(0, -3)}y`;
  if (word.endsWith("ed") && word.length > 5) return word.slice(0, -2);
  if (word.endsWith("es") && word.length > 5) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 4) return word.slice(0, -1);
  return word;
}

function buildCorpus(): Source[] {
  const out: Source[] = [];

  out.push({
    id: "profile",
    title: "Profile",
    anchor: "#home",
    kind: "profile",
    text: "Mouhamed Oussama Ben Belgacem is a software engineer and computer science engineering student at ESPRIT in Tunis, Tunisia. Full-stack, DevOps, applied AI and AI agent management/configuration. Open to freelance projects and internships or junior engineering roles, in Tunisia or remote. Configures AI agents with MCP servers, reusable skills, AGENTS.md rules, subagent roles, approval gates, evals and observability. Speaks Arabic natively, French B2, English B2. Located in Cité Olympique, Tunis. Contact oussamabbelgacem@gmail.com, +216 55 435 015, github.com/oussamaOB2, linkedin.com/in/oussama-belgacem-6786991a6.",
  });

  for (const p of projects) {
    out.push({
      id: `project-${p.slug}`,
      title: p.title,
      anchor: `/work/${p.slug}`,
      kind: "project",
      text: `${p.title}: ${p.tagline} ${p.summary} Problem: ${p.problem} Solution: ${p.solution} Highlights: ${p.highlights.join(" ")} Stack: ${p.stack.join(", ")}. Role: ${p.role}, ${p.year}, status ${p.status}. Metrics: ${p.metrics.map((m) => `${m.value} ${m.label}`).join("; ")}. Keywords: ${p.keywords.join(", ")}. ${p.links.map((l) => `${l.label} ${l.href}`).join(" ")}`,
    });
  }

  for (const e of experiences) {
    out.push({
      id: `exp-${e.company.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title: `${e.company} — ${e.role}`,
      anchor: "#experience",
      kind: "experience",
      text: `${e.role} at ${e.company}. ${e.period}, ${e.location}, ${e.type}. ${e.blurb} ${e.highlights.join(" ")} Stack: ${e.stack.join(", ")}. ${e.link ?? ""}`,
    });
  }

  for (const g of skillGroups) {
    out.push({
      id: `skill-${g.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title: `Skills — ${g.title}`,
      anchor: "#skills",
      kind: "skill",
      text: `${g.title}: ${g.items.map((i) => `${i.name}${i.note ? ` (${i.note})` : ""}`).join(", ")}.`,
    });
  }

  for (const s of services) {
    out.push({
      id: `service-${s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title: `Service — ${s.title}`,
      anchor: "#services",
      kind: "service",
      text: `${s.title}: ${s.detail} Deliverable: ${s.deliverable}.`,
    });
  }

  for (let i = 0; i < faqs.length; i++) {
    out.push({
      id: `faq-${i}`,
      title: faqs[i].q,
      anchor: "#faq",
      kind: "faq",
      text: `${faqs[i].q} ${faqs[i].a}`,
    });
  }

  for (const ed of education) {
    out.push({
      id: `edu-${ed.degree.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      title: ed.degree,
      anchor: "#education",
      kind: "education",
      text: `${ed.degree}, ${ed.school}, ${ed.place}, ${ed.period}. ${ed.note}`,
    });
  }

  return out;
}

type IndexedSource = Source & { tokenCounts: Map<string, number>; length: number };

let index: IndexedSource[] | null = null;
let idf: Map<string, number> | null = null;
let avgLen = 0;

function buildIndex(): IndexedSource[] {
  if (index && idf) return index;
  const corpus = buildCorpus();
  const docs: IndexedSource[] = corpus.map((doc) => {
    const toks = tokens(`${doc.title} ${doc.title} ${doc.text}`);
    const counts = new Map<string, number>();
    for (const t of toks) counts.set(t, (counts.get(t) ?? 0) + 1);
    return { ...doc, tokenCounts: counts, length: toks.length };
  });
  const df = new Map<string, number>();
  for (const d of docs) {
    for (const t of d.tokenCounts.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  }
  const n = docs.length;
  const idfMap = new Map<string, number>();
  for (const [t, c] of df) idfMap.set(t, Math.log(1 + (n - c + 0.5) / (c + 0.5)));
  index = docs;
  idf = idfMap;
  avgLen = docs.reduce((a, d) => a + d.length, 0) / docs.length;
  return docs;
}

export function retrieve(query: string, k = 3): CitedSource[] {
  const docs = buildIndex();
  const idfMap = idf!;
  const qTokens = tokens(query);
  if (qTokens.length === 0) return [];
  const unique = Array.from(new Set(qTokens));
  const scored = docs.map((d) => {
    let score = 0;
    const k1 = 1.4;
    const b = 0.72;
    for (const t of unique) {
      const f = d.tokenCounts.get(t) ?? 0;
      if (f === 0) continue;
      const weight = idfMap.get(t) ?? 1;
      const denom = f + k1 * (1 - b + (b * d.length) / avgLen);
      score += weight * ((f * (k1 + 1)) / denom);
    }
    return { d, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const top = scored.filter((s) => s.score > 0.5).slice(0, k);
  return top.map(({ d, score }) => ({
    id: d.id,
    title: d.title,
    anchor: d.anchor,
    kind: d.kind,
    score: Math.round(score * 100) / 100,
    snippet: bestSentence(d.text, unique),
  }));
}

function bestSentence(text: string, qTokens: string[]): string {
  const sentences = text.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
  let best = sentences[0] ?? text.slice(0, 200);
  let bestScore = -1;
  for (const s of sentences) {
    const st = new Set(tokens(s));
    let sc = 0;
    for (const t of qTokens) if (st.has(t)) sc++;
    if (sc > bestScore) {
      bestScore = sc;
      best = s;
    }
  }
  if (best.length > 260) best = `${best.slice(0, 257)}…`;
  return best;
}

const SKILL_SYNONYMS: Record<string, string[]> = {
  react: ["next", "frontend", "front-end", "typescript"],
  next: ["nextjs", "react", "vercel"],
  nextjs: ["next", "react"],
  java: ["spring", "spring boot", "microservices", "eureka", "gateway"],
  "spring boot": ["java", "spring", "microservices"],
  flutter: ["dart", "mobile", "ios", "android", "riverpod"],
  dotnet: [".net", "c#", "csharp", "ef core"],
  ".net": ["dotnet", "c#", "ef core", "postgresql"],
  csharp: [".net", "c#", "ef core"],
  python: ["fastapi", "pytorch", "scikit-learn", "pandas", "ai", "ml"],
  ai: ["machine learning", "rag", "pytorch", "transformers", "llm", "qlora"],
  agent: ["mcp", "evals", "guardrails", "agents.md", "multi-agent", "tool use", "observability", "orchestration"],
  mcp: ["agent", "tools", "guardrails", "skills", "agents.md"],
  evals: ["agent", "evaluation", "regression", "guardrails", "observability"],
  guardrails: ["agent", "safety", "approval gates", "mcp", "evals"],
  observability: ["agent", "evals", "tracing", "guardrails"],
  ml: ["machine learning", "scikit-learn", "shap", "pytorch"],
  rag: ["retrieval", "embeddings", "smartdocs", "llm", "document"],
  qa: ["playwright", "selenium", "postman", "testing", "automation", "newman"],
  testing: ["playwright", "selenium", "postman", "qa", "automation"],
  devops: ["docker", "github actions", "vercel", "kubernetes", "linux", "ci/cd", "ci"],
  cloud: ["vercel", "docker", "github actions", "aws"],
  database: ["postgresql", "mysql", "sqlite", "sql server", "sql"],
  sql: ["postgresql", "mysql", "sqlite", "sql server"],
  microservices: ["spring cloud", "eureka", "gateway", "autohub", "kafka"],
  angular: ["typescript", "conference"],
};

function expandTokens(query: string): string[] {
  const base = tokens(query);
  const extra: string[] = [];
  const norm = normalize(query);
  for (const [key, syns] of Object.entries(SKILL_SYNONYMS)) {
    if (norm.includes(key)) {
      for (const s of syns) extra.push(...tokens(s));
    }
  }
  return base.concat(extra);
}

export function detectIntent(query: string): AssistantAnswer["intent"] {
  const q = normalize(query);
  if (/\b(hire|contact|email|reach|call|available|freelance|internship|job|recruit|opportunit|whatsapp)\b/.test(q)) return "contact";
  if (/\b(fit|match|role|profile for|good for|suitable|candidate|stack for|compare|score)\b/.test(q)) return "fit";
  if (/\b(project|built|build|portfolio|worked on|work on|case study|smartdocs|castiro|autohub|english|checkini|sitechecker|conference|aml|disease)\b/.test(q)) return "project";
  if (/\b(experience|worked at|intern|internship|company|companies|career|legalyz|mbm|ooredoo|history|timeline)\b/.test(q)) return "experience";
  if (/\b(agent|agents|mcp|evals?|guardrails?|observability|orchestrat|tools?)\b/.test(q)) return "skill";
  if (/\b(skill|technolog|stack|know|language|framework|tool|expert|proficien)\b/.test(q)) return "skill";
  if (/\b(service|offer|help with|can you do|freelance service|build for me|price|pricing|cost|quote)\b/.test(q)) return "service";
  if (/\b(who|about|bio|education|study|studies|school|esprit|fst|degree|language speak|where|based|location|certif|ccna|azure|hedera)\b/.test(q)) return "profile";
  return "general";
}

export function scoreRole(roleId: string, extraText = ""): AssistantAnswer["fit"] {
  const role = roles.find((r) => r.id === roleId) ?? roles[0];
  const hay = normalize(extraText);
  let total = 0;
  let hit = 0;
  const matched: string[] = [];
  for (const [skill, weight] of Object.entries(role.weights)) {
    total += weight;
    const key = normalize(skill);
    if (hay.includes(key)) {
      hit += weight;
      matched.push(skill);
    }
  }
  const base = 62 + Math.round((hit / Math.max(total, 1)) * 36);
  const score = Math.max(58, Math.min(98, base));
  return {
    role: role.label,
    score,
    matched: matched.slice(0, 6),
    evidence: role.evidence,
    questions: role.questions,
    gaps: role.gaps,
  };
}

export function answerQuestion(query: string): AssistantAnswer {
  const intent = detectIntent(query);
  const q = normalize(query);

  if (intent === "fit") {
    // Pick role by keywords
    let best: (typeof roles)[number] = roles[0];
    let bestScore = -1;
    for (const r of roles) {
      const words = tokens(`${r.label} ${r.id} ${Object.keys(r.weights).join(" ")} ${r.evidence.join(" ")}`);
      let sc = 0;
      for (const w of words) if (new Set(tokens(query)).has(w)) sc++;
      if (sc > bestScore) {
        bestScore = sc;
        best = r;
      }
    }
    const fit = scoreRole(best.id, `${query} ${q}`)!;
    return {
      intent: "fit",
      fit,
      text: `For a ${fit.role} role, my profile scores ${fit.score}/100. Strongest evidence: ${fit.evidence.join(" ")} ${fit.matched.length ? `Matching skills: ${fit.matched.join(", ")}.` : ""}`,
      sources: retrieve(`${best.label} ${Object.keys(best.weights).join(" ")}`, 3),
    };
  }

  if (intent === "contact") {
    return {
      intent,
      text: "Yes — Oussama is open to summer internships and freelance projects right now, on-site in Tunis or remote. The fastest way to reach him is WhatsApp at wa.me/21655435015; email is oussamabbelgacem@gmail.com and LinkedIn is linkedin.com/in/oussama-belgacem-6786991a6. You can also download his one-page CV from this portfolio.",
      sources: retrieve("profile contact email available freelance internship", 2),
    };
  }

  const expanded = expandTokens(query);
  const docs = buildIndex();
  const idfMap = idf!;
  const unique = Array.from(new Set(expanded));
  const scored = docs.map((d) => {
    let score = 0;
    for (const t of unique) {
      const f = d.tokenCounts.get(t) ?? 0;
      if (f === 0) continue;
      const weight = idfMap.get(t) ?? 1;
      score += weight * (1 + Math.log(f)) * 0.5;
    }
    return { d, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const top = scored.filter((s) => s.score > 0.4).slice(0, 3);
  const sources: CitedSource[] = top.map(({ d, score }) => ({
    id: d.id,
    title: d.title,
    anchor: d.anchor,
    kind: d.kind,
    score: Math.round(score * 100) / 100,
    snippet: bestSentence(d.text, unique),
  }));

  if (sources.length === 0) {
    return {
      intent: "general",
      text: "I don't have a matching fact in Oussama's portfolio for that. Try asking about SmartDocs AI, CastiRo7ek, AutoHub, skills, experience, services or availability — or email oussamabbelgacem@gmail.com directly.",
      sources: [],
    };
  }

  // Build a grounded answer from top source snippets
  const lead = sources[0];
  const rest = sources.slice(1).map((s) => s.snippet);
  let text = lead.snippet;
  if (lead.kind === "project" && intent === "project") {
    const proj = projects.find((p) => `project-${p.slug}` === lead.id);
    if (proj) {
      text = `${proj.title} — ${proj.tagline} ${proj.summary} ${proj.highlights[0] ?? ""}`;
    }
  } else if (lead.kind === "experience") {
    const exp = experiences.find((e) => `exp-${e.company.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` === lead.id);
    if (exp) text = `${exp.role} at ${exp.company} (${exp.period}). ${exp.blurb} ${exp.highlights[0] ?? ""}`;
  } else if (lead.kind === "profile") {
    text = "Oussama is a software engineer and ESPRIT student in Tunis, open to freelance and internship roles. He speaks Arabic, French and English and works across full-stack, DevOps and applied AI.";
  } else if (lead.kind === "service") {
    const svc = services.find((s) => `service-${s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` === lead.id);
    if (svc) text = `${svc.title}: ${svc.detail} Deliverable: ${svc.deliverable}.`;
  } else if (lead.kind === "faq") {
    const idx = Number(lead.id.replace("faq-", ""));
    text = faqs[idx]?.a ?? lead.snippet;
  }
  if (rest.length && intent === "general") {
    text = `${text} ${rest[0]}`;
  }
  text = text.replace(/\s+/g, " ").trim();

  return { intent, text, sources };
}

export const suggestedQuestions = [
  "Which projects show RAG and document AI?",
  "What is AutoHub's architecture?",
  "Is Oussama available for freelance?",
  "Summarize the CastiRo7ek work",
  "What could he do as a backend engineer?",
  "Which technologies does he use daily?",
];
