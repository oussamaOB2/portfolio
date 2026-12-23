export type ProjectImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
};

export type Project = {
  slug: string;
  title: string;
  tagline: string;
  category: "AI & Data" | "Full-Stack" | "Mobile" | "Microservices" | "Web & SEO";
  year: string;
  role: string;
  status: "Live" | "Shipped" | "Case study";
  featured: boolean;
  summary: string;
  problem: string;
  solution: string;
  highlights: string[];
  stack: string[];
  metrics: { value: string; label: string }[];
  images: ProjectImage[];
  links: { label: string; href: string }[];
  keywords: string[];
};

export type Experience = {
  company: string;
  role: string;
  period: string;
  location: string;
  type: string;
  blurb: string;
  highlights: string[];
  stack: string[];
  link?: string;
};

export const site = {
  name: "Mouhamed Oussama Ben Belgacem",
  shortName: "Oussama Belgacem",
  role: "Software Engineer · Full-Stack, DevOps & Applied AI",
  headline: "I build software that survives real users.",
  subhead:
    "Full-stack and applied-AI engineer in Tunis. I ship web and mobile products, microservice backends and RAG pipelines — and I configure AI agents that actually run in production: MCP tools, skills, guardrails, evals and observability.",
  location: "Tunis, Tunisia",
  email: "oussamabbelgacem@gmail.com",
  phone: "+216 55 435 015",
  whatsapp: "https://wa.me/21655435015?text=Bonjour%20Oussama%2C%20je%20vous%20contacte%20depuis%20votre%20portfolio.",
  github: "https://github.com/oussamaOB2",
  linkedin: "https://www.linkedin.com/in/oussama-belgacem-6786991a6",
  cv: "/cv.pdf",
  available: "Open to freelance & internship",
  languages: ["English", "French", "Arabic"],
  url: typeof process !== "undefined" && process.env.NEXT_PUBLIC_SITE_URL ? process.env.NEXT_PUBLIC_SITE_URL : "https://oussamabelgacem.vercel.app",
  roleFr: "Ingénieur logiciel · Full-Stack, DevOps & IA appliquée",
  roleAr: "مهندس برمجيات · Full-Stack و DevOps والذكاء الاصطناعي التطبيقي",
  headlineFr: "Je conçois des logiciels qui tiennent face aux vrais utilisateurs.",
  headlineAr: "أبني برمجيات تصمد أمام المستخدمين الحقيقيين.",
  subheadFr:
    "Ingénieur full-stack et IA appliquée à Tunis. Je livre des produits web et mobiles, des backends en microservices et des pipelines RAG — et je configure des agents IA réellement utilisables en production : outils MCP, skills, garde-fous, evals et observabilité.",
  subheadAr:
    "مهندس Full-Stack وذكاء اصطناعي تطبيقي في تونس. أُسلِّم منتجات ويب وموبايل، وخلفيات Microservices، وخطوط RAG — وأُعِدّ وكلاء ذكاء اصطناعي يعملون فعليًا في الإنتاج: أدوات MCP، مهارات قابلة لإعادة الاستخدام، ضوابط أمان، تقييمات ومراقبة.",
  availableFr: "Disponible pour freelance & stage",
  availableAr: "متاح للعمل الحر والتدريب",
  locationFr: "Tunis, Tunisie",
  locationAr: "تونس العاصمة، تونس",
} as const;

export const stats = [
  { value: "8", label: "products shipped" },
  { value: "6", label: "layer AI pipeline" },
  { value: "16", label: "clinical cohorts modelled" },
  { value: "113", label: "automated E2E checks" },
] as const;

export const experiences: Experience[] = [
  {
    company: "Independent · AI agent configuration",
    role: "AI Agent Engineer / Agent Ops (Freelance & personal builds)",
    period: "2025 — present",
    location: "Tunis, Tunisia · Remote",
    type: "Freelance · AI agent management & configuration",
    blurb:
      "Configure and operate AI coding and domain agents end to end: reusable skills, repo rules (AGENTS.md), subagent roles and model routing, approval gates, deterministic fallbacks, evaluation and observability.",
    highlights: [
      "Configured multi-agent workflows with explicit subagent roles and per-role model routing (plan, implementation, review, commit agents) with isolated context and approval gates before destructive or external actions.",
      "Set up reusable skill libraries and repo-level AGENTS.md rules for AI coding agents, with permission scoping and deterministic fallbacks when a model or tool is unavailable.",
      "Built the evaluation and verification loop for this portfolio: 113 Playwright checks across desktop and mobile, Lighthouse budgets, schema/JSON-LD checks and a grounded AI twin with cited answers and voice in/out.",
      "Operate agents with observability and cost discipline: task tracking, tracing of tool calls, retries scoped to safe operations and per-task cost/latency budgets.",
    ],
    stack: ["Agent skills", "AGENTS.md", "Subagents", "Model routing", "Guardrails", "Evals", "Playwright", "Lighthouse", "TypeScript", "Python"],
  },
  {
    company: "CastiRo7ek",
    role: "Freelance Full-Stack Engineer",
    period: "2025 · 1.5 months",
    location: "Tunis, Tunisia · Remote",
    type: "Freelance",
    blurb:
      "Private casting and talent-management platform: Flutter apps for talent, Next.js portals for recruiters and staff, .NET 10 + PostgreSQL backend.",
    highlights: [
      "Built a bilingual FR/AR (RTL) Flutter app with a 3-phase onboarding wizard, talent profile, recruiter dashboard, push notifications and Google/Facebook auth.",
      "Implemented on-device media validation with ML Kit face detection, pose checks and text recognition, plus video compression and secure token storage.",
      "Designed and shipped the ASP.NET Core + EF Core/PostgreSQL API, generated Dart client from an OpenAPI contract, and built entry, recruiter and admin web portals in Next.js.",
      "Hardened the platform: security audit, rate limiting, role-gated access, Playwright checks and CI/CD to production.",
    ],
    stack: [
      "Flutter",
      "Dart",
      "Riverpod",
      ".NET 10",
      "C#",
      "PostgreSQL",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Firebase",
      "ML Kit",
      "Docker",
    ],
    link: "https://castiro7ek.studio",
  },
  {
    company: "Legalyz",
    role: "AI Software Engineering Intern",
    period: "Summer 2025 · 1.5 months",
    location: "Tunis, Tunisia",
    type: "Internship",
    blurb:
      "SmartDocs AI — a modular document-intelligence platform for legal and administrative teams, built as a two-sprint Scrum project.",
    highlights: [
      "Engineered a hybrid PDF/image ingestion pipeline: text extraction, OCR fallback, two-stage classification (trained CNN with rule fallback) and entity extraction for dates, amounts, tax IDs, organisations and people.",
      "Built grounded Q&A (RAG) with semantic retrieval, source citations, an offline extractive mode and graceful degradation across six independent layers.",
      "Delivered a FastAPI backend, SQLite persistence for documents, reminders, collections and sessions, plus a React/Vite/Tailwind dashboard and smart reminders parsed from extracted dates or chat.",
      "Added batch/stream orchestration with Spark, Kafka and an Airflow DAG; optional QLoRA fine-tuning of Llama-3-8B stays disabled by default for confidentiality.",
    ],
    stack: [
      "Python",
      "FastAPI",
      "PyTorch",
      "Transformers",
      "React",
      "Vite",
      "Tailwind CSS",
      "SQLite",
      "Docker",
      "Kafka",
      "Spark",
      "Airflow",
      "QLoRA",
    ],
  },
  {
    company: "MBM Society",
    role: "QA Automation Engineer Intern (PFE)",
    period: "Feb – May 2025",
    location: "Tunis, Tunisia",
    type: "Internship · Mention Excellente",
    blurb:
      "Automated website audit platform for security and SEO, covering functional and regression testing through to structured client reports.",
    highlights: [
      "Designed and ran automated functional and regression suites with Selenium and Playwright, API tests with Postman and SQL Server data checks.",
      "Detected and documented SSL/TLS, HTTP header and OWASP Top 10 issues; generated scored quality reports with branded PDF export.",
    ],
    stack: [
      "Python",
      "Selenium",
      "Playwright",
      "Postman",
      "SQL Server",
      "FastAPI",
      "Docker",
      "Git",
      "Jira",
    ],
  },
  {
    company: "Ooredoo Tunisia",
    role: "IT Intern",
    period: "Jun 2024",
    location: "Tunis, Tunisia",
    type: "Internship",
    blurb:
      "Technical support, hardware/software diagnostics and local network maintenance.",
    highlights: [],
    stack: ["Networking", "Hardware diagnostics", "Technical support"],
  },
];

export const projects: Project[] = [
  {
    slug: "smartdocs-ai",
    title: "SmartDocs AI",
    tagline: "Document intelligence that degrades gracefully.",
    category: "AI & Data",
    year: "2025",
    role: "AI Software Engineer · Legalyz",
    status: "Case study",
    featured: true,
    summary:
      "A unified platform that ingests PDFs and scans, classifies documents, extracts structured entities and answers questions with cited sources — fully offline when needed.",
    problem:
      "Legal teams process hundreds of mixed documents a day. Manual extraction is slow and error-prone, while cloud OCR and LLM services cost per page, require sending sensitive files off-site and fail completely when one component is unavailable.",
    solution:
      "A six-layer modular pipeline with a facade, vision, hybrid entity extraction, retrieval-augmented search, generation and a web interface. Each layer has a working fallback: rule-based classification when no model is trained, keyword search when embeddings are unavailable, an extractive answer when no LLM is configured and deterministic reminders with strict date validation.",
    highlights: [
      "Hybrid ingestion: native PDF text, OCR fallback for scans, SHA-based duplicate detection and file validation.",
      "Two-stage classification with confidence thresholds and a rule-based fallback that never leaves the user empty-handed.",
      "Entity extraction for dates, amounts, tax identifiers (TAX_ID regex hardened against foreign-language false positives), organisations and people.",
      "RAG pipeline with passage chunking, semantic similarity, source snippets and a reliability indicator; hosted LLM generation is opt-in only.",
      "FastAPI REST API with SQLite persistence across documents, reminders, collections and Q&A sessions; React dashboard with six views.",
      "Batch and stream orchestration: Spark job, Kafka producer/consumer and Airflow DAG; optional QLoRA Llama-3-8B fine-tune disabled by default.",
    ],
    stack: [
      "Python",
      "FastAPI",
      "PyTorch",
      "Transformers",
      "React",
      "Vite",
      "Tailwind CSS",
      "SQLite",
      "Docker",
      "Kafka",
      "Apache Spark",
      "Airflow",
      "QLoRA",
    ],
    metrics: [
      { value: "6", label: "independent layers with fallbacks" },
      { value: "24", label: "user stories delivered" },
      { value: "4", label: "persisted data tables" },
      { value: "0", label: "network calls in offline mode" },
    ],
    images: [],
    links: [],
    keywords: [
      "RAG",
      "document AI",
      "OCR",
      "entity extraction",
      "FastAPI",
      "PyTorch",
      "offline first",
      "graceful degradation",
      "legaltech",
    ],
  },
  {
    slug: "castiro7ek",
    title: "CastiRo7ek",
    tagline: "Casting platform with a native mobile app and three web portals.",
    category: "Mobile",
    year: "2025",
    role: "Freelance Full-Stack Engineer",
    status: "Live",
    featured: true,
    summary:
      "Private talent intake and casting management: a Flutter app (iOS/Android) for talents, plus Next.js portals for entry recruiters, full recruiters and admins, backed by .NET 10 and PostgreSQL.",
    problem:
      "A casting director needed a private, invitation-led talent database to collect verified profiles, photos and videos, and let recruiters search and request contacts without spreadsheets or public marketplaces.",
    solution:
      "A Flutter mobile app with a mandatory three-phase profile wizard, on-device media checks and push notifications. The backend is an ASP.NET Core API with EF Core and PostgreSQL; three Next.js applications share the contract through a generated Dart client. Security and quality gates cover access control, rate limiting, audit checks and Playwright flows.",
    highlights: [
      "Three-phase onboarding: personal info (mandatory), physical attributes and preferences, then photo/video media — with FR/AR localization and RTL layouts.",
      "On-device ML Kit validation: face detection, pose rules and text recognition, plus client-side video compression before upload.",
      "Multiple authentication paths: email/password, Google Sign-In, Facebook login, secure storage and Firebase Cloud Messaging.",
      "Recruiter workflows: directory search, profile review, shortlists, access windows and contact requests with quota tracking.",
      "Production-shaped delivery: Docker, CI/CD, deployment scripts, structured logging and performance indexes on hot queries.",
    ],
    stack: [
      "Flutter",
      "Dart",
      "Riverpod",
      "GoRouter",
      ".NET 10",
      "C#",
      "EF Core",
      "PostgreSQL",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Firebase",
      "ML Kit",
    ],
    metrics: [
      { value: "4", label: "applications in one product" },
      { value: "2", label: "languages (FR / AR with RTL)" },
      { value: "3", label: "on-device ML checks" },
      { value: "1.5", label: "months to first release" },
    ],
    images: [
      {
        src: "/projects/castiro7ek/wizard.png",
        alt: "CastiRo7ek mobile onboarding wizard",
        width: 320,
        height: 640,
        caption: "Talent onboarding wizard",
      },
      {
        src: "/projects/castiro7ek/fr-profile.png",
        alt: "CastiRo7ek French talent profile screen",
        width: 320,
        height: 640,
        caption: "Talent profile (FR)",
      },
      {
        src: "/projects/castiro7ek/ar-opportunities.png",
        alt: "CastiRo7ek Arabic opportunities screen with RTL layout",
        width: 320,
        height: 640,
        caption: "Opportunities (AR, RTL)",
      },
      {
        src: "/projects/castiro7ek/emulator-home.png",
        alt: "CastiRo7ek app home screen on Android emulator",
        width: 320,
        height: 640,
        caption: "Home screen",
      },
    ],
    links: [
      { label: "Live site", href: "https://castiro7ek.studio" },
      { label: "GitHub", href: "https://github.com/oussamaOB2/CastiRohek" },
    ],
    keywords: ["Flutter", ".NET", "PostgreSQL", "Next.js", "casting", "iOS", "Android", "Firebase"],
  },
  {
    slug: "autohub",
    title: "AutoHub",
    tagline: "Automotive marketplace on a Spring Cloud microservices backbone.",
    category: "Microservices",
    year: "2026",
    role: "Backend & Microservices Engineer",
    status: "Case study",
    featured: true,
    summary:
      "Distributed marketplace covering users, vehicles, listings, garages, appointments, orders and payments — with a Garage microservice behind Eureka and a Spring Cloud Gateway.",
    problem:
      "An automotive marketplace needs independently deployable domains — garage catalogues, bookings, payments and listings — that can scale and fail separately without taking the whole platform down.",
    solution:
      "A Spring Boot 3.5 / Spring Cloud 2025 system with service discovery (Eureka), an API gateway, MySQL per domain and resilient inter-service calls. The Garage microservice owns garages, service offers, opening hours, mechanics and qualifications, tested end-to-end through a Postman/Newman full-stack collection.",
    highlights: [
      "Garage microservice: CRUD, city search, services and mechanics sub-resources, duplicate protection (409) and qualification checks.",
      "Spring Cloud Gateway routing with fallback behaviour and multi-instance load distribution proven through an instance header.",
      "Eureka service discovery with health and info actuators and an OpenAPI document per service.",
      "Domain services for Users, Vehicles, Listings, Appointments, Orders and Payments, with a saga-style purchase flow.",
      "Integration suite: 30 requests and 53 assertions with 0 failures across direct and gateway paths using Newman.",
    ],
    stack: [
      "Java",
      "Spring Boot 3.5",
      "Spring Cloud 2025",
      "Eureka",
      "Spring Cloud Gateway",
      "MySQL",
      "Maven",
      "Postman",
      "Newman",
      "Docker",
    ],
    metrics: [
      { value: "8", label: "domain microservices" },
      { value: "30", label: "Postman requests" },
      { value: "53", label: "assertions, 0 failures" },
      { value: "2", label: "Garage instances load-balanced" },
    ],
    images: [
      {
        src: "/projects/autohub/01-architecture-globale.png",
        alt: "AutoHub global microservices architecture diagram",
        width: 2879,
        height: 1013,
        caption: "Global microservices architecture",
      },
      {
        src: "/projects/autohub/03-sequence-saga-achat.png",
        alt: "AutoHub purchase saga sequence diagram",
        width: 2750,
        height: 2418,
        caption: "Purchase saga sequence",
      },
    ],
    links: [{ label: "GitHub", href: "https://github.com/AouaniTaha/AutoHub" }],
    keywords: [
      "microservices",
      "Spring Boot",
      "Spring Cloud Gateway",
      "Eureka",
      "Garage microservice",
      "distributed systems",
      "MySQL",
      "Postman",
    ],
  },
  {
    slug: "english-connect-hub",
    title: "English Connect Hub",
    tagline: "Multilingual personal site for a business-English teacher.",
    category: "Web & SEO",
    year: "2026",
    role: "Personal project · side build",
    status: "Live",
    featured: true,
    summary:
      "A fast, trilingual (EN/FR/AR) personal website built for an English teacher in Tunisia, focused on WhatsApp enquiries, technical SEO and static prerendering.",
    problem:
      "An English teacher needed a credible online presence for her personal lessons that turns search traffic into booked trial lessons and WhatsApp conversations across English, French and Arabic audiences.",
    solution:
      "A Vite + React + TypeScript + Tailwind site with static pre-rendering, per-locale metadata and hreflang, structured content, image optimization, accessibility fixes and a persistent WhatsApp conversion path deployed on Vercel.",
    highlights: [
      "Full EN/FR/AR localization with RTL support, localized metadata and hreflang alternates.",
      "Conversion architecture: free-trial offer, pricing, testimonials and WhatsApp CTA in every section.",
      "Technical SEO: prerendered HTML, sitemap, robots, canonical URLs, JSON-LD, llms.txt and markdown affordances for AI crawlers.",
      "Performance and accessibility passes: deferred non-interactive sections, font preloading, contrast and touch-target fixes.",
    ],
    stack: ["React", "TypeScript", "Vite", "Tailwind CSS", "Vercel", "Prerender", "SEO"],
    metrics: [
      { value: "3", label: "languages (EN / FR / AR)" },
      { value: "100", label: "Lighthouse SEO target" },
      { value: "1", label: "clear primary CTA: WhatsApp" },
    ],
    images: [
      {
        src: "/projects/englishhub/og-image-2026.jpg",
        alt: "English Connect Hub social preview card for Miss Molka",
        width: 1200,
        height: 630,
        caption: "Social card",
      },
      {
        src: "/projects/englishhub/teacher-portrait-2026-640.webp",
        alt: "Miss Molka, business English teacher in Tunisia",
        width: 640,
        height: 640,
        caption: "Teacher portrait",
      },
    ],
    links: [{ label: "Live site", href: "https://missmolka.vercel.app" }],
    keywords: ["React", "Vite", "SEO", "hreflang", "multilingual", "conversion", "Vercel", "RTL"],
  },
  {
    slug: "aml-ensemble-disease",
    title: "AML Ensemble Disease Prediction",
    tagline: "16 clinical cohorts, 15 ensemble variants, one fair protocol.",
    category: "AI & Data",
    year: "2026",
    role: "Machine Learning Engineer",
    status: "Case study",
    featured: true,
    summary:
      "A reproducibility-first comparative study of Bagging, Boosting and Stacking on clinical tabular data, with leakage-free cross-validation and SHAP explainability.",
    problem:
      "Published disease-prediction benchmarks are often optimistic because of duplicate rows, preprocessing fitted before splitting and hyper-parameter tuning on the test set.",
    solution:
      "A full pipeline that deduplicates before splitting, refits imputation and scaling inside every fold, evaluates 15 ensemble variants with 5-fold stratified cross-validation and ranks them with a Relative Performance Index — then explains predictions with permutation importance, SHAP, PDP and clinical plausibility checks.",
    highlights: [
      "Ingestion and model-based cleaning for 16 cohorts: MICE/random-forest imputation, IsolationForest flagging and robust scaling.",
      "15 ensemble variants including custom Dagging and LogitBoost, with inner GridSearchCV and six metrics (accuracy, precision, recall, F1, AUC, AUPRC).",
      "Relative Performance Index and best-count aggregation to compare families across diseases.",
      "Explainability with permutation importance, SHAP beeswarm and per-patient waterfalls, PDP and automatic commentary.",
      "Reproducible notebook plus fast smoke profile that runs a subset in minutes.",
    ],
    stack: [
      "Python",
      "Scikit-learn",
      "CatBoost",
      "XGBoost",
      "SHAP",
      "Pandas",
      "Matplotlib",
      "Jupyter",
    ],
    metrics: [
      { value: "16", label: "clinical datasets" },
      { value: "15", label: "ensemble variants" },
      { value: "5-fold", label: "stratified cross-validation" },
      { value: "6", label: "metrics + RPI ranking" },
    ],
    images: [
      {
        src: "/projects/aml/heatmap_f1.png",
        alt: "Heatmap comparing F1 scores of ensemble models across clinical datasets",
        width: 1500,
        height: 1008,
        caption: "F1 across datasets and ensembles",
      },
      {
        src: "/projects/aml/eda_overview.png",
        alt: "Exploratory data analysis overview of the clinical datasets",
        width: 2250,
        height: 750,
        caption: "Dataset EDA overview",
      },
    ],
    links: [],
    keywords: ["machine learning", "ensemble learning", "bagging", "boosting", "stacking", "SHAP", "healthcare"],
  },
  {
    slug: "checkini-ai",
    title: "CheckIni.AI",
    tagline: "Multi-role medical follow-up with AI health scoring.",
    category: "Full-Stack",
    year: "2024",
    role: "Full-Stack Developer · Academic project",
    status: "Shipped",
    featured: false,
    summary:
      "A multi-role healthcare platform with AI-assisted health scoring, appointment management and gamification for patient adherence.",
    problem:
      "Patients and clinics need a simple way to track check-ins, book appointments and stay engaged between visits.",
    solution:
      "A Symfony web platform paired with a JavaFX desktop client and Python ML services, managed in Agile/Scrum with API testing and Docker deployment.",
    highlights: [
      "Role-based spaces for patients, doctors and administrators.",
      "AI health-scoring service and appointment scheduling.",
      "Gamification to sustain patient engagement.",
      "Postman API tests and Jira tracking in Scrum sprints.",
    ],
    stack: ["Symfony", "PHP", "JavaFX", "Java", "Python", "Machine Learning", "Tailwind CSS", "Docker", "Postman", "Jira"],
    metrics: [
      { value: "3", label: "user roles" },
      { value: "3", label: "application tiers" },
    ],
    images: [],
    links: [],
    keywords: ["healthcare", "Symfony", "JavaFX", "machine learning", "gamification"],
  },
  {
    slug: "sitechecker",
    title: "SiteChecker PFE",
    tagline: "Automated security and SEO audits with scored PDF reports.",
    category: "Web & SEO",
    year: "2025",
    role: "QA Automation Engineer · MBM Society",
    status: "Shipped",
    featured: false,
    summary:
      "A platform that audits websites for security headers, SSL/TLS issues and SEO health, then produces structured, scored reports.",
    problem:
      "SMEs need regular, understandable website audits without paying for enterprise scanners or manually interpreting raw scan output.",
    solution:
      "Automated functional and regression testing with Selenium and Playwright, API checks with Postman, database verification on SQL Server and custom scoring exported to PDF.",
    highlights: [
      "Automated browser test suites and API checks.",
      "SSL/TLS and HTTP header analysis with OWASP mapping.",
      "Custom scoring and PDF report export.",
      "Awarded Mention Excellente.",
    ],
    stack: ["TypeScript", "Python", "Selenium", "Playwright", "Postman", "SQL Server", "Docker"],
    metrics: [
      { value: "Top", label: "grade: Mention Excellente" },
      { value: "OWASP", label: "checks mapped" },
    ],
    images: [],
    links: [{ label: "GitHub", href: "https://github.com/oussamaOB2/SiteChecker_Pfe" }],
    keywords: ["QA", "automation", "Selenium", "Playwright", "security audit", "SEO"],
  },
  {
    slug: "conference-app",
    title: "Conference App",
    tagline: "Angular 21 conference hub built from standalone components.",
    category: "Web & SEO",
    year: "2026",
    role: "Frontend Developer · Academic project",
    status: "Shipped",
    featured: false,
    summary:
      "An Angular 21 single-page app for browsing upcoming conferences, with independent sections for profile, friends, notifications and interactive session lists.",
    problem:
      "Demonstrate modern Angular architecture and reactive state on a realistic event-browsing interface.",
    solution:
      "Seven standalone components with typed data, pipes, directives, property binding and unit tests, styled for a clear event-first layout.",
    highlights: [
      "Standalone components with clear responsibility boundaries.",
      "Typed conference data, disabled states for full sessions and filtering.",
      "Unit tests with the Angular test runner.",
    ],
    stack: ["Angular 21", "TypeScript", "RxJS", "HTML", "CSS"],
    metrics: [{ value: "7", label: "standalone components" }],
    images: [],
    links: [{ label: "GitHub", href: "https://github.com/oussamaOB2/conference-app" }],
    keywords: ["Angular", "TypeScript", "frontend", "components"],
  },
];

export type SkillGroup = {
  title: string;
  tone: "blue" | "mauve" | "green" | "peach" | "teal" | "yellow";
  items: { name: string; level: number; note?: string }[];
};

export const skillGroups: SkillGroup[] = [
  {
    title: "Frontend & Mobile",
    tone: "blue",
    items: [
      { name: "React / Next.js", level: 5, note: "App Router, SSR/SSG, SEO" },
      { name: "TypeScript", level: 5 },
      { name: "Tailwind CSS", level: 5 },
      { name: "Flutter / Dart", level: 4, note: "Riverpod, RTL, ML Kit" },
      { name: "Angular", level: 3 },
      { name: "Framer Motion / GSAP", level: 3 },
    ],
  },
  {
    title: "Backend & APIs",
    tone: "mauve",
    items: [
      { name: "Spring Boot / Spring Cloud", level: 4, note: "Eureka, Gateway" },
      { name: ".NET / C# / EF Core", level: 4 },
      { name: "FastAPI / Python", level: 5 },
      { name: "REST & OpenAPI", level: 5 },
      { name: "Symfony / PHP", level: 3 },
    ],
  },
  {
    title: "Data & Storage",
    tone: "green",
    items: [
      { name: "PostgreSQL", level: 4 },
      { name: "MySQL", level: 4 },
      { name: "SQL Server", level: 4 },
      { name: "SQLite", level: 5 },
      { name: "JPA / EF Core", level: 4 },
    ],
  },
  {
    title: "AI & Machine Learning",
    tone: "peach",
    items: [
      { name: "RAG & embeddings", level: 4, note: "retrieval, citations, fallbacks" },
      { name: "AI agent management & config", level: 4, note: "MCP tools, skills, AGENTS.md, guardrails" },
      { name: "Agent evals & observability", level: 3, note: "regression checks, tracing, cost budgets" },
      { name: "Multi-agent orchestration", level: 3, note: "subagent roles, routing, approval gates" },
      { name: "PyTorch / Transformers", level: 4 },
      { name: "Scikit-learn / ensembles", level: 5, note: "16 datasets, SHAP" },
      { name: "QLoRA / fine-tuning", level: 3 },
      { name: "OCR & ML Kit", level: 4 },
    ],
  },
  {
    title: "DevOps & QA",
    tone: "teal",
    items: [
      { name: "Docker", level: 4 },
      { name: "GitHub Actions / CI", level: 4 },
      { name: "Vercel", level: 5 },
      { name: "Playwright / Selenium", level: 5 },
      { name: "Postman / Newman", level: 5 },
      { name: "Linux / Bash", level: 4 },
    ],
  },
  {
    title: "Methods",
    tone: "yellow",
    items: [
      { name: "Agile / Scrum / Jira", level: 5 },
      { name: "Test strategy & reporting", level: 5 },
      { name: "UML & architecture", level: 4 },
      { name: "Code review / pair testing", level: 4 },
      { name: "Streaming: Kafka, Spark, Airflow", level: 3 },
    ],
  },
];

export const education = [
  {
    degree: "Engineering Cycle in Computer Science",
    school: "ESPRIT — École Supérieure Privée d'Ingénierie et de Technologies",
    place: "Tunis, Tunisia",
    period: "2025 — present",
    note: "Software engineering & information systems, currently in progress.",
  },
  {
    degree: "Licence en Informatique (BSc Computer Science)",
    school: "Faculté des Sciences de Tunis (FST)",
    place: "Tunis, Tunisia",
    period: "2022 — 2025",
    note: "Algorithms, networks, databases, software engineering and information security.",
  },
  {
    degree: "Baccalauréat in Mathematics",
    school: "Lycée Les Pères Blancs",
    place: "Tunis, Tunisia",
    period: "2021",
    note: "",
  },
];

export const certifications = [
  { name: "Cisco CCNA", detail: "Routing & Switching" },
  { name: "Microsoft AI-900", detail: "Azure AI Fundamentals" },
  { name: "Hedera Hashgraph", detail: "Certified Developer" },
];

export const spokenLanguages = [
  { name: "Arabic", level: "Native" },
  { name: "French", level: "Fluent (B2)" },
  { name: "English", level: "Fluent (B2)" },
];

export const services = [
  {
    title: "Product engineering",
    detail:
      "Web and mobile applications from spec to production: Next.js/React or Flutter front ends, typed APIs, authentication, payments and deployment.",
    deliverable: "Working product, CI/CD, docs",
  },
  {
    title: "Microservices & APIs",
    detail:
      "Spring Boot / Spring Cloud or .NET backends, service discovery, gateways, database design and integration test suites.",
    deliverable: "Services, contracts, Postman suite",
  },
  {
    title: "Applied AI & RAG",
    detail:
      "Document intelligence, retrieval-augmented Q&A with citations, classification, entity extraction and explainability dashboards — offline-friendly by design.",
    deliverable: "Pipeline, evaluation report, demo",
  },
  {
    title: "AI agent configuration & operations",
    detail:
      "Set up and harden AI coding or enterprise agents: MCP tool wiring and permissions, reusable skills and repo rules (AGENTS.md/CLAUDE.md), subagent roles, approval gates, eval suites, tracing and cost/latency budgets.",
    deliverable: "Configured agent stack, guardrails, eval report",
  },
  {
    title: "QA automation & audits",
    detail:
      "Playwright/Selenium suites, API and database checks, security header and SEO audits with clear, prioritised reports.",
    deliverable: "Test suite, scored report",
  },
];

export const faqs = [
  {
    q: "Who is Oussama Ben Belgacem?",
    a: "Mouhamed Oussama Ben Belgacem is a software engineer and computer-science student at ESPRIT in Tunis, Tunisia. He builds full-stack web and mobile products, Spring Boot and .NET microservices, applied AI and RAG pipelines, and automated test suites for clients and startups such as CastiRo7ek and Legalyz.",
  },
  {
    q: "What services does Oussama offer for freelance projects?",
    a: "He takes freelance work in product engineering (Next.js, React, Flutter), microservice and API development (Spring Boot, .NET, FastAPI), AI agent management and configuration (MCP servers, skills, AGENTS.md, guardrails, evals, observability), applied AI and document intelligence (RAG, OCR, classification) and QA automation and website audits (Playwright, Selenium, SEO/security). The fastest way to start is WhatsApp (wa.me/21655435015) or email oussamabbelgacem@gmail.com.",
  },
  {
    q: "Does Oussama have experience with AI agent management and configuration?",
    a: "Yes. He configures and operates AI coding and domain agents: reusable skills, repo rules (AGENTS.md), subagent roles and per-role model routing, tool permissions, approval gates, deterministic fallbacks and eval/regression harnesses. He built this portfolio's grounded AI twin (BM25 retrieval, citations, voice in/out, 113-check Playwright E2E suite) and the SmartDocs AI RAG pipeline with offline fallbacks. For client work he also wires MCP servers and tool integrations, guardrails, tracing and cost/latency budgets.",
  },
  {
    q: "Which technologies does Oussama use most?",
    a: "Day to day: TypeScript, React, Next.js, Tailwind CSS and Flutter on the front end; Spring Boot, .NET/C#, Python and FastAPI on the back end; PostgreSQL, MySQL and SQLite for data; Docker, GitHub Actions and Vercel for delivery; Playwright, Selenium, Postman and PyTorch for testing and AI.",
  },
  {
    q: "What is SmartDocs AI?",
    a: "SmartDocs AI is a document-intelligence platform built during a summer internship at Legalyz. It ingests PDFs and scans, classifies documents, extracts entities such as dates, amounts and tax IDs, and answers questions with cited sources. It uses a six-layer architecture with graceful fallbacks so it keeps working offline without an LLM or network connection.",
  },
  {
    q: "What is the CastiRo7ek project?",
    a: "CastiRo7ek is a private casting and talent-management platform delivered as a freelance project. It includes a bilingual FR/AR Flutter mobile app with a three-phase profile wizard and on-device ML Kit media checks, an ASP.NET Core .NET 10 + PostgreSQL backend, and Next.js portals for recruiters and admins. It is live at castiro7ek.studio.",
  },
  {
    q: "What microservice architecture did Oussama work on?",
    a: "AutoHub is an automotive marketplace built on Spring Boot 3.5 and Spring Cloud 2025 with Eureka service discovery, a Spring Cloud Gateway and MySQL. It includes a dedicated Garage microservice for garages, services, opening hours, mechanics and qualifications, verified by a Postman/Newman suite of 30 requests and 53 assertions.",
  },
  {
    q: "Is Oussama available for hire or internships?",
    a: "Yes. Oussama is open to freelance projects and internship or junior engineering roles, in Tunisia or remote. The quickest contact is WhatsApp at wa.me/21655435015, email at oussamabbelgacem@gmail.com or LinkedIn at linkedin.com/in/oussama-belgacem-6786991a6.",
  },
  {
    q: "Where is Oussama based and which languages does he speak?",
    a: "Oussama is based in Tunis, Tunisia (Cité Olympique) and works remotely. He speaks Arabic natively and is fluent in French (B2) and English (B2).",
  },
];

export const roles = [
  {
    id: "fullstack",
    label: "Full-Stack Engineer",
    weights: {
      React: 3, TypeScript: 3, Next: 2, Tailwind: 2, PostgreSQL: 2, FastAPI: 2, "Spring Boot": 2, ".NET": 2, Docker: 2, "GitHub Actions": 1, Vercel: 1,
    },
    evidence: [
      "Shipped CastiRo7ek across Flutter, .NET 10 and Next.js portals.",
      "Built SmartDocs AI: FastAPI backend + React dashboard.",
      "Built English Connect Hub: a live React/TypeScript/Vite personal site for an English teacher.",
    ],
    questions: [
      "Walk me through how you split the CastiRo7ek API contract between .NET and Flutter.",
      "How did you decide what runs on-device vs. on the server in SmartDocs AI?",
    ],
    gaps: ["Large-scale traffic tuning", "Payment provider integrations in production"],
  },
  {
    id: "backend",
    label: "Backend / Java Engineer",
    weights: {
      "Spring Boot": 4, "Spring Cloud": 3, Eureka: 2, Gateway: 2, Java: 3, MySQL: 3, ".NET": 2, "C#": 2, PostgreSQL: 2, FastAPI: 2, Docker: 1, Postman: 2, Newman: 1,
    },
    evidence: [
      "AutoHub microservices: Eureka, Gateway, MySQL and the Garage microservice.",
      "ASP.NET Core + EF Core/PostgreSQL API for CastiRo7ek.",
      "FastAPI + SQLite backend for SmartDocs AI.",
    ],
    questions: [
      "How does the AutoHub Gateway behave when a Garage instance is down?",
      "Why did you pick Eureka and Gateway instead of a service mesh for AutoHub?",
    ],
    gaps: ["Kubernetes in production", "Event streaming beyond the SmartDocs Kafka pipeline"],
  },
  {
    id: "mobile",
    label: "Mobile / Flutter Engineer",
    weights: {
      Flutter: 4, Dart: 4, Riverpod: 3, Firebase: 2, "ML Kit": 2, "Next.js": 1, Docker: 1, TypeScript: 1,
    },
    evidence: [
      "CastiRo7ek Flutter app: FR/AR RTL, 3-phase wizard, push notifications.",
      "On-device ML Kit face detection, pose validation and text recognition.",
      "Generated Dart API client from an OpenAPI contract.",
    ],
    questions: [
      "How did you implement RTL layout and Arabic localization for CastiRo7ek?",
      "What trade-offs did on-device ML Kit validation introduce for older devices?",
    ],
    gaps: ["Swift/Kotlin native modules", "App Store release management beyond the built IPA"],
  },
  {
    id: "ai",
    label: "AI / ML Engineer",
    weights: {
      Python: 3, PyTorch: 3, Transformers: 2, RAG: 3, MCP: 2, Evals: 2, OCR: 2, QLoRA: 2, "Scikit-learn": 3, SHAP: 2, Pandas: 2, FastAPI: 2, Docker: 1,
    },
    evidence: [
      "SmartDocs AI: 6-layer RAG + classification + entity extraction pipeline.",
      "Portfolio AI twin: local retrieval, citations, voice I/O and a 113-check Playwright E2E suite.",
      "AML study: 16 clinical cohorts, 15 ensemble variants, SHAP explainability.",
    ],
    questions: [
      "How do you evaluate retrieval quality in SmartDocs AI's RAG pipeline?",
      "How did you prevent data leakage in the 16-cohort ensemble study?",
    ],
    gaps: ["Distributed GPU training at scale", "Production model monitoring over long horizons"],
  },
  {
    id: "agent",
    label: "AI Agent Engineer / Agent Manager",
    weights: {
      MCP: 4, Evals: 4, "Guardrails": 3, "AGENTS.md": 3, "Multi-agent": 3, "Tool use": 3, TypeScript: 2, Python: 2, Docker: 2, "GitHub Actions": 1, Observability: 2,
    },
    evidence: [
      "This portfolio: configured a grounded AI twin with retrieval, citations, voice in/out, guardrails, session state and automated E2E verification.",
      "SmartDocs AI: tool-style pipeline layers with deterministic fallbacks, retrieval evals and offline mode.",
      "Repo-level agent configuration: AGENTS.md rules, reusable skills, subagent model routing and CI checks on every deploy.",
    ],
    questions: [
      "How do you decide which tools an agent may call without human approval, and how do you test that boundary?",
      "Walk me through an eval suite you would add before changing an agent's prompt, tools or model.",
    ],
    gaps: ["Enterprise IdP/SSO agent rollouts", "Large-scale red-team exercises beyond the personal workflow"],
  },
  {
    id: "qa",
    label: "QA Automation Engineer",
    weights: {
      Playwright: 4, Selenium: 4, Postman: 4, Newman: 2, Python: 2, TypeScript: 2, SQLite: 1, "SQL Server": 2, Docker: 1, Jira: 2,
    },
    evidence: [
      "MBM Society PFE: automated functional/regression suites, API and SQL checks.",
      "AutoHub: 30 requests / 53 assertions Newman suite.",
      "CastiRo7ek Playwright checks and SmartDocs test suite.",
    ],
    questions: [
      "How do you decide what belongs in unit vs. end-to-end regression tests?",
      "Describe a bug from the MBM audit platform you tracked from report to fix.",
    ],
    gaps: ["Performance/load testing at scale (k6/Locust)", "Visual regression tooling"],
  },
  {
    id: "devops",
    label: "DevOps / Platform Engineer",
    weights: {
      Docker: 3, "GitHub Actions": 3, Vercel: 2, Linux: 2, Kafka: 2, Spark: 2, Airflow: 2, PostgreSQL: 2, MySQL: 1, "Spring Boot": 1, ".NET": 1,
    },
    evidence: [
      "Docker Compose stacks: SmartDocs Kafka/Airflow, AutoHub services.",
      "CI/CD and production deploy for CastiRo7ek and a personal site for an English teacher (English Connect Hub).",
      "Spark batch and Kafka stream orchestration in SmartDocs AI.",
    ],
    questions: [
      "How would you add zero-downtime deploys to the AutoHub gateway?",
      "What would you monitor first for the SmartDocs Airflow DAG?",
    ],
    gaps: ["Kubernetes/Terraform depth", "On-call incident tooling"],
  },
];

export const questActions = {
  explore: { xp: 10, label: "Opened a case study" },
  cv: { xp: 15, label: "Downloaded the CV" },
  ai: { xp: 15, label: "Asked Virtual Oussama" },
  fit: { xp: 40, label: "Ran a role match" },
  quiz: { xp: 20, label: "Answered a quiz question" },
  contact: { xp: 25, label: "Reached out" },
  terminal: { xp: 5, label: "Used the terminal" },
  theme: { xp: 5, label: "Changed the theme" },
  section: { xp: 10, label: "Explored a section" },
} as const;

export type QuestAction = keyof typeof questActions;

export const quizQuestions = [
  {
    id: "q1",
    question: "What keeps an AI agent safe to run in production when a tool or model fails?",
    options: [
      "A longer system prompt",
      "A bigger model",
      "Guardrails, fallbacks and evals on every tool boundary",
      "Disabling logging",
    ],
    answer: 2,
    explain:
      "Agent configuration that survives production adds explicit approval gates, deterministic fallbacks when a tool or model is unavailable, and an eval suite that runs before every prompt, tool or model change — the same pattern SmartDocs AI uses across its six layers.",
  },
  {
    id: "q2",
    question: "In AutoHub, what role does the Garage microservice play?",
    options: [
      "It renders the front end",
      "It stores payment tokens only",
      "It owns garages, services, mechanics and qualifications behind Eureka + Gateway",
      "It replaces MySQL with a file system",
    ],
    answer: 2,
    explain:
      "Garage is a domain microservice registered with Eureka and routed through the Spring Cloud Gateway; its Postman/Newman flow covers CRUD, nested services, mechanics and qualification checks.",
  },
  {
    id: "q3",
    question: "How does CastiRo7ek validate talent media on device?",
    options: [
      "Manual review only",
      "ML Kit face detection, pose checks and text recognition, plus video compression",
      "A third-party paid moderation API",
      "No validation",
    ],
    answer: 1,
    explain:
      "The Flutter app runs MediaPipe/ML Kit checks on device before upload, so invalid photos and videos are caught before they reach the .NET API.",
  },
];

export const workProcess = [
  {
    step: "Understand",
    detail: "Clarify the user, the constraint and the success metric before choosing tools. Write the flow down as user stories.",
  },
  {
    step: "Architect",
    detail: "Pick boring, proven pieces with explicit fallbacks. Model data first; expose contracts (OpenAPI) before parallel work starts.",
  },
  {
    step: "Build & test",
    detail: "Ship thin vertical slices, automate regression at the API and UI level, and review the diff before merging.",
  },
  {
    step: "Ship & observe",
    detail: "Deploy with CI/CD, verify the live surface, measure Core Web Vitals and prepare a clear handover.",
  },
];
