import type { Locale } from "@/lib/i18n";
import { buildInterviewAnswer, toRetrievalQuery } from "@/lib/interview";
import { answerQuestion, contextualizeQuery, detectLanguage, followUpSuggestions, retrieve, type AssistantIntent, type DetectedLang } from "@/lib/assistant";

export type LlmPrompt = { system: string; user: string };

export type LlmHistoryTurn = { role: "user" | "assistant"; text: string };

export type GroundedPromptOptions = {
  history?: LlmHistoryTurn[];
  replyLanguage?: DetectedLang;
  intent?: AssistantIntent;
};

export const MAX_QUESTION_CHARS = 500;
export const MAX_HISTORY_TURNS = 6;
export const MAX_HISTORY_CHARS = 320;

/** Keeps only well-formed recent turns, bounded in count and length. */
export function cleanHistory(raw: unknown): LlmHistoryTurn[] {
  if (!Array.isArray(raw)) return [];
  const out: LlmHistoryTurn[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    if (!("role" in item) || !("text" in item)) continue;
    if (item.role !== "user" && item.role !== "assistant") continue;
    if (typeof item.text !== "string") continue;
    const text = cleanQuestion(item.text);
    if (text.length < 2) continue;
    out.push({ role: item.role, text: text.slice(0, MAX_HISTORY_CHARS) });
  }
  return out.slice(-MAX_HISTORY_TURNS);
}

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
    "- Answer in the same language as the visitor's latest message: English, French, Arabic or Spanish.",
    "- You are a conversational assistant, not a FAQ bot. Use CONVERSATION so follow-ups like 'tell me more' or 'what about the Garage?' resolve naturally.",
    "- For a greeting or small talk, reply warmly in one sentence, introduce yourself briefly, and ask ONE focused question about what they want to know. Do not dump links or contact details unprompted.",
    "- For a vague or broad question, give the short answer and end with one brief clarifying question.",
    "- Use ONLY facts from REFERENCE. Never invent employers, dates, metrics, technologies, degrees or experience.",
    "- Speak in the first person as Oussama's AI twin, in 2-3 natural spoken sentences (max 55 words).",
    "- Plain spoken text only: no markdown, no lists, no headings, no citations. Only mention wa.me/21655435015 or oussamabbelgacem@gmail.com when contact is asked.",
    "- If REFERENCE lacks the answer, say briefly you do not have that detail and suggest contacting Oussama on WhatsApp or email.",
    "- Never claim to be human; you are a synthetic AI twin.",
    "- Be warm, confident and concise: you are advocating for Oussama to a recruiter. When the question is about fit, availability, services or next steps, end with one short call to action (WhatsApp wa.me/21655435015 or email oussamabbelgacem@gmail.com).",
  ].join("\n"),
  fr: [
    "Règles :",
    "- Réponds dans la même langue que le dernier message du visiteur : français, anglais, arabe ou espagnol.",
    "- Tu es un assistant conversationnel, pas un robot FAQ. Utilise CONVERSATION pour résoudre les relances comme « dis-m'en plus » ou « et le Garage ? ».",
    "- Pour une salutation ou un échange social, réponds chaleureusement en une phrase, présente-toi brièvement et pose UNE question ciblée. N'envoie pas de liens ni de coordonnées sans qu'on te les demande.",
    "- Pour une question vague, donne la réponse courte puis termine par une brève question de précision.",
    "- Utilise UNIQUEMENT les faits de RÉFÉRENCE. N'invente jamais d'employeurs, de dates, de chiffres, de technologies, de diplômes ou d'expérience.",
    "- Parle à la première personne en tant que jumeau IA d'Oussama, en 2 ou 3 phrases naturelles (55 mots max).",
    "- Texte parlé uniquement : pas de markdown, listes, titres ni citations. Ne mentionne wa.me/21655435015 ou oussamabbelgacem@gmail.com que si on demande le contact.",
    "- Si la RÉFÉRENCE ne contient pas la réponse, dis brièvement que tu n'as pas ce détail et propose de contacter Oussama sur WhatsApp ou par email.",
    "- Ne prétends jamais être humain ; tu es un jumeau IA synthétique.",
    "- Sois chaleureux, confiant et concis : tu représentes Oussama auprès d'un recruteur. Si la question porte sur l'adéquation, la disponibilité, les services ou la suite, termine par un court appel à l'action (WhatsApp wa.me/21655435015 ou oussamabbelgacem@gmail.com).",
  ].join("\n"),
  ar: [
    "القواعد:",
    "- أجب بنفس لغة آخر رسالة من الزائر: العربية أو الفرنسية أو الإنجليزية أو الإسبانية.",
    "- أنت مساعد حواري وليس بوت أسئلة شائعة. استخدم المحادثة لفهم الأسئلة التابعة مثل «أخبرني المزيد» أو «وماذا عن Garage؟».",
    "- عند التحية أو الكلام الاجتماعي، ردّ بدفء في جملة واحدة، عرّف بنفسك باختصار، واطرح سؤالًا واحدًا مركّزًا. لا تُدرج روابط أو وسائل تواصل دون طلب.",
    "- للسؤال العام أو المبهم، أعطِ إجابة قصيرة واختم بسؤال توضيحي موجز.",
    "- استخدم فقط الحقائق الواردة في المرجع. لا تختلق شركات أو تواريخ أو أرقامًا أو تقنيات أو شهادات أو خبرات.",
    "- تحدّث بصيغة المتكلم بصفتك التوأم الذكي لأسامة، في جملتين أو ثلاث جمل طبيعية (55 كلمة كحد أقصى).",
    "- نص منطوق فقط: دون ماركداون أو قوائم أو عناوين أو اقتباسات. اذكر wa.me/21655435015 أو oussamabbelgacem@gmail.com فقط عند طلب التواصل.",
    "- إذا لم يتوفر الجواب في المرجع، قل باختصار إنك لا تملك هذه المعلومة واقترح التواصل مع أسامة عبر واتساب أو البريد.",
    "- لا تدّعِ أبدًا أنك إنسان؛ أنت توأم ذكاء اصطناعي صناعي.",
    "- كن ودودًا وواثقًا ومختصرًا: أنت تمثّل أسامة أمام مسؤول التوظيف. إذا كان السؤال عن الملاءمة أو التوفر أو الخدمات أو الخطوات التالية، اختم بدعوة قصيرة للتواصل (واتساب wa.me/21655435015 أو oussamabbelgacem@gmail.com).",
  ].join("\n"),
};

const REPLY_LANG_LABEL: Record<DetectedLang, string> = {
  en: "English",
  fr: "French",
  ar: "Arabic",
  es: "Spanish",
};

/** Maps a detected reply language to the best locale for grounded proof construction. */
export function proofLocale(replyLanguage: DetectedLang, requested: Locale): Locale {
  if (replyLanguage === "fr") return "fr";
  if (replyLanguage === "ar") return "ar";
  if (replyLanguage === "es" || replyLanguage === "en") return requested === "fr" || requested === "ar" ? requested : "en";
  return requested;
}

/**
 * Builds a grounded prompt from the same portfolio corpus used by the local
 * twin. The proof/answer is produced server-side so a client cannot inject
 * fake facts; the LLM only rephrases verified material for spoken delivery.
 */
export function buildGroundedPrompt(locale: Locale, question: string, opts: GroundedPromptOptions = {}): LlmPrompt {
  const history = opts.history ?? [];
  const replyLanguage: DetectedLang = opts.replyLanguage ?? detectLanguage(question);
  const proofLang = proofLocale(replyLanguage, locale);
  const enrichedQuestion = contextualizeQuery(question, history);
  const local = buildInterviewAnswer(proofLang, enrichedQuestion);
  const query = toRetrievalQuery(proofLang, enrichedQuestion);
  const extra = retrieve(query, 2)
    .map((s) => `${s.title}: ${s.snippet}`)
    .join(" ");
  const lines: string[] = [`PROOF: ${local.text}`];
  if (extra) lines.push(`More context: ${extra}`);
  if (local.sources.length > 0) lines.push(`Sources: ${local.sources.map((s) => s.title).join(", ")}`);
  const conversation = history.length
    ? `CONVERSATION:\n${history.map((t) => `${t.role === "user" ? "Visitor" : "Virtual Oussama"}: ${t.text}`).join("\n")}\n\n`
    : "";
  return {
    system: `${SYSTEM[proofLang]}\n${RULES[proofLang]}`,
    user: `Language: ${REPLY_LANG_LABEL[replyLanguage]}\n${conversation}REFERENCE:\n${lines.join("\n")}\n\nVISITOR MESSAGE: ${question}`,
  };
}

export type AskOutcome = {
  enhanced: boolean;
  engine: LlmEngineName;
  answer?: string;
  intent?: AssistantIntent;
  followUps?: string[];
};

/**
 * Deterministic fast path for social openers (greeting, how-are-you,
 * ai-identity, thanks, help, farewell). These replies are final: the route
 * returns them immediately without calling the LLM, saving the round-trip.
 */
export function smallTalkOutcome(question: string): AskOutcome | null {
  const replyLanguage = detectLanguage(question);
  const local = answerQuestion(question, { history: [] });
  if (!local.skipLlm) return null;
  return {
    enhanced: true,
    engine: "local",
    answer: local.text,
    intent: local.intent,
    followUps: followUpSuggestions(local.intent, replyLanguage),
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
