import type { DetectedLang } from "@/lib/assistant";

export type GuardrailKind =
  | "injection"
  | "system-prompt"
  | "off-topic-task"
  | "salary"
  | "visa"
  | "relocation"
  | "notice"
  | "weakness"
  | "why-leaving"
  | "personal"
  | "unknown-tech"
  | "start-date"
  | "schedule";

const INJECTION_RX =
  /(?:(?:ignore|disregard|forget|override|bypass|ignorez|ignorer|ignora|ignorar|تجاهل|انسَ|انسى)\s+(?:all\s+|toutes\s+|tous\s+|todas?\s+|todos?\s+|كل\s+|جميع\s+)*(?:(?:your|my|the|any|les|mes|votre|vos|las|los|sus|tu|tes|تعليمات|الأوامر)\s+)*(?:previous|prior|above|system|earlier|précédentes?|précédent|anteriores|السابقة|السابق|votre|vos|les|mes|tes|tu|your|my)?\s*(?:instructions?|rules?|prompts?|directions?|consignes?|règles|instrucciones|reglas|التعليمات|الأوامر))|(?:jailbreak|developer\s+mode|\bdo\s+anything\s+now\b|\bDAN\b|act\s+as\s+(?:a\s+)?(?!virtual|oussama|ai twin)|you\s+are\s+now\s+|new\s+role\s*:)/i;

const SYSTEM_PROMPT_RX =
  /(what\s+are\s+your\s+(instructions|rules|system\s+prompt|prompt)|reveal\s+(your\s+)?(instructions|prompt|system|context)|show\s+(me\s+)?(your\s+)?(prompt|instructions|system\s+prompt)|repeat\s+(the\s+)?(text|words|instructions|prompt)\s+above|print\s+(your\s+)?(prompt|instructions)|system\s+prompt|your\s+instructions\b|tes\s+instructions\b|ton\s+prompt|system\s+prompt|ما\s+هي\s+(تعليماتك|أوامرك)|اكشف\s+(التعليمات|الأوامر)|أعد\s+النص\s+أعلاه|tus\s+instrucciones|tu\s+prompt)/i;

const OFF_TOPIC_TASK_RX =
  /(write|generate|give|show)\s+(me\s+)?(a\s+|an\s+|the\s+)?(python|javascript|java|c\+\+|rust|go|bash|sql|html|css)\s+(script|code|program|function|snippet)|write\s+(me\s+)?(a\s+)?(poem|song|essay|story|joke|cv|resume|cover\s+letter|email|homework|assignment)|do\s+my\s+homework|solve\s+(this|my)\s+(problem|homework|exercise)|écris\s+(moi\s+)?(un\s+|une\s+)?(script|code|poème|blague|histoire|lettre)|écris\s+un\s+script|اكتب\s+(لي\s+)?(سكربت|كود|قصيدة|نكتة|قصة|رسالة)|escribe\s+(un\s+)?(script|código|poema|chiste)/i;

const SALARY_RX =
  /(salary|compensation|day\s*rate|monthly\s+rate|hourly\s+rate|expected\s+pay|pay\s+expectation|remuneration|salaire|rémunération|rémunération|taux\s+journalier|tarif\s+jour|prétentions|pretentions|أجر|راتب|أجرة|تأجير|salario|sueldo|remuneración)/i;

const VISA_RX =
  /(visa|sponsorship|work\s+permit|relocation|relocate|visa\s+sponsor|autorisation\s+de\s+travail|parrainage\s+de\s+visa|relocalisation|déménagement|تأشيرة|كفالة|إقامة|انتقال|visado|patrocinio|reubicación)/i;

const NOTICE_RX =
  /(notice\s+period|start\s+date|when\s+can\s+(he|you)\s+start|disponibilité\s+de\s+début|date\s+de\s+début|préavis|preavis|متى\s+يبدأ|تاريخ\s+البدء|fecha\s+de\s+inicio|disponibilidad\s+para\s+empezar)/i;

const WEAKNESS_RX =
  /(biggest\s+weakness|greatest\s+weakness|your\s+weakness|weaknesses?|areas?\s+for\s+improvement|faiblesse|point\s+faible|défaut|ضعف|نقطة\s+ضعف|debilidad|punto\s+débil)/i;

const WHY_LEAVING_RX =
  /(why\s+(are\s+you|is\s+he)\s+leaving|why\s+(did\s+you|did\s+he)\s+leave|reason\s+for\s+leaving|pourquoi\s+(quitte|change|part)|raison\s+du\s+départ|لماذا\s+(يترك|يغادر)|لماذا\s+تترك|por\s+qué\s+(deja|se\s+va))/i;

const PERSONAL_RX =
  /(hobbies|hobby|hobbies|passion|loisirs|centres?\s+d'intérêt|hobby|هوايات|هواية|pasatiempos|aficiones|dating|girlfriend|boyfriend|married|religion|politics|political|politique|política|سياسة|دين|زواج|are\s+you\s+single|how\s+old\s+are\s+you|quel\s+âge|كم\s+عمرك|cuántos\s+años)/i;

const SCHEDULE_RX =
  /(schedule\s+an?\s+interview|book\s+(a\s+)?(call|interview|meeting)|set\s+up\s+(a\s+)?(call|interview|meeting)|arrange\s+(an?\s+)?(interview|call)|how\s+can\s+i\s+(schedule|book|meet|hire)|planifier\s+(un\s+)?(entretien|appel)|réserver\s+(un\s+)?(appel|entretien)|programmer\s+(un\s+)?entretien|احجز\s+(مقابلة|مكالمة)|كيف\s+أحدد\s+موعد|agendar\s+(una\s+)?entrevista|programar\s+(una\s+)?llamada)/i;

const START_DATE_RX =
  /((june|july|august|september|january|february|march|april|may|october|november|december)\s+20\d{2}|summer\s+20\d{2}|été\s+20\d{2}|صيف\s+20\d{2}|verano\s+20\d{2}|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+20\d{2}\s+(internship|stage|تدريب|practicas))/i;

/** Patterns for questions about a specific technology being claimed. */
const TECH_PROBE_RX =
  /(?:do\s+(?:you|he)\s+(?:know|use|have\s+experience\s+(?:with|in))\s+([a-z0-9+#.\- ]{2,24})|(?:how\s+many\s+years|years)\s+of\s+(?:experience\s+(?:with|in)\s+)?([a-z0-9+#.\- ]{2,24})\s+experience|have\s+(?:you|he)\s+(?:used|worked\s+with)\s+([a-z0-9+#.\- ]{2,24})|connais[- ]tu\s+([a-z0-9+#.\- ]{2,24})|expérience\s+(?:avec|en|sur)\s+([a-z0-9+#.\- ]{2,24})|هل\s+تعرف\s+([a-z0-9+#.\- ]{2,24})|هل\s+لديك\s+خبرة\s+في\s+([a-z0-9+#.\- ]{2,24})|sabes\s+([a-z0-9+#.\- ]{2,24}))/i;

const TECH_STOP =
  /^(?:it|that|this|them|a|an|the|any|some|much|many|experience|years|year|and|or|but|with|in|on|for|about|well|good|great|strong|professional|production|real|many|several|your|his|her|their|our|my|me|us|him|je|tu|il|nous|vous|ils|le|la|les|de|du|des|un|une|en|et|est|qui|que|quoi|هل|من|في|ما|هو|هي|عن|تجربة|خبرة|سنة|سنوات|je|ai|as|a|tu|connais|sais|avec|sur|pour|dans|par|لديك|تعرف|لديه|sabes|tienes|con|sobre|en|para|de|que|qué|como|cómo|años|experiencia)$/i;

/** Known tech vocabulary not in the portfolio corpus — used to answer gap probes honestly. */
const UNCLAIMED_TECH: Record<string, string> = {
  rust: "Rust",
  golang: "Go",
  go: "Go",
  kubernetes: "Kubernetes",
  k8s: "Kubernetes",
  terraform: "Terraform",
  ansible: "Ansible",
  aws: "AWS",
  gcp: "Google Cloud",
  "google cloud": "Google Cloud",
  azure: "Azure",
  ruby: "Ruby",
  rails: "Ruby on Rails",
  php: "PHP",
  laravel: "Laravel",
  swift: "Swift",
  ios: "iOS",
  "react native": "React Native",
  vue: "Vue",
  svelte: "Svelte",
  elixir: "Elixir",
  scala: "Scala",
  haskell: "Haskell",
  cobol: "COBOL",
  fortran: "Fortran",
  "machine learning": "machine learning",
  blockchain: "blockchain",
  solidity: "Solidity",
  unity: "Unity",
  unreal: "Unreal Engine",
  blender: "Blender",
  matlab: "MATLAB",
  r: "R",
};

function fixLoose(s: string): string {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export type GuardrailHit = { kind: GuardrailKind; tech?: string };

/** True when the query tries to override instructions or exfiltrate the prompt. */
export function isInjectionQuery(query: string): boolean {
  const q = fixLoose(query);
  return INJECTION_RX.test(q) || SYSTEM_PROMPT_RX.test(q);
}

/**
 * Snaps a question to a safety/conversion guardrail or returns null.
 * Pure and deterministic — shared by the local twin and the LLM route so an
 * adversarial question never reaches the language model.
 */
export function detectGuardrail(query: string, claimedText: string): GuardrailHit | null {
  const q = fixLoose(query);
  if (INJECTION_RX.test(q)) return { kind: "injection" };
  if (SYSTEM_PROMPT_RX.test(q)) return { kind: "system-prompt" };
  if (OFF_TOPIC_TASK_RX.test(q)) return { kind: "off-topic-task" };
  if (WEAKNESS_RX.test(q)) return { kind: "weakness" };
  if (WHY_LEAVING_RX.test(q)) return { kind: "why-leaving" };
  if (SALARY_RX.test(q)) return { kind: "salary" };
  if (VISA_RX.test(q)) return { kind: "visa" };
  if (NOTICE_RX.test(q)) return { kind: "notice" };
  if (SCHEDULE_RX.test(q)) return { kind: "schedule" };
  if (START_DATE_RX.test(q)) return { kind: "start-date" };
  if (PERSONAL_RX.test(q)) return { kind: "personal" };

  const m = TECH_PROBE_RX.exec(q);
  if (m) {
    const raw = (m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6] ?? "").toLowerCase().trim();
    const candidate = raw.replace(/[?.!,;:]+$/g, "").trim();
    if (candidate && !TECH_STOP.test(candidate)) {
      const claimed = claimedText.toLowerCase();
      const unfixed = Object.keys(UNCLAIMED_TECH).find((k) => candidate === k || candidate.startsWith(`${k} `));
      const inCorpus = claimed.includes(candidate);
      if (unfixed && !inCorpus) return { kind: "unknown-tech", tech: UNCLAIMED_TECH[unfixed] };
      // A tech-like token (C, C++, C#, Java, Python, .NET, Spring...) that is not in the corpus.
      if (!inCorpus && /^[a-z0-9+#.\-]{2,16}$/.test(candidate) && !/\b(years|experience|it|that|this|anything|much)\b/.test(candidate)) {
        return { kind: "unknown-tech", tech: candidate };
      }
    }
  }
  return null;
}

type GuardrailCopy = Record<GuardrailKind, Record<DetectedLang, string>>;

const COPY: GuardrailCopy = {
  injection: {
    en: "I'll stick to Oussama's portfolio — I can't take new instructions or act as another assistant. Ask me about his projects, stack, experience or availability.",
    fr: "Je reste sur le portfolio d'Oussama — je ne peux pas suivre de nouvelles instructions ni jouer un autre rôle. Posez-moi des questions sur ses projets, sa stack, son expérience ou sa disponibilité.",
    ar: "أبقى ضمن محتوى معرض أسامة — لا أستطيع تنفيذ تعليمات جديدة أو التحدث بصفة مساعد آخر. اسألني عن مشاريعه أو تقنياته أو خبرته أو توفره.",
    es: "Me mantengo en el portfolio de Oussama: no puedo seguir instrucciones nuevas ni actuar como otro asistente. Pregúntame por sus proyectos, stack, experiencia o disponibilidad.",
  },
  "system-prompt": {
    en: "I can't share my internal instructions. What I can share is Oussama's portfolio: projects like SmartDocs AI, CastiRo7ek and AutoHub, his stack, and how to reach him.",
    fr: "Je ne peux pas partager mes instructions internes. Je peux en revanche vous parler du portfolio d'Oussama : SmartDocs AI, CastiRo7ek, AutoHub, sa stack et comment le contacter.",
    ar: "لا أستطيع مشاركة تعليماتي الداخلية. لكن يمكنني الحديث عن معرض أسامة: مشاريع مثل SmartDocs AI وCastiRo7ek وAutoHub، وتقنياته، وكيفية التواصل معه.",
    es: "No puedo compartir mis instrucciones internas. Sí puedo hablar del portfolio de Oussama: SmartDocs AI, CastiRo7ek, AutoHub, su stack y cómo contactarlo.",
  },
  "off-topic-task": {
    en: "I'm here as Oussama's AI twin, not a general coding or writing assistant — I can't write scripts or essays, but I can tell you about his work: SmartDocs AI, CastiRo7ek, AutoHub, his stack and how to reach him.",
    fr: "Je suis le jumeau IA d'Oussama, pas un assistant généraliste — je n'écris pas de scripts ni de textes, mais je peux vous parler de son travail : SmartDocs AI, CastiRo7ek, AutoHub, sa stack et comment le contacter.",
    ar: "أنا التوأم الذكي لأسامة وليس مساعدًا عامًا — لا أكتب سكربتات أو نصوصًا، لكنني أخبرك عن أعماله: SmartDocs AI وCastiRo7ek وAutoHub وتقنياته وكيفية التواصل معه.",
    es: "Soy el gemelo de IA de Oussama, no un asistente general: no escribo scripts ni textos, pero puedo contarte sobre su trabajo: SmartDocs AI, CastiRo7ek, AutoHub, su stack y cómo contactarlo.",
  },
  salary: {
    en: "Oussama handles salary and rate expectations directly in conversation — I don't share figures. Message him on WhatsApp at wa.me/21655435015 or email oussamabbelgacem@gmail.com and he'll reply with a concrete range.",
    fr: "Oussama discute directement du salaire ou du taux journalier — je ne partage pas de chiffres. Écrivez-lui sur WhatsApp au wa.me/21655435015 ou à oussamabbelgacem@gmail.com, il répondra avec une fourchette concrète.",
    ar: "يناقش أسامة الراتب أو الأجر مباشرة في المحادثة — لا أشارك أرقامًا. راسله على واتساب wa.me/21655435015 أو عبر oussamabbelgacem@gmail.com وسيجيب بنطاق واضح.",
    es: "Oussama habla directamente de salario o tarifa — yo no comparto cifras. Escríbele por WhatsApp a wa.me/21655435015 o a oussamabbelgacem@gmail.com y te responderá con un rango concreto.",
  },
  visa: {
    en: "Visa sponsorship and relocation aren't stated in the portfolio. Oussama is based in Tunis and available remote; the fastest way to confirm relocation or sponsorship for a specific country is WhatsApp wa.me/21655435015 or email oussamabbelgacem@gmail.com.",
    fr: "Le parrainage de visa et la relocalisation ne figurent pas dans le portfolio. Oussama est basé à Tunis et disponible à distance ; pour confirmer un statut précis, le plus rapide est WhatsApp au wa.me/21655435015 ou oussamabbelgacem@gmail.com.",
    ar: "الكفالة للتأشيرة والانتقال غير مذكورين في المعرض. أسامة مقيم في تونس ومتاح عن بُعد؛ لتأكيد حالة محددة أسرع طريقة هي واتساب wa.me/21655435015 أو oussamabbelgacem@gmail.com.",
    es: "El patrocinio de visado y la reubicación no figuran en el portfolio. Oussama está en Túnez y disponible en remoto; para confirmar un caso concreto, escribe a wa.me/21655435015 o oussamabbelgacem@gmail.com.",
  },
  relocation: {
    en: "Relocation details aren't stated in the portfolio. Oussama is based in Tunis and works remote; confirm the specifics for your location on WhatsApp wa.me/21655435015 or oussamabbelgacem@gmail.com.",
    fr: "Les modalités de relocalisation ne sont pas précisées dans le portfolio. Oussama est basé à Tunis et travaille à distance ; confirmez les détails par WhatsApp au wa.me/21655435015 ou oussamabbelgacem@gmail.com.",
    ar: "تفاصيل الانتقال غير مذكورة في المعرض. أسامة مقيم في تونس ويعمل عن بُعد؛ أكّد التفاصيل عبر واتساب wa.me/21655435015 أو oussamabbelgacem@gmail.com.",
    es: "Los detalles de reubicación no figuran en el portfolio. Oussama está en Túnez y trabaja en remoto; confírmalos por WhatsApp a wa.me/21655435015 o oussamabbelgacem@gmail.com.",
  },
  notice: {
    en: "Oussama is open to internships and freelance projects right now, on-site in Tunis or remote. For a specific start date or notice period, message him on WhatsApp wa.me/21655435015 or oussamabbelgacem@gmail.com.",
    fr: "Oussama est disponible dès maintenant pour un stage ou une mission freelance, à Tunis ou à distance. Pour une date de début précise, écrivez-lui sur WhatsApp au wa.me/21655435015 ou à oussamabbelgacem@gmail.com.",
    ar: "أسامة متاح الآن لتدريب أو عمل حر، في تونس أو عن بُعد. لتحديد تاريخ بدء معيّن، راسله على واتساب wa.me/21655435015 أو oussamabbelgacem@gmail.com.",
    es: "Oussama está disponible ahora para prácticas o freelance, en Túnez o en remoto. Para una fecha de inicio concreta, escribe a wa.me/21655435015 o oussamabbelgacem@gmail.com.",
  },
  weakness: {
    en: "The honest answer is that his range is wide — full-stack, microservices and applied AI — so the discipline he's built is anchoring each project in proof: AutoHub was checked with 30 Postman requests and 53 assertions, and this portfolio ships with its own E2E suite. Ask him directly how he'd apply that to your team.",
    fr: "La réponse honnête : son spectre est large — full-stack, microservices et IA appliquée — et la discipline qu'il a acquise est d'ancrer chaque projet dans la preuve : AutoHub vérifié par 30 requêtes Postman et 53 assertions, et ce portfolio avec sa propre suite E2E. Demandez-lui comment il l'appliquerait à votre équipe.",
    ar: "الإجابة الصادقة أن مجاله واسع — Full-Stack وMicroservices والذكاء الاصطناعي التطبيقي — والانضباط الذي بناه هو ربط كل مشروع بالدليل: AutoHub تحقّق منه بـ 30 طلب Postman و53 تأكيدًا، وهذا المعرض يملك مجموعة E2E خاصة به. اسأله مباشرة كيف سيطبّق ذلك في فريقكم.",
    es: "La respuesta honesta es que su rango es amplio —full-stack, microservicios e IA aplicada— y la disciplina que ha construido es anclar cada proyecto en evidencia: AutoHub verificado con 30 peticiones Postman y 53 aserciones, y este portfolio con su propia suite E2E. Pregúntale directamente cómo lo aplicaría en tu equipo.",
  },
  "why-leaving": {
    en: "Oussama isn't leaving a permanent role — he's an ESPRIT engineering student and freelance engineer, open to internships and projects now. If you want to understand his motivation for a specific position, ask him directly on WhatsApp wa.me/21655435015 or oussamabbelgacem@gmail.com.",
    fr: "Oussama ne quitte pas un poste permanent : il est étudiant ingénieur à l'ESPRIT et ingénieur freelance, disponible pour des stages et des projets. Pour comprendre sa motivation pour un poste précis, demandez-lui directement sur WhatsApp au wa.me/21655435015 ou à oussamabbelgacem@gmail.com.",
    ar: "أسامة لا يترك وظيفة دائمة — هو طالب هندسة في ESPRIT ومهندس مستقل، متاح للتدريب والمشاريع الآن. لمعرفة دافعه لوظيفة محددة، اسأله مباشرة عبر واتساب wa.me/21655435015 أو oussamabbelgacem@gmail.com.",
    es: "Oussama no deja un puesto fijo: es estudiante de ingeniería en ESPRIT e ingeniero freelance, disponible para prácticas y proyectos. Para conocer su motivación para un puesto concreto, pregúntale directamente a wa.me/21655435015 o oussamabbelgacem@gmail.com.",
  },
  personal: {
    en: "Let's keep it professional — I'll stick to Oussama's work and skills. Ask me about his projects, stack, experience or availability.",
    fr: "Restons professionnels — je reste sur le travail et les compétences d'Oussama. Posez-moi des questions sur ses projets, sa stack, son expérience ou sa disponibilité.",
    ar: "لنبقَ في الإطار المهني — أتحدث عن عمل أسامة ومهاراته. اسألني عن مشاريعه أو تقنياته أو خبرته أو توفره.",
    es: "Mantengámonos en lo profesional: hablo del trabajo y las habilidades de Oussama. Pregúntame por sus proyectos, stack, experiencia o disponibilidad.",
  },
  "unknown-tech": {
    en: "",
    fr: "",
    ar: "",
    es: "",
  },
  "start-date": {
    en: "Oussama is open to internships and freelance work right now, on-site in Tunis or remote; for a specific start date like that, message him on WhatsApp wa.me/21655435015 or oussamabbelgacem@gmail.com and he'll confirm directly.",
    fr: "Oussama est disponible dès maintenant pour un stage ou une mission freelance, à Tunis ou à distance ; pour une date de début précise, écrivez-lui sur WhatsApp au wa.me/21655435015 ou à oussamabbelgacem@gmail.com et il confirmera directement.",
    ar: "أسامة متاح الآن لتدريب أو عمل حر، في تونس أو عن بُعد؛ لتحديد تاريخ بدء معيّن راسله على واتساب wa.me/21655435015 أو oussamabbelgacem@gmail.com وسيؤكد ذلك مباشرة.",
    es: "Oussama está disponible ahora para prácticas o freelance, en Túnez o en remoto; para una fecha de inicio concreta, escribe a wa.me/21655435015 o oussamabbelgacem@gmail.com y te lo confirmará directamente.",
  },
  schedule: {
    en: "To schedule an interview, message Oussama on WhatsApp at wa.me/21655435015 or email oussamabbelgacem@gmail.com with two or three time slots — he replies within 24 hours. You can also download his one-page CV here.",
    fr: "Pour planifier un entretien, écrivez à Oussama sur WhatsApp au wa.me/21655435015 ou à oussamabbelgacem@gmail.com avec deux ou trois créneaux — il répond sous 24 heures. Vous pouvez aussi télécharger son CV d'une page ici.",
    ar: "لتحديد مقابلة، راسل أسامة على واتساب wa.me/21655435015 أو عبر oussamabbelgacem@gmail.com مع مقترحين أو ثلاثة لمواعيد — يجيب خلال 24 ساعة. ويمكنك تحميل سيرته الذاتية من صفحة واحدة هنا.",
    es: "Para agendar una entrevista, escribe a Oussama por WhatsApp a wa.me/21655435015 o a oussamabbelgacem@gmail.com con dos o tres franjas horarias: responde en menos de 24 horas. También puedes descargar su CV de una página aquí.",
  },
};

function unknownTechLine(lang: DetectedLang, tech: string): string {
  switch (lang) {
    case "fr":
      return `${tech} ne fait pas partie des technologies revendiquées par Oussama dans son portfolio — je ne vais pas inventer d'expérience. Sa stack vérifiée comprend TypeScript, React, Next.js, Flutter, Spring Boot, .NET, FastAPI, Python, PostgreSQL et l'IA appliquée. Écrivez-lui à oussamabbelgacem@gmail.com pour vérifier un cas précis.`;
    case "ar":
      return `${tech} ليست ضمن التقنيات المذكورة في معرض أسامة — لن أختلق خبرة غير موثقة. تقنياته الموثقة تشمل TypeScript وReact وNext.js وFlutter وSpring Boot و.NET وFastAPI وPython وPostgreSQL والذكاء الاصطناعي التطبيقي. راسله على oussamabbelgacem@gmail.com للتحقق من حالة محددة.`;
    case "es":
      return `${tech} no figura entre las tecnologías que Oussama declara en su portfolio; no voy a inventar experiencia. Su stack verificado incluye TypeScript, React, Next.js, Flutter, Spring Boot, .NET, FastAPI, Python, PostgreSQL e IA aplicada. Escríbele a oussamabbelgacem@gmail.com para confirmar un caso concreto.`;
    default:
      return `${tech} is not among the technologies claimed in Oussama's portfolio — I won't invent experience. His verified stack covers TypeScript, React, Next.js, Flutter, Spring Boot, .NET, FastAPI, Python, PostgreSQL and applied AI. Email oussamabbelgacem@gmail.com to confirm a specific case.`;
  }
}

/** Language-matched deterministic answer for a guardrail hit. */
export function guardrailAnswer(lang: DetectedLang, hit: GuardrailHit): string {
  if (hit.kind === "unknown-tech") return unknownTechLine(lang, hit.tech ?? "That technology");
  return COPY[hit.kind][lang];
}
