import {
  experiences,
  faqs,
  projects,
  roles,
  services,
  skillGroups,
  education,
} from "@/data/portfolio";
import { detectGuardrail, guardrailAnswer } from "@/lib/guardrails";

/** Concatenated text of every portfolio source — used to verify "claimed" tech. */
export function claimedPortfolioText(): string {
  return buildIndex()
    .map((d) => `${d.title} ${d.text}`)
    .join(" ");
}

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

export type AssistantIntent =
  | "profile"
  | "project"
  | "experience"
  | "skill"
  | "service"
  | "contact"
  | "fit"
  | "greeting"
  | "thanks"
  | "help"
  | "general";

export type AssistantAnswer = {
  text: string;
  sources: CitedSource[];
  intent: AssistantIntent;
  fit?: { role: string; score: number; matched: string[]; evidence: string[]; questions: string[]; gaps: string[] };
};

export type DetectedLang = "en" | "fr" | "ar" | "es";

export type AssistantContext = {
  history?: { role: string; text: string }[];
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
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[^\p{L}\p{N}+#.\s-]/gu, " ")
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

const LOCALIZED_TERMS: Record<string, string> = {
  // French
  projet: "project",
  projets: "project",
  experience: "experience",
  competence: "skill",
  competences: "skill",
  stage: "internship",
  stages: "internship",
  disponible: "available freelance",
  disponibilite: "available freelance",
  service: "service",
  services: "service",
  contact: "contact",
  embauche: "hire",
  recruter: "hire",
  "document": "document ai rag",
  documents: "document ai rag",
  microservices: "microservices",
  architecture: "architecture",
  agent: "agent mcp evals",
  agents: "agent mcp evals",
  // Spanish
  proyectos: "project",
  proyecto: "project",
  experiencia: "experience",
  habilidades: "skill",
  servicios: "service",
  contacto: "contact",
  // Arabic
  مشاريع: "project",
  مشروع: "project",
  أعمال: "project",
  خبرة: "experience",
  تجربة: "experience",
  تدريب: "internship",
  "مهارة": "skill",
  مهارات: "skill",
  "تقنيات": "skill",
  توفر: "available freelance",
  متاح: "available freelance",
  تواصل: "contact",
  خدمات: "service",
  خدمة: "service",
  "وكلاء": "agent mcp evals",
  "وكيل": "agent mcp evals",
  مستندات: "document ai rag",
  "مستند": "document ai rag",
  "ذكاء": "ai",
  "سيرة": "profile",
  "نبذة": "profile",
  "كراج": "garage autohub",
  "سيارات": "autohub",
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
  for (const [key, value] of Object.entries(LOCALIZED_TERMS)) {
    if (norm.includes(normalize(key))) {
      for (const t of tokens(value)) extra.push(t);
    }
  }
  return base.concat(extra);
}

function looseText(query: string): string {
  return query
    .trim()
    .toLowerCase()
    .replace(/[!¡?¿.,;:()[\]"'«»]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const GREETING_RX =
  /^(hi|hello|hey|hiya|yo|sup|hola|buenas|buenos dias|buenos días|good morning|good afternoon|good evening|bonjour|salut|bonsoir|coucou|مرحبا|مرحبًا|أهلا|أهلاً|اهلا|سلام|السلام عليكم|صباح الخير|مساء الخير)( (there|oussama|virtual oussama|how are you|comment allez[- ]vous|comment ca va|comment ça va|como estas|cómo estás|كيف حالك))?$/;

const THANKS_RX =
  /^(thanks|thank you|thx|ty|merci|merci beaucoup|شكرا|شكرًا|gracias|muchas gracias)( a lot| so much| beaucoup)?$/;

const HELP_RX =
  /^(help|what can you do|what can i ask|how can you help|que peux[- ]tu faire|qu'est[- ]ce que tu peux faire|comment peux[- ]tu aider|ماذا يمكنك أن تفعل|ماذا يمكنك ان تفعل|بماذا يمكنك المساعدة|qué puedes hacer|que puedes hacer|cómo puedes ayudar|como puedes ayudar|en qué puedes ayudar|en que puedes ayudar)$/;

const IDENTITY_RX_EN =
  /(who are you|who're you|what are you|what is your name|what's your name|your name|introduce yourself|tell me about yourself|tell me who you are|who is oussama|who's oussama|who is ousama|who is osama|who is oussema|who is oussama ben belgacem|about oussama|about yourself|his background|oussama'?s background|what does oussama do|what do you do|what does he do|what does she do|what is he about)/;
const IDENTITY_RX_FR =
  /(qui es[- ]tu|qui êtes[- ]vous|qui etes[- ]vous|qui est oussama|qui est ousama|présente[- ]toi|presente[- ]toi|présentez[- ]vous|presentez[- ]vous|parle[- ]moi de toi|parlez[- ]moi de vous|parle[- ]moi d'?ousama|présente oussama|presente oussama|que fais[- ]tu|que faites[- ]vous|qu'?est[- ]ce que (tu|vous) fais|tu fais quoi|votre parcours|ton parcours)/;
const IDENTITY_RX_AR =
  /(من أنت|من انت|من هو أسامة|من هو اسامة|من هي أسامة|من هو محمد أسامة|عرّفني|عرفني|حدثني عن أسامة|حدثني عن اسامة|حدثني عن نفسك|من أسامة|تعريف بأسامة|سيرة أسامة|نبذة عن أسامة|عرّفني بنفسك|عرفني بنفسك)/;
const IDENTITY_RX_ES =
  /(quién eres|quien eres|quién es oussama|quien es oussama|preséntate|presentate|háblame de ti|hablame de ti|cuéntame sobre ti|cuentame sobre ti)/;

const PROFILE_LINE: Record<DetectedLang, string> = {
  en: "Mouhamed Oussama Ben Belgacem is a software engineer and computer-science engineering student at ESPRIT in Tunis, Tunisia. He builds full-stack web and mobile products (Next.js, React, Flutter), Spring Boot and .NET microservices, applied AI and RAG pipelines, and configures AI agents with MCP tools, reusable skills, guardrails and evals. He is open to internships and freelance work in Tunis or remote — ask me about his projects, stack or availability.",
  fr: "Mouhamed Oussama Ben Belgacem est ingénieur logiciel et étudiant en cycle ingénieur informatique à l'ESPRIT à Tunis, en Tunisie. Il construit des produits web et mobiles full-stack (Next.js, React, Flutter), des microservices Spring Boot et .NET, de l'IA appliquée et des pipelines RAG, et configure des agents IA (outils MCP, skills réutilisables, garde-fous, evals). Il est ouvert aux stages et au freelance, à Tunis ou à distance — demandez-moi ses projets, sa stack ou sa disponibilité.",
  ar: "محمد أسامة بن بلقاسم مهندس برمجيات وطالب في دورة الهندسة المعلوماتية بـ ESPRIT في تونس. يبني منتجات ويب وموبايل متكاملة (Next.js و React و Flutter)، وخدمات مصغّرة بـ Spring Boot و .NET، وذكاءً اصطناعيًا تطبيقيًا وخطوط RAG، ويُعدّ وكلاء ذكاء اصطناعي بأدوات MCP ومهارات وضوابط وتقييمات. متاح للتدريب والعمل الحر في تونس أو عن بُعد — اسألني عن مشاريعه أو تقنياته أو توفره.",
  es: "Mouhamed Oussama Ben Belgacem es ingeniero de software y estudiante de ingeniería informática en ESPRIT, Túnez. Construye productos web y móviles full-stack (Next.js, React, Flutter), microservicios Spring Boot y .NET, IA aplicada y pipelines RAG, y configura agentes de IA (herramientas MCP, skills, guardrails, evals). Está disponible para prácticas y freelance en Túnez o en remoto — pregúntame por sus proyectos, stack o disponibilidad.",
};

const FR_MARKERS =
  /\b(bonjour|salut|bonsoir|coucou|merci|je|vous|votre|vos|quel|quelle|quels|quelles|peux|pouvez|raconte|présente|presente|présentez|presentez|parle|parlez|toi|moi|fais|faites|qu'est|est-ce|pourquoi|comment|compétences|projets|expérience|stage|avec|pour|sur|les|des|une|suis|avez|travaille|construit|sont|disponible|dans|aux|du|cette|ce|qui)\b/g;

const ES_MARKERS =
  /\b(hola|gracias|buenos|buenas|qué|quién|cómo|cuál|cuánto|puedes|eres|habla|háblame|cuéntame|proyectos|habilidades|experiencia|disponible|sobre|por favor|dime|muéstrame|interesado|trabajo|trabaja|construido|saludos|conoce|haces|tienes|busco|contratar|contacto|su|sus|del|al|los|las|una|para|con|por|tal)\b/g;

/** Heuristic language detection for the visitor's message: EN / FR / AR / ES. */
export function detectLanguage(text: string): DetectedLang {
  const s = text.toLowerCase();
  if (/[\u0600-\u06ff]/.test(s)) return "ar";
  const fr = (s.match(FR_MARKERS) ?? []).length;
  const es = (s.match(ES_MARKERS) ?? []).length;
  if (fr === 0 && es === 0) return "en";
  if (fr > es) return "fr";
  if (es > fr) return "es";
  if (/\b(hola|gracias|qué|cuál|puedes|cuéntame|háblame|proyectos|habilidades)\b/.test(s)) return "es";
  if (/\b(bonjour|merci|compétences|projets|pourriez|peux|qu'est|est-ce|présente)\b/.test(s)) return "fr";
  return "en";
}

const GREETING_LINE: Record<DetectedLang, string> = {
  en: "Hey — I'm Virtual Oussama, Oussama's AI twin. I can walk you through his projects, stack, experience, services or availability. What would you like to know?",
  fr: "Bonjour — je suis Virtual Oussama, le jumeau IA d'Oussama. Je peux vous parler de ses projets, sa stack, son expérience, ses services ou sa disponibilité. Que voulez-vous savoir ?",
  ar: "مرحبًا — أنا Virtual Oussama، التوأم الذكي لأسامة. يمكنني الحديث عن مشاريعه وتقنياته وخبرته وخدماته وتوفره. ما الذي تودّ معرفته؟",
  es: "¡Hola! Soy Virtual Oussama, el gemelo de IA de Oussama. Puedo contarte sobre sus proyectos, su stack, su experiencia, sus servicios o su disponibilidad. ¿Qué te gustaría saber?",
};

const THANKS_LINE: Record<DetectedLang, string> = {
  en: "You're welcome! Anything else you'd like to know about Oussama — projects, stack, experience or availability?",
  fr: "Avec plaisir ! Autre chose sur Oussama — projets, stack, expérience ou disponibilité ?",
  ar: "على الرحب والسعة! هل تود معرفة شيء آخر عن أسامة — المشاريع أو التقنيات أو الخبرة أو التوفر؟",
  es: "¡De nada! ¿Quieres saber algo más sobre Oussama — proyectos, stack, experiencia o disponibilidad?",
};

const HELP_LINE: Record<DetectedLang, string> = {
  en: "I'm the grounded AI twin for Oussama's portfolio. Ask me about his projects (SmartDocs AI, CastiRo7ek, AutoHub), his stack, experience, services, fit for a role, or how to get in touch. Every answer cites the portfolio section it came from.",
  fr: "Je suis le jumeau IA du portfolio d'Oussama. Posez-moi des questions sur ses projets (SmartDocs AI, CastiRo7ek, AutoHub), sa stack, son expérience, ses services, son adéquation à un poste ou les moyens de le contacter. Chaque réponse cite sa source.",
  ar: "أنا التوأم الذكي لمعرض أسامة. اسألني عن مشاريعه (SmartDocs AI وCastiRo7ek وAutoHub)، وتقنياته، وخبرته، وخدماته، وملاءمته لوظيفة، أو كيفية التواصل معه. كل إجابة تشير إلى مصدرها.",
  es: "Soy el gemelo de IA del portfolio de Oussama. Pregúntame por sus proyectos (SmartDocs AI, CastiRo7ek, AutoHub), su stack, su experiencia, sus servicios, su encaje en un puesto o cómo contactarlo. Cada respuesta cita su sección.",
};

const NO_MATCH_LINE: Record<DetectedLang, string> = {
  en: "I don't have a matching fact in Oussama's portfolio for that. Try asking about SmartDocs AI, CastiRo7ek, AutoHub, skills, experience, services or availability — or email oussamabbelgacem@gmail.com directly.",
  fr: "Je n'ai pas de fait correspondant dans le portfolio d'Oussama pour cela. Essayez SmartDocs AI, CastiRo7ek, AutoHub, ses compétences, son expérience, ses services ou sa disponibilité — ou écrivez à oussamabbelgacem@gmail.com.",
  ar: "ليست لدي معلومة مطابقة في معرض أسامة لذلك. جرّب السؤال عن SmartDocs AI أو CastiRo7ek أو AutoHub أو المهارات أو الخبرة أو الخدمات أو التوفر — أو راسل oussamabbelgacem@gmail.com مباشرة.",
  es: "No tengo ese detalle en el portfolio de Oussama. Puedo hablarte de SmartDocs AI, CastiRo7ek, AutoHub, su stack, experiencia, servicios o disponibilidad — o puedes escribirle a oussamabbelgacem@gmail.com.",
};

/**
 * Resolves short or pronoun-based follow-ups ("tell me more", "and the Garage?")
 * against the visitor's previous question so retrieval stays on topic.
 */
export function contextualizeQuery(
  query: string,
  history: { role: string; text: string }[] = [],
): string {
  const q = query.trim();
  if (!q || history.length === 0) return q;
  const words = q.split(/\s+/).filter(Boolean);
  const isFollowUp =
    /\b(it|its|that|this|those|them|there|more|details?|explain|why|how so|what about|and the|and its|also|más|mas|detalles|explica|por qué|pourquoi|plus|détails|et le|et la|explique)\b/i.test(q) ||
    words.length <= 3;
  if (!isFollowUp) return q;
  for (let i = history.length - 1; i >= 0; i--) {
    const turn = history[i];
    if (turn.role === "user" && turn.text.trim().length > 2) {
      return `${turn.text.trim()} ${q}`;
    }
  }
  return q;
}

const FOLLOW_UPS: Record<DetectedLang, Partial<Record<AssistantIntent, string[]>>> = {
  en: {
    project: ["What stack did he use?", "Is Oussama available for a similar project?", "What else has he shipped?"],
    experience: ["Which project is his strongest?", "Is he available for an internship?", "What stack does he use daily?"],
    skill: ["Show me a project using it", "How does he configure AI agents?", "Is he available for freelance?"],
    contact: ["What services does he offer?", "Show me his strongest projects"],
    fit: ["What are the gaps?", "Is he available for an internship?"],
    service: ["Has he shipped something similar?", "Is Oussama available for freelance?"],
    profile: ["Which projects show RAG and document AI?", "Walk me through his experience"],
    greeting: ["Tell me about Oussama in 30 seconds", "Which projects show RAG and document AI?", "Is Oussama available for freelance?"],
  },
  fr: {
    project: ["Quelle stack a-t-il utilisée ?", "Est-il disponible pour un projet similaire ?", "Qu'a-t-il livré d'autre ?"],
    experience: ["Quel est son projet le plus fort ?", "Est-il disponible pour un stage ?"],
    skill: ["Montre-moi un projet qui l'utilise", "Comment configure-t-il les agents IA ?"],
    contact: ["Quels services propose-t-il ?", "Montre-moi ses meilleurs projets"],
    fit: ["Quelles sont ses lacunes ?", "Est-il disponible pour un stage ?"],
    service: ["A-t-il livré un projet similaire ?", "Est-il disponible en freelance ?"],
    profile: ["Quels projets montrent du RAG ?", "Résume son expérience"],
    greeting: ["Présente Oussama en 30 secondes", "Quels projets montrent du RAG ?", "Est-il disponible en freelance ?"],
  },
  ar: {
    project: ["ما التقنيات التي استخدمها؟", "هل هو متاح لمشروع مشابه؟", "ما الذي سلّمه أيضًا؟"],
    experience: ["ما أقوى مشاريعه؟", "هل هو متاح لتدريب؟"],
    skill: ["أرني مشروعًا يستخدمها", "كيف يُعدّ وكلاء الذكاء الاصطناعي؟"],
    contact: ["ما الخدمات التي يقدمها؟", "أرني أقوى مشاريعه"],
    fit: ["ما نقاط الضعف؟", "هل هو متاح لتدريب؟"],
    service: ["هل سلّم مشروعًا مشابهًا؟", "هل هو متاح للعمل الحر؟"],
    profile: ["ما المشاريع التي تُظهر RAG؟", "لخّص خبرته"],
    greeting: ["عرّفني بأسامة في 30 ثانية", "ما المشاريع التي تُظهر RAG؟", "هل هو متاح للعمل الحر؟"],
  },
  es: {
    project: ["¿Qué stack usó?", "¿Está disponible para un proyecto similar?", "¿Qué más ha entregado?"],
    experience: ["¿Cuál es su proyecto más fuerte?", "¿Está disponible para unas prácticas de verano?"],
    skill: ["Muéstrame un proyecto que lo use", "¿Cómo configura agentes de IA?"],
    contact: ["¿Qué servicios ofrece?", "Muéstrame sus mejores proyectos"],
    fit: ["¿Cuáles son sus carencias?", "¿Está disponible para unas prácticas de verano?"],
    service: ["¿Ha entregado algo similar?", "¿Está disponible como freelance?"],
    profile: ["¿Qué proyectos muestran RAG?", "Resume su experiencia"],
    greeting: ["¿Quién es Oussama en 30 segundos?", "¿Qué proyectos muestran RAG?", "¿Está disponible como freelance?"],
  },
};

/** Contextual follow-up chips for the last assistant answer. */
export function followUpSuggestions(intent: AssistantIntent, lang: DetectedLang = "en"): string[] {
  const table = FOLLOW_UPS[lang] ?? FOLLOW_UPS.en;
  return table[intent] ?? table.greeting ?? [];
}

export function detectIntent(query: string): AssistantAnswer["intent"] {
  const loose = looseText(query);
  if (GREETING_RX.test(loose)) return "greeting";
  if (THANKS_RX.test(loose)) return "thanks";
  if (HELP_RX.test(loose)) return "help";
  const raw = query.toLowerCase();
  if (IDENTITY_RX_EN.test(raw) || IDENTITY_RX_FR.test(raw) || IDENTITY_RX_AR.test(raw) || IDENTITY_RX_ES.test(raw)) return "profile";
  const q = normalize(query);
  // Localized (FR / AR / ES) intent keywords — checked before the English patterns.
  const hasAvailability =
    /(available|availability|open to|hire|hiring|recruit|disponible|disponibilité|disponibilite|free-lance|freelance|embaucher|recruter|contact|joindre|whatsapp|email|e-mail|متاح|توفر|تواصل|واتساب|بريد|وظيفة|contrato|contacto)/.test(q);
  const hasExperience = /(expérience|experience|parcours|خبرة|تجربة|تدريبات|مسار|trayectoria|companies|entreprise|société|societe|worked at|internships? and|experience and)/.test(q);
  const hasService = /(service|services|offre|tarif|devis|prestation|خدمة|خدمات|ofrece|servicios)/.test(q);
  const hasProject = /(projet|projets|proyecto|proyectos|مشاريع|مشروع|أعمال|realise|construit|livre|smartdocs|castiro|autohub|checkini|sitechecker|english|aml|conference)/.test(q);
  const hasSkill = /(compétence|competence|compétences|skills?|stack|technolog|technique|technologies|framework|langages?|مهارة|مهارات|تقنيات|تكنولوجيا|habilidad|habilidades|agent|agents|mcp|evals?|guardrails?|observability|وكيل|وكلاء|تقييم|ضوابط)/.test(q);
  if (hasExperience && !hasAvailability) return "experience";
  if (hasAvailability) return "contact";
  if (hasProject) return "project";
  if (hasService) return "service";
  if (hasSkill) return "skill";
  if (/\b(fit|match|role|profile for|good for|suitable|candidate|stack for|compare|score)\b/.test(q)) return "fit";
  if (/\b(experience|worked at|intern|internship|company|companies|career|legalyz|mbm|ooredoo|history|timeline)\b/.test(q)) return "experience";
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

export function answerQuestion(query: string, context?: AssistantContext): AssistantAnswer {
  const detected = detectLanguage(query);
  // Safety and sensitive-topic guardrails run before any retrieval or LLM call:
  // injections, prompt extraction, off-topic tasks, salary/visa questions and
  // technologies not claimed in the portfolio never reach the model.
  const guard = detectGuardrail(query, claimedPortfolioText());
  if (guard) {
    return {
      intent: "general",
      text: guardrailAnswer(detected, guard),
      sources: guard.kind === "unknown-tech" ? retrieve("skills stack technologies", 1) : [],
    };
  }
  const intent = detectIntent(query);
  if (intent === "greeting") return { intent, text: GREETING_LINE[detected], sources: [] };
  if (intent === "thanks") return { intent, text: THANKS_LINE[detected], sources: [] };
  if (intent === "help") return { intent, text: HELP_LINE[detected], sources: [] };
  if (intent === "profile") {
    return {
      intent,
      text: PROFILE_LINE[detected],
      sources: retrieve("who is Oussama profile software engineer ESPRIT Tunis", 2),
    };
  }
  const q = normalize(query);
  const searchQuery = contextualizeQuery(query, context?.history);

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
      text: "Yes — Oussama is open to internships and freelance projects right now, on-site in Tunis or remote. The fastest way to reach him is WhatsApp at wa.me/21655435015; email is oussamabbelgacem@gmail.com and LinkedIn is linkedin.com/in/oussama-belgacem-6786991a6. You can also download his one-page CV from this portfolio.",
      sources: retrieve("profile contact email available freelance internship", 2),
    };
  }

  const expanded = expandTokens(searchQuery);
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
      text: NO_MATCH_LINE[detected],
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
