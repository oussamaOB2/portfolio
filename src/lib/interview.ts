import {
  answerQuestion,
  contextualizeQuery,
  retrieve,
  type AssistantAnswer,
  type AssistantContext,
  type CitedSource,
} from "@/lib/assistant";
import { getDict, t } from "@/data/i18n";
import type { Locale } from "@/lib/i18n";
import { projects } from "@/data/portfolio";
import { claimedPortfolioText } from "@/lib/assistant";
import { detectGuardrail, guardrailAnswer } from "@/lib/guardrails";
import { detectLanguage, detectSocialIntent, socialReplyLine } from "@/lib/assistant";

export type InterviewQuestion = { id: string; question: string };

/**
 * Curated recruiter starters per language. Each maps to a grounded answer in
 * the exact same facts as the on-page portfolio and the AI twin corpus.
 */
export const interviewStarters: Record<Locale, InterviewQuestion[]> = {
  en: [
    { id: "intro", question: "Tell me about yourself in 30 seconds." },
    { id: "smartdocs", question: "What did you build for SmartDocs AI?" },
    { id: "agents", question: "How do you configure and evaluate AI agents?" },
    { id: "experience", question: "Walk me through your experience and internships." },
    { id: "availability", question: "Are you available for an internship?" },
    { id: "stack", question: "What is your strongest technical stack?" },
  ],
  fr: [
    { id: "intro", question: "Présentez-vous en 30 secondes." },
    { id: "smartdocs", question: "Qu'avez-vous construit pour SmartDocs AI ?" },
    { id: "agents", question: "Comment configurez-vous et évaluez-vous les agents IA ?" },
    { id: "experience", question: "Résumez votre expérience et vos stages." },
    { id: "availability", question: "Êtes-vous disponible pour un stage ?" },
    { id: "stack", question: "Quelle est votre stack technique la plus forte ?" },
  ],
  ar: [
    { id: "intro", question: "عرّفني بنفسك في 30 ثانية." },
    { id: "smartdocs", question: "ماذا بنيت في مشروع SmartDocs AI؟" },
    { id: "agents", question: "كيف تُعدّ وتقيّم وكلاء الذكاء الاصطناعي؟" },
    { id: "experience", question: "لخّص خبرتك وتدريباتك." },
    { id: "availability", question: "هل أنت متاح لتدريب؟" },
    { id: "stack", question: "ما أقوى تقنياتك؟" },
  ],
};

const PROJECT_LINES: Record<string, Record<Locale, string>> = {
  "smartdocs-ai": {
    en: "SmartDocs AI (Legalyz, summer 2025) is a six-layer document-intelligence platform: PDF and image ingestion with OCR fallback, two-stage classification, entity extraction (dates, amounts, tax IDs, organisations, people), and cited RAG Q&A. It degrades gracefully so it keeps working offline without an LLM or network.",
    fr: "SmartDocs AI (Legalyz, été 2025) est une plateforme d'intelligence documentaire à six couches : ingestion PDF/image avec OCR de secours, classification en deux étapes, extraction d'entités (dates, montants, identifiants fiscaux, organisations, personnes) et questions-réponses RAG avec citations. Chaque couche dégrade proprement pour fonctionner hors ligne sans LLM ni réseau.",
    ar: "SmartDocs AI (Legalyz، صيف 2025) منصة ذكاء مستندات من ست طبقات: استيراد PDF والصور مع OCR احتياطي، تصنيف على مرحلتين، استخراج الكيانات (التواريخ، المبالغ، المعرفات الجبائية، المؤسسات، الأشخاص)، وأسئلة وأجوبة RAG مع استشهادات. تعمل تدريجيًا بلا إنترنت أو LLM.",
  },
  castiro7ek: {
    en: "CastiRo7ek is a live casting platform delivered as a 1.5-month freelance project: a bilingual FR/AR Flutter app with a three-phase profile wizard and on-device ML Kit checks, an ASP.NET Core .NET 10 + PostgreSQL API, and Next.js portals for recruiters and admins.",
    fr: "CastiRo7ek est une plateforme de casting en production livrée en 1,5 mois en freelance : une application Flutter bilingue FR/AR avec parcours de profil en trois phases et contrôles ML Kit sur l'appareil, une API ASP.NET Core .NET 10 + PostgreSQL, et des portails Next.js pour recruteurs et administrateurs.",
    ar: "CastiRo7ek منصة كاستينغ حية نُفّذت في شهر ونصف كعمل حر: تطبيق Flutter ثنائي اللغة (فرنسي/عربي) مع ملف شخصي على ثلاث مراحل وفحوصات ML Kit على الجهاز، وواجهة ASP.NET Core .NET 10 مع PostgreSQL، وبوابات Next.js للمسؤولين والمسؤولين عن التوظيف.",
  },
  autohub: {
    en: "AutoHub is an automotive marketplace on Spring Boot 3.5 and Spring Cloud 2025: Eureka service discovery, Spring Cloud Gateway, MySQL persistence, and a dedicated Garage microservice covering garages, services, opening hours, mechanics and qualifications, verified by 30 Postman requests and 53 assertions.",
    fr: "AutoHub est une place de marché automobile sur Spring Boot 3.5 et Spring Cloud 2025 : découverte Eureka, Spring Cloud Gateway, persistance MySQL et un microservice Garage dédié (garages, services, horaires, mécaniciens et qualifications), vérifié par 30 requêtes Postman et 53 assertions.",
    ar: "AutoHub سوق سيارات مبني على Spring Boot 3.5 و Spring Cloud 2025: اكتشاف الخدمات Eureka، بوابة Spring Cloud Gateway، تخزين MySQL، وخدمة Garage مصغّرة مخصصة (الكراجات، الخدمات، أوقات العمل، الميكانيكيون والمؤهلات)، مع تحقق عبر 30 طلب Postman و53 تأكيدًا.",
  },
  "english-connect-hub": {
    en: "English Connect Hub is a personal trilingual (EN/FR/AR) site built for an English teacher — not a client app: Vite, React, TypeScript and Tailwind with pre-rendered SEO pages, a WhatsApp call-to-action and Vercel deployment.",
    fr: "English Connect Hub est un site personnel trilingue (EN/FR/AR) conçu pour une professeure d'anglais — ce n'est pas une application client : Vite, React, TypeScript et Tailwind, pages SEO pré-rendues, bouton WhatsApp et déploiement Vercel.",
    ar: "English Connect Hub موقع شخصي ثلاثي اللغة (إنجليزي/فرنسي/عربي) لمعلمة إنجليزية — وليس تطبيق عميل: Vite و React و TypeScript و Tailwind، صفحات SEO مُهيأة مسبقًا، زر واتساب، ونشر على Vercel.",
  },
  "aml-ensemble-disease": {
    en: "The AML ensemble-learning study evaluates disease prediction across 16 clinical cohorts and 15 ensemble variants under one fair protocol, with SHAP explainability — built with Python, Scikit-learn, Pandas and Matplotlib.",
    fr: "L'étude d'ensemble learning AML évalue la prédiction de maladies sur 16 cohortes cliniques et 15 variantes d'ensemble avec un protocole unique et l'explicabilité SHAP — Python, Scikit-learn, Pandas et Matplotlib.",
    ar: "دراسة التعلم الجماعي AML تقيّم التنبؤ بالأمراض عبر 16 مجموعة سريرية و15 متغيرًا جماعيًا وفق بروتوكول موحّد مع قابلية التفسير SHAP — Python و Scikit-learn و Pandas و Matplotlib.",
  },
  "checkini-ai": {
    en: "CheckIni.AI is a multi-role medical follow-up platform with AI health scoring, appointment management and gamification, tested via Postman and tracked in Jira (Agile/Scrum), deployed with Docker — Symfony, JavaFX, Python ML and Tailwind CSS.",
    fr: "CheckIni.AI est une plateforme médicale multi-rôles avec scoring santé IA, gestion des rendez-vous et gamification, testée via Postman et suivie dans Jira (Agile/Scrum), déployée avec Docker — Symfony, JavaFX, Python ML et Tailwind CSS.",
    ar: "CheckIni.AI منصة متابعة طبية متعددة الأدوار مع تقييم صحي بالذكاء الاصطناعي وإدارة المواعيد والتلعيب، مُختبرة عبر Postman ومتابعة في Jira (Agile/Scrum) ومنشورة بـ Docker — Symfony و JavaFX و Python ML و Tailwind CSS.",
  },
  sitechecker: {
    en: "SiteChecker is the PFE project at MBM Society (Feb–May 2025, Mention Excellente): an automated website security and SEO audit platform with Selenium/Playwright functional and regression suites, Postman API tests, SQL Server checks and scored PDF reports.",
    fr: "SiteChecker est le projet PFE chez MBM Society (fév.–mai 2025, Mention Excellente) : plateforme d'audit automatisé sécurité et SEO avec suites Selenium/Playwright, tests API Postman, contrôles SQL Server et rapports PDF notés.",
    ar: "SiteChecker هو مشروع نهاية الدراسة في MBM Society (فيفري–ماي 2025، Mention Excellente): منصة تدقيق أمني وSEO آلية مع مجموعات Selenium/Playwright، اختبارات Postman، فحوصات SQL Server وتقارير PDF مُقيّمة.",
  },
  "conference-app": {
    en: "Conference App is an Angular 21 conference hub built from seven standalone components with RxJS state — a TypeScript/Angular frontend project.",
    fr: "Conference App est un hub de conférence Angular 21 construit à partir de sept composants standalone avec état RxJS — un projet front-end TypeScript/Angular.",
    ar: "Conference App هو مركز مؤتمرات بـ Angular 21 مبني من سبعة مكونات مستقلة مع إدارة الحالة عبر RxJS — مشروع واجهة TypeScript/Angular.",
  },
};

const PROJECT_KEYWORDS: Record<string, string[]> = {
  "smartdocs-ai": ["smartdocs", "rag", "document", "documentai", "ocr", "legalyz", "facture", "contrat", "مستند", "وثيقة", "ذكاء اصطناعي للمستندات"],
  castiro7ek: ["castiro", "casting", "cast", "talent", "flutter", "كاستينغ", "مواهب"],
  autohub: ["autohub", "garage", "microservice", "microservices", "microservice", "eureka", "spring cloud", "كراج", "خدمات مصغرة"],
  "english-connect-hub": ["english connect", "english-connect", "professeure", "professeur", "teacher", "anglais", "معلمة", "إنجليزية"],
  "aml-ensemble-disease": ["aml", "ensemble", "cohort", "disease", "maladie", "cancer", "صحة", "أمراض", "سريري"],
  "checkini-ai": ["checkini", "medical", "santé", "médecin", "طبي", "صحي"],
  sitechecker: ["sitechecker", "audit", "seo", "owasp", "pfe", "mbm", "تدقيق"],
  "conference-app": ["conference", "conférence", "angular", "مؤتمر"],
};

const FR_TO_EN: Record<string, string> = {
  "qui": "who profile",
  "présente": "profile",
  "presente": "profile",
  "présentation": "profile",
  "presentation": "profile",
  "toi": "profile",
  "vous": "profile",
  "parle": "profile",
  "fais": "profile",
  "faites": "profile",
  "parcours": "experience",
  "profil": "profile",
  projet: "project",
  projets: "project",
  expérience: "experience",
  experiences: "experience",
  stage: "internship",
  stages: "internship",
  compétence: "skill",
  compétences: "skill",
  disponible: "available freelance",
  disponibilité: "available freelance",
  contact: "contact",
  recruter: "hire",
  embauche: "hire",
  agent: "AI agent MCP evals",
  agents: "AI agent MCP evals",
  document: "document AI RAG",
  documents: "document AI RAG",
  équipe: "team",
  architecture: "architecture",
  microservice: "microservices",
  microservices: "microservices",
};

const AR_TO_EN: Record<string, string> = {
  مشروع: "project",
  مشاريع: "project",
  خبرة: "experience",
  تجربة: "experience",
  تدريب: "internship",
  مهارة: "skill",
  مهارات: "skill",
  متاح: "available freelance",
  توفر: "available freelance",
  تواصل: "contact",
  وكيل: "AI agent MCP evals",
  وكلاء: "AI agent MCP evals",
  مستند: "document AI RAG",
  مستندات: "document AI RAG",
  وثيقة: "document AI RAG",
  خلفية: "backend",
  واجهة: "frontend",
};

function normalize(value: string): string {
  const hasArabic = /[\u0600-\u06ff]/.test(value);
  let out = value.toLowerCase();
  if (!hasArabic) {
    out = out.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  return out
    .replace(/[^\p{L}\p{N}+#.\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Builds an English retrieval query from a French or Arabic question. */
export function toRetrievalQuery(lang: Locale, query: string): string {
  if (lang === "en") return query;
  const norm = normalize(query);
  const map = lang === "fr" ? FR_TO_EN : AR_TO_EN;
  const additions = new Set<string>();
  for (const [key, value] of Object.entries(map)) {
    if (norm.includes(normalize(key))) additions.add(value);
  }
  const words = norm
    .split(" ")
    .map((w) => map[w] ?? w)
    .filter((w) => w.length > 1);
  return `${words.join(" ")} ${Array.from(additions).join(" ")}`.trim() || query;
}

function matchProject(query: string, base: AssistantAnswer): string | null {
  const norm = normalize(query);
  for (const [slug, words] of Object.entries(PROJECT_KEYWORDS)) {
    if (words.some((w) => norm.includes(normalize(w)))) return slug;
  }
  const source = base.sources.find((s) => s.id.startsWith("project-"));
  if (source) return source.id.replace("project-", "");
  return null;
}

function sourcesFor(slug: string, fallback: CitedSource[]): CitedSource[] {
  const project = projects.find((p) => p.slug === slug);
  if (!project) return fallback;
  const hits = retrieve(`${project.title} ${project.tagline} ${project.stack.join(" ")}`, 2);
  return hits.length > 0 ? hits : fallback;
}

function localizedExperience(lang: Locale): string {
  switch (lang) {
    case "fr":
      return "Expérience : CastiRo7ek, ingénieur Full-Stack freelance (1,5 mois) ; Legalyz, stagiaire ingénieur IA sur SmartDocs AI (été 2025, 1,5 mois) ; MBM Society, stagiaire QA automation PFE (fév.–mai 2025, Mention Excellente) ; Ooredoo Tunisie, stagiaire IT (juin 2024) ; et depuis 2025, conception et opération d'agents IA (skills, AGENTS.md, routage de modèles, garde-fous, evals, observabilité).";
    case "ar":
      return "الخبرة: CastiRo7ek كمهندس Full-Stack مستقل (شهر ونصف)؛ Legalyz كمتدرب مهندس ذكاء اصطناعي على SmartDocs AI (صيف 2025، شهر ونصف)؛ MBM Society كمتدرب أتمتة QA لنهاية الدراسة (فيفري–ماي 2025، Mention Excellente)؛ Ooredoo تونس كمتدرب IT (جوان 2024)؛ ومنذ 2025 إعداد وتشغيل وكلاء ذكاء اصطناعي (مهارات، AGENTS.md، توجيه النماذج، ضوابط، تقييمات ومراقبة).";
    default:
      return "Experience: CastiRo7ek, freelance full-stack engineer (1.5 months); Legalyz, AI software engineering intern on SmartDocs AI (summer 2025, 1.5 months); MBM Society, QA automation intern for the PFE (Feb–May 2025, Mention Excellente); Ooredoo Tunisia, IT intern (June 2024); and since 2025, configuring and operating AI agents (skills, AGENTS.md, model routing, guardrails, evals, observability).";
  }
}

function localizedSkills(lang: Locale): string {
  switch (lang) {
    case "fr":
      return "Stack principale : TypeScript, React, Next.js, Tailwind CSS et Flutter ; Spring Boot/Cloud, .NET/C#, FastAPI et Python côté backend ; PostgreSQL, MySQL, SQL Server et SQLite ; PyTorch, Transformers, RAG, QLoRA et Scikit-learn pour l'IA ; Docker, GitHub Actions, Vercel, Playwright, Selenium, Postman, Kafka, Spark et Airflow pour DevOps/QA.";
    case "ar":
      return "أقوى التقنيات: TypeScript و React و Next.js و Tailwind CSS و Flutter؛ Spring Boot/Cloud و .NET/C# و FastAPI و Python للخلفية؛ PostgreSQL و MySQL و SQL Server و SQLite؛ PyTorch و Transformers و RAG و QLoRA و Scikit-learn للذكاء الاصطناعي؛ Docker و GitHub Actions و Vercel و Playwright و Selenium و Postman و Kafka و Spark و Airflow لـ DevOps/QA.";
    default:
      return "Core stack: TypeScript, React, Next.js, Tailwind CSS and Flutter; Spring Boot/Cloud, .NET/C#, FastAPI and Python on the backend; PostgreSQL, MySQL, SQL Server and SQLite; PyTorch, Transformers, RAG, QLoRA and Scikit-learn for AI; Docker, GitHub Actions, Vercel, Playwright, Selenium, Postman, Kafka, Spark and Airflow for DevOps/QA.";
  }
}

function localizedAgents(lang: Locale): string {
  switch (lang) {
    case "fr":
      return "Oussama configure et opère des agents IA de bout en bout : skills réutilisables, règles de dépôt (AGENTS.md), rôles de sous-agents et routage de modèles par rôle, permissions d'outils, portes d'approbation, repli déterministe et harnais d'évaluation/régression. Il a construit le jumeau IA de ce portfolio (recherche BM25, citations, voix entrante/sortante, suite E2E) et le pipeline RAG SmartDocs AI avec replis hors ligne ; côté client, il câble aussi des serveurs MCP, des garde-fous, du tracing et des budgets coût/latence.";
    case "ar":
      return "يُعدّ أسامة وكلاء ذكاء اصطناعي ويشغّلهم من البداية إلى النهاية: مهارات قابلة لإعادة الاستخدام، قواعد المستودع (AGENTS.md)، أدوار الوكلاء الفرعيين وتوجيه النماذج لكل دور، صلاحيات الأدوات، بوابات الموافقة، رجوع حتمي، ومجموعات تقييم/انحدار. بنى التوأم الذكي لهذا المعرض (استرجاع BM25، اقتباسات، صوت إدخالًا وإخراجًا، مجموعة E2E) وخط RAG في SmartDocs AI مع بدائل دون إنترنت؛ وللعملاء يربط خوادم MCP وضوابط أمان وتتبعًا وميزانيات تكلفة/زمن استجابة.";
    default:
      return "Oussama configures and operates AI agents end to end: reusable skills, repository rules (AGENTS.md), subagent roles and per-role model routing, tool permissions, approval gates, deterministic fallbacks and eval/regression harnesses. He built this portfolio's grounded AI twin (BM25 retrieval, citations, voice in and out, E2E suite) and SmartDocs AI's RAG pipeline with offline fallbacks; for client work he also wires MCP servers, guardrails, tracing and cost/latency budgets.";
  }
}

const AGENT_MARKERS = /(agent|agents|mcp|evals?|guardrails?|observability|orchestrat|وكلاء|وكيل|تقييم|ضوابط|أدوات|agent|agents|routage|garde-fous|observabilité)/;

function localizedServices(lang: Locale): string {
  switch (lang) {
    case "fr":
      return "Services : ingénierie produit (web/mobile), microservices et API (Spring Boot, .NET, FastAPI), IA appliquée et RAG, configuration et opération d'agents IA (MCP, skills, garde-fous, evals, observabilité), et automatisation QA / audits SEO et sécurité.";
    case "ar":
      return "الخدمات: هندسة المنتجات (ويب/موبايل)، الخدمات المصغرة وواجهات API (Spring Boot و.NET وFastAPI)، الذكاء الاصطناعي التطبيقي و RAG، إعداد وتشغيل وكلاء الذكاء الاصطناعي (MCP، مهارات، ضوابط، تقييمات، مراقبة)، وأتمتة QA وتدقيق SEO والأمان.";
    default:
      return "Services: product engineering (web/mobile), microservices and APIs (Spring Boot, .NET, FastAPI), applied AI and RAG, AI agent configuration and operations (MCP, skills, guardrails, evals, observability), and QA automation plus SEO and security audits.";
  }
}

/** 30-second spoken pitch. Facts only — everything below is stated in the portfolio. */
const PITCH_LINE: Record<Locale, string> = {
  en: "I'm Mouhamed Oussama Ben Belgacem, a software engineer and computer-science engineering student at ESPRIT in Tunis. I build full-stack products, microservices and applied AI: SmartDocs AI at Legalyz, a six-layer document-intelligence platform with cited RAG Q&A and OCR fallback; CastiRo7ek, a live casting platform shipped freelance with a Flutter app, an ASP.NET Core .NET 10 and PostgreSQL API and Next.js portals; and AutoHub, a Spring Boot 3.5 and Spring Cloud 2025 marketplace including a dedicated Garage microservice. I also configure AI agents — MCP tools, reusable skills, guardrails, evals and observability — and automate QA with Playwright, Selenium and Postman. I'm open to internships and freelance work in Tunis or remote; WhatsApp at wa.me/21655435015 is the fastest way to reach me.",
  fr: "Je suis Mouhamed Oussama Ben Belgacem, ingénieur logiciel et étudiant en cycle ingénieur informatique à l'ESPRIT à Tunis. Je construis des produits full-stack, des microservices et de l'IA appliquée : SmartDocs AI chez Legalyz, une plateforme d'intelligence documentaire à six couches avec questions-réponses RAG citées et OCR de secours ; CastiRo7ek, une plateforme de casting en production livrée en freelance avec une application Flutter, une API ASP.NET Core .NET 10 + PostgreSQL et des portails Next.js ; et AutoHub, une place de marché Spring Boot 3.5 et Spring Cloud 2025 incluant un microservice Garage dédié. Je configure aussi des agents IA — outils MCP, skills réutilisables, garde-fous, evals et observabilité — et j'automatise la QA avec Playwright, Selenium et Postman. Je suis ouvert aux stages et au freelance, à Tunis ou à distance ; WhatsApp au wa.me/21655435015 est le moyen le plus rapide de me joindre.",
  ar: "أنا محمد أسامة بن بلقاسم، مهندس برمجيات وطالب في دورة الهندسة المعلوماتية بـ ESPRIT في تونس. أبني منتجات متكاملة وخدمات مصغّرة وذكاءً اصطناعيًا تطبيقيًا: SmartDocs AI في Legalyz، منصة ذكاء مستندات من ست طبقات مع أسئلة وأجوبة RAG موثّقة و OCR احتياطي؛ CastiRo7ek، منصة كاستينغ مباشرة سُلّمت كعمل حر بتطبيق Flutter وواجهة ASP.NET Core .NET 10 مع PostgreSQL وبوابات Next.js؛ و AutoHub، سوق سيارات على Spring Boot 3.5 و Spring Cloud 2025 تتضمن خدمة Garage مصغّرة مخصصة. كما أُعدّ وكلاء ذكاء اصطناعي — أدوات MCP ومهارات قابلة لإعادة الاستخدام وضوابط وتقييمات ومراقبة — وأتمتة QA بـ Playwright و Selenium و Postman. أنا متاح للتدريب والعمل الحر في تونس أو عن بُعد؛ واتساب على wa.me/21655435015 هو أسرع طريقة للوصول إليّ.",
};

const PITCH_RX = /(30\s*(s|sec|secs|second|seconds|ثانية|ثوان)|pitch|présentez[- ]vous en|presentez[- ]vous en|présente[- ]toi en|presente[- ]toi en|عرّفني بنفسك في|عرفني بنفسك في|introduzca en|preséntate en)/i;

/** Direct, confident availability answer used by the twin to convert interest into contact. */
const AVAILABILITY_LINE: Record<Locale, string> = {
  en: "Yes — Oussama is open to internships and freelance projects right now, on-site in Tunis or remote. He turns fast: message him on WhatsApp at wa.me/21655435015 or email oussamabbelgacem@gmail.com with the role or brief, and you can download his one-page CV in this interview.",
  fr: "Oui — Oussama est disponible dès maintenant pour un stage ou une mission freelance, à Tunis ou à distance. Il répond vite : écrivez-lui sur WhatsApp au wa.me/21655435015 ou à oussamabbelgacem@gmail.com avec le poste ou le besoin, et vous pouvez télécharger son CV d'une page depuis cet entretien.",
  ar: "نعم — أسامة متاح الآن لتدريب أو مشروع عمل حر، في تونس أو عن بُعد. تواصل معه على واتساب wa.me/21655435015 أو عبر oussamabbelgacem@gmail.com مع الوظيفة أو الملخص، ويمكنك تحميل سيرته الذاتية من صفحة واحدة من هذا اللقاء.",
};

/**
 * Interviews the grounded AI twin in English, French or Arabic and returns an
 * answer built from the same portfolio corpus, with citations preserved.
 */
export function buildInterviewAnswer(lang: Locale, query: string, context?: AssistantContext): AssistantAnswer {
  const trimmed = query.trim();
  if (!trimmed) {
    const d = getDict(lang);
    return { intent: "general", text: t(d, "aiNoMatch"), sources: [] };
  }

  // Safety, sensitive-topic and unknown-tech guardrails run before retrieval:
  // injections, prompt extraction, off-topic tasks, salary/visa questions and
  // unclaimed technologies get a deterministic answer and never hit the LLM.
  const guard = detectGuardrail(trimmed, claimedPortfolioText());
  if (guard) {
    const sources = guard.kind === "unknown-tech" ? retrieve("skills stack technologies", 2) : [];
    return { intent: "general", text: guardrailAnswer(lang, guard), sources, skipLlm: true };
  }

  // Social openers (hi / bonjour / عسلامة / cómo estás, thanks, bye, "are you real?")
  // are answered by the deterministic local layer in the interview language, so the
  // avatar replies instantly instead of waiting on the LLM or returning no-match.
  const social = detectSocialIntent(trimmed);
  if (social) {
    // Express the reply in the visitor's message language, not just the UI locale
    // ("Hola" in an English interview still gets a Spanish greeting).
    const msgLang = detectLanguage(trimmed);
    return { intent: social, text: socialReplyLine(social, msgLang), sources: [], skipLlm: true };
  }

  const enriched = contextualizeQuery(trimmed, context?.history);
  if (PITCH_RX.test(trimmed)) {
    // Cite the three projects named in the pitch so recruiters can open them.
    const cited = ["smartdocs-ai", "castiro7ek", "autohub"]
      .map((slug) => retrieve(`${slug === "smartdocs-ai" ? "SmartDocs AI document intelligence" : slug === "castiro7ek" ? "CastiRo7ek casting platform" : "AutoHub microservices garage"}`, 1)[0])
      .filter((x): x is CitedSource => Boolean(x))
      .map((x, i) => {
        const slug = ["smartdocs-ai", "castiro7ek", "autohub"][i];
        const project = projects.find((p) => p.slug === slug);
        return project ? { ...x, anchor: `/work/${project.slug}`, title: project.title, id: `project-${project.slug}`, kind: "project" as const } : x;
      });
    return {
      intent: "profile",
      text: PITCH_LINE[lang],
      sources: cited.length > 0 ? cited : retrieve("profile SmartDocs CastiRo7ek AutoHub AI agents", 3),
    };
  }
  const englishQuery = toRetrievalQuery(lang, enriched);
  // The retrieval-localized English string can match a social intent that the raw
  // text missed through punctuation or accents (e.g. Arabic with «؟»).
  const localizedSocial = detectSocialIntent(englishQuery);
  if (localizedSocial) {
    return { intent: localizedSocial, text: socialReplyLine(localizedSocial, lang), sources: [], skipLlm: true };
  }
  // Identity questions (who are you / qui es-tu / من أنت / quién eres / 30-second pitch)
  // must be recognised on the original text: retrieval localization rewrites them.
  const identity = answerQuestion(trimmed);
  if (identity.intent === "profile") {
    if (lang === "en") return identity;
    const dict = getDict(lang);
    return { intent: "profile", text: t(dict, "aiProfile"), sources: identity.sources };
  }
  const base = answerQuestion(englishQuery);
  const dict = getDict(lang);
  const norm = normalize(`${enriched} ${englishQuery}`);

  // Project match: only when the question is actually about a project, so
  // unrelated questions (stack, experience, availability) are not hijacked.
  const explicitProject = Object.entries(PROJECT_KEYWORDS).find(([, words]) =>
    words.some((w) => norm.includes(normalize(w))),
  )?.[0];
  const projectSlug = explicitProject ?? (base.intent === "project" ? matchProject(norm, base) : null);
  if (projectSlug && PROJECT_LINES[projectSlug]) {
    return {
      intent: "project",
      text: PROJECT_LINES[projectSlug][lang],
      sources: sourcesFor(projectSlug, base.sources),
    };
  }

  if (base.intent === "fit" && base.fit) {
    const matched = base.fit.matched.length > 0 ? t(dict, "aiMatched", { skills: base.fit.matched.join(", ") }) : "";
    return {
      intent: "fit",
      fit: base.fit,
      text: t(dict, "aiFitText", {
        role: base.fit.role,
        score: base.fit.score,
        evidence: base.fit.evidence.join(" "),
        matched,
      }),
      sources: base.sources,
    };
  }
  if (base.intent === "profile") {
    return { intent: "profile", text: t(dict, "aiProfile"), sources: base.sources };
  }
  if (base.intent === "experience") {
    return { intent: "experience", text: localizedExperience(lang), sources: base.sources };
  }
  if (base.intent === "skill") {
    if (AGENT_MARKERS.test(norm)) return { intent: "skill", text: localizedAgents(lang), sources: base.sources };
    return { intent: "skill", text: localizedSkills(lang), sources: base.sources };
  }
  if (base.intent === "service") {
    return { intent: "service", text: localizedServices(lang), sources: base.sources };
  }
  if (base.intent === "contact") {
    return { intent: "contact", text: AVAILABILITY_LINE[lang], sources: base.sources };
  }
  if (/(esprit|formation|education|études|etudes|diplôme|diplome|école|ecole|دراسة|تعليم|شهادة|ubicación|location|langues?|languages?|لغات)/.test(norm)) {
    return { intent: "profile", text: t(dict, "aiProfile"), sources: base.sources };
  }
  if (base.sources.length === 0) {
    return { intent: "general", text: t(dict, "aiNoMatch"), sources: [] };
  }
  return { ...base, text: `${base.sources[0].snippet}` };
}

/** Human-readable answer text for speech, keeping citations out of the audio. */
export function spokenAnswer(text: string): string {
  return text.replace(/\s*\[[^\]]+\]\([^)]+\)/g, "").replace(/\s+/g, " ").trim();
}
