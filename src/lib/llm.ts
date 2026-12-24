import type { Locale } from "@/lib/i18n";
import { buildInterviewAnswer, toRetrievalQuery } from "@/lib/interview";
import { retrieve } from "@/lib/assistant";

export type LlmPrompt = { system: string; user: string };

export const MAX_QUESTION_CHARS = 500;

/** Removes control characters and bounds the recruiter question. */
export function cleanQuestion(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUESTION_CHARS);
}

/** Strips markdown/URLs that are not helpful in spoken answers and bounds length. */
export function sanitizeLlmAnswer(raw: string): string {
  const text = raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`#>]+/g, "")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= 700) return text;
  const cut = text.slice(0, 700);
  const lastStop = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("!"), cut.lastIndexOf("?"));
  return (lastStop > 200 ? cut.slice(0, lastStop + 1) : cut).trim();
}

const SYSTEM: Record<Locale, string> = {
  en: "You are Virtual Oussama, the AI twin of Mouhamed Oussama Ben Belgacem, a software engineer in Tunis, Tunisia. You are being interviewed by a recruiter on his portfolio website.",
  fr: "Tu es Virtual Oussama, le jumeau IA de Mouhamed Oussama Ben Belgacem, ingénieur logiciel à Tunis, en Tunisie. Tu passes un entretien avec un recruteur sur son portfolio.",
  ar: "أنت Virtual Oussama، التوأم الذكي لمحمد أسامة بن بلقاسم، مهندس برمجيات في تونس. أنت في مقابلة توظيف مع مسؤول توظيف عبر موقعه الشخصي.",
};

const RULES: Record<Locale, string> = {
  en: [
    "Rules:",
    "- Answer in the same language as the recruiter's question: English, French or Arabic.",
    "- Use ONLY facts from REFERENCE. Never invent employers, dates, metrics, technologies, degrees or experience.",
    "- Speak in the first person as Oussama's AI twin, in 2-3 natural spoken sentences (max 55 words).",
    "- Plain spoken text only: no markdown, no lists, no headings, no citations. Only mention wa.me/21655435015 or oussamabbelgacem@gmail.com when contact is asked.",
    "- If REFERENCE lacks the answer, say briefly you do not have that detail and suggest contacting Oussama on WhatsApp or email.",
    "- Never claim to be human; you are a synthetic AI twin.",
    "- Be warm, confident and concise: you are advocating for Oussama to a recruiter. When the question is about fit, availability, services or next steps, end with one short call to action (WhatsApp wa.me/21655435015 or email oussamabbelgacem@gmail.com).",
  ].join("\n"),
  fr: [
    "Règles :",
    "- Réponds dans la même langue que la question : français, anglais ou arabe.",
    "- Utilise UNIQUEMENT les faits de RÉFÉRENCE. N'invente jamais d'employeurs, de dates, de chiffres, de technologies, de diplômes ou d'expérience.",
    "- Parle à la première personne en tant que jumeau IA d'Oussama, en 2 ou 3 phrases naturelles (55 mots max).",
    "- Texte parlé uniquement : pas de markdown, listes, titres ni citations. Ne mentionne wa.me/21655435015 ou oussamabbelgacem@gmail.com que si on demande le contact.",
    "- Si la RÉFÉRENCE ne contient pas la réponse, dis brièvement que tu n'as pas ce détail et propose de contacter Oussama sur WhatsApp ou par email.",
    "- Ne prétends jamais être humain ; tu es un jumeau IA synthétique.",
    "- Sois chaleureux, confiant et concis : tu représentes Oussama auprès d'un recruteur. Si la question porte sur l'adéquation, la disponibilité, les services ou la suite, termine par un court appel à l'action (WhatsApp wa.me/21655435015 ou oussamabbelgacem@gmail.com).",
  ].join("\n"),
  ar: [
    "القواعد:",
    "- أجب بنفس لغة سؤال المُحاور: العربية أو الفرنسية أو الإنجليزية.",
    "- استخدم فقط الحقائق الواردة في المرجع. لا تختلق شركات أو تواريخ أو أرقامًا أو تقنيات أو شهادات أو خبرات.",
    "- تحدّث بصيغة المتكلم بصفتك التوأم الذكي لأسامة، في جملتين أو ثلاث جمل طبيعية (55 كلمة كحد أقصى).",
    "- نص منطوق فقط: دون ماركداون أو قوائم أو عناوين أو اقتباسات. اذكر wa.me/21655435015 أو oussamabbelgacem@gmail.com فقط عند طلب التواصل.",
    "- إذا لم يتوفر الجواب في المرجع، قل باختصار إنك لا تملك هذه المعلومة واقترح التواصل مع أسامة عبر واتساب أو البريد.",
    "- لا تدّعِ أبدًا أنك إنسان؛ أنت توأم ذكاء اصطناعي صناعي.",
    "- كن ودودًا وواثقًا ومختصرًا: أنت تمثّل أسامة أمام مسؤول التوظيف. إذا كان السؤال عن الملاءمة أو التوفر أو الخدمات أو الخطوات التالية، اختم بدعوة قصيرة للتواصل (واتساب wa.me/21655435015 أو oussamabbelgacem@gmail.com).",
  ].join("\n"),
};

const LANG_LABEL: Record<Locale, string> = { en: "English", fr: "French", ar: "Arabic" };

/**
 * Builds a grounded prompt from the same portfolio corpus used by the local
 * twin. The proof/answer is produced server-side so a client cannot inject
 * fake facts; the LLM only rephrases verified material for spoken delivery.
 */
export function buildGroundedPrompt(locale: Locale, question: string): LlmPrompt {
  const local = buildInterviewAnswer(locale, question);
  const query = toRetrievalQuery(locale, question);
  const extra = retrieve(query, 2)
    .map((s) => `${s.title}: ${s.snippet}`)
    .join(" ");
  const lines: string[] = [`PROOF: ${local.text}`];
  if (extra) lines.push(`More context: ${extra}`);
  if (local.sources.length > 0) lines.push(`Sources: ${local.sources.map((s) => s.title).join(", ")}`);
  return {
    system: `${SYSTEM[locale]}\n${RULES[locale]}`,
    user: `Language: ${LANG_LABEL[locale]}\nREFERENCE:\n${lines.join("\n")}\n\nRECRUITER QUESTION: ${question}`,
  };
}

export type LlmEngineName = "gemini" | "pollinations" | "local";

/** Which free providers are configured. Never throws in edge runtimes. */
export function configuredLlmProvider(): "gemini" | "pollinations" | "none" {
  if (process.env.LLM_DISABLED === "true" || process.env.LLM_PROVIDER === "off") return "none";
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.LLM_PROVIDER === "gemini") return "none";
  return "pollinations";
}

export type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
};

export type OpenAiChatResponse = {
  choices?: { message?: { content?: string } }[];
};
