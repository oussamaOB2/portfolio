import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { Intro3D } from "@/components/Intro3D";
import { Nav } from "@/components/Nav";
import { SceneMount } from "@/components/SceneMount";
import { StageCaption } from "@/components/StageCaption";
import { UnderTheHood } from "@/components/UnderTheHood";
import { ScrollMotion } from "@/components/ScrollMotion";
import { ScrollUI } from "@/components/ScrollUI";
import { Hero } from "@/components/Hero";
import { CinematicStory } from "@/components/CinematicStory";
import { Experience } from "@/components/Experience";
import { Skills } from "@/components/Skills";

const HiringBrief = dynamic(() => import("@/components/HiringBrief").then((m) => m.HiringBrief), {
  loading: () => <div className="mx-auto h-[260px] max-w-6xl px-4 py-6 sm:px-6" aria-hidden />,
});

const Work = dynamic(() => import("@/components/Work").then((m) => m.Work), {
  loading: () => <div className="mx-auto h-[720px] max-w-6xl px-4 py-20 sm:px-6" aria-hidden />,
});
const Contact = dynamic(() => import("@/components/Contact").then((m) => m.Contact), {
  loading: () => <div className="mx-auto h-[640px] max-w-6xl px-4 py-20 sm:px-6" aria-hidden />,
});
const AtlasAI = dynamic(() => import("@/components/AtlasAI").then((m) => m.AtlasAI), {
  loading: () => <div className="mx-auto h-[520px] max-w-6xl px-4 py-20 sm:px-6" aria-hidden />,
});
const RoleMatch = dynamic(() => import("@/components/RoleMatch").then((m) => m.RoleMatch), {
  loading: () => <div className="mx-auto h-[320px] max-w-6xl px-4 py-6 sm:px-6" aria-hidden />,
});
const Quest = dynamic(() => import("@/components/Quest").then((m) => m.Quest), {
  loading: () => <div className="mx-auto h-[420px] max-w-6xl px-4 py-20 sm:px-6" aria-hidden />,
});
const TerminalPalette = dynamic(() => import("@/components/TerminalPalette").then((m) => m.TerminalPalette), {
  loading: () => null,
});
const FloatingChat = dynamic(() => import("@/components/FloatingChat").then((m) => m.FloatingChat), {
  loading: () => null,
});
const InterviewMount = dynamic(() => import("@/components/InterviewMount").then((m) => m.InterviewMount), {
  loading: () => null,
});
import { Footer } from "@/components/Footer";
import { faqs, projects, roles, services, site, skillGroups, certifications, education, spokenLanguages } from "@/data/portfolio";
import { LAST_UPDATED, caseStudyUrl } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Oussama Ben Belgacem — Full-Stack, DevOps, AI Agent & Applied AI Engineer in Tunis",
  description:
    "Portfolio of Mouhamed Oussama Ben Belgacem, software engineer in Tunis. Full-stack web & mobile apps, Spring Boot microservices, RAG document AI, AI agent management & configuration (MCP, skills, guardrails, evals) and QA automation. Download CV, try the AI twin and run a role-fit match.",
  alternates: {
    canonical: site.url,
    types: { "application/rss+xml": [{ url: `${site.url}/feed.xml`, title: `${site.name} — Case studies` }] },
  },
};

function JsonLd() {
  const person = {
    "@type": "Person",
    "@id": `${site.url}/#person`,
    name: site.name,
    alternateName: ["Oussama Belgacem", "Oussama Ben Belgacem"],
    url: site.url,
    image: `${site.url}/avatar.png`,
    email: `mailto:${site.email}`,
    telephone: site.phone,
    jobTitle: "Software Engineer",
    description:
      "Software engineer and ESPRIT computer-science student in Tunis, Tunisia, specialising in full-stack web and mobile development, microservices, applied AI/RAG, AI agent management and configuration (MCP, skills, guardrails, evals) and QA automation.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Tunis",
      addressRegion: "Tunis",
      addressCountry: "TN",
    },
    alumniOf: education.map((e) => ({
      "@type": "EducationalOrganization",
      name: e.school,
    })),
    knowsLanguage: spokenLanguages.map((l) => ({ "@type": "Language", name: l.name })),
    knowsAbout: skillGroups.flatMap((g) => g.items.map((i) => i.name)),
    hasCredential: certifications.map((c) => ({
      "@type": "EducationalOccupationalCredential",
      name: c.name,
      description: c.detail,
    })),
    sameAs: [site.github, site.linkedin, "https://github.com/oussamaOB2/oussamaOB2"],
    hasOccupation: {
      "@type": "Occupation",
      name: "Software Engineer",
      occupationLocation: { "@type": "City", name: "Tunis" },
      skills: "Full-stack web and mobile development, microservices, applied AI/RAG, AI agent configuration (MCP, skills, guardrails, evals, observability), QA automation",
    },
    worksFor: {
      "@type": "Organization",
      name: "Independent · Freelance",
      url: site.url,
    },
  };

  const professionalService = {
    "@type": "ProfessionalService",
    "@id": `${site.url}/#service`,
    name: "Oussama Ben Belgacem — Freelance Software Engineering",
    url: site.url,
    image: `${site.url}/og.png`,
    description:
      "Freelance software engineering in Tunis and remote: full-stack web and mobile products, Spring Boot and .NET microservices, applied AI/RAG pipelines and QA automation.",
    provider: { "@id": `${site.url}/#person` },
    founder: { "@id": `${site.url}/#person` },
    telephone: site.phone,
    email: `mailto:${site.email}`,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: site.phone,
      email: site.email,
      url: site.whatsapp,
      availableLanguage: ["English", "French", "Arabic"],
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Tunis",
      addressRegion: "Tunis",
      addressCountry: "TN",
    },
    areaServed: [
      { "@type": "Country", name: "Tunisia" },
      { "@type": "Place", name: "Remote / Worldwide" },
    ],
    availableLanguage: ["English", "French", "Arabic"],
    knowsLanguage: ["ar", "fr", "en"],
    sameAs: [site.github, site.linkedin],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Engineering services",
      itemListElement: services.map((s) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: s.title,
          description: s.detail,
          serviceType: s.title,
          provider: { "@id": `${site.url}/#person` },
          areaServed: ["Tunisia", "Remote"],
        },
      })),
    },
  };

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      person,
      professionalService,
      {
        "@type": "WebSite",
        "@id": `${site.url}/#website`,
        url: site.url,
        name: `${site.name} — Portfolio`,
        description: "Portfolio and case studies of Mouhamed Oussama Ben Belgacem.",
        inLanguage: "en",
        publisher: { "@id": `${site.url}/#person` },
        dateModified: LAST_UPDATED,
      },
      {
        "@type": "ProfilePage",
        "@id": `${site.url}/#profilepage`,
        url: site.url,
        name: "Oussama Ben Belgacem — Full-Stack, DevOps, AI Agent & Applied AI Engineer",
        description:
          "Portfolio of Mouhamed Oussama Ben Belgacem, a software engineer in Tunis: full-stack web and mobile, microservices, applied AI/RAG and QA automation.",
        isPartOf: { "@id": `${site.url}/#website` },
        mainEntity: { "@id": `${site.url}/#person` },
        about: { "@id": `${site.url}/#person` },
        dateModified: LAST_UPDATED,
        inLanguage: "en",
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: ["#about h2", "#about p"],
        },
      },
      ...services.map((s) => ({
        "@type": "Service",
        name: s.title,
        description: s.detail,
        provider: { "@id": `${site.url}/#person` },
        areaServed: ["Tunisia", "Remote"],
        serviceType: s.title,
      })),
      ...projects.map((p) => ({
        "@type": "CreativeWork",
        "@id": `${caseStudyUrl(p.slug)}#work`,
        name: p.title,
        headline: p.title,
        description: p.summary,
        url: caseStudyUrl(p.slug),
        mainEntityOfPage: caseStudyUrl(p.slug),
        creator: { "@id": `${site.url}/#person` },
        author: { "@id": `${site.url}/#person` },
        keywords: p.keywords.join(", "),
        dateCreated: `${p.year}-01-01`,
        dateModified: LAST_UPDATED,
        genre: p.category,
        inLanguage: "en",
        ...(p.links.length > 0 ? { sameAs: p.links.map((l) => l.href) } : {}),
      })),
      {
        "@type": "FAQPage",
        "@id": `${site.url}/#faq`,
        dateModified: LAST_UPDATED,
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "ItemList",
        name: "Engineering roles matched by the portfolio",
        itemListElement: roles.map((r, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: r.label,
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}

export default function Home() {
  return (
    <>
      <Intro3D />
      <JsonLd />
      <SceneMount />
      <StageCaption />
      <ScrollMotion />
      <ScrollUI />
      <Nav />
      <main id="main" className="relative z-10">
        <Hero />
        <CinematicStory />
        <About />
        <Work />
        <AtlasAI />
        <section id="fit" data-cinema className="mx-auto max-w-6xl px-4 pb-4 sm:px-6" aria-label="Role fit matcher">
          <RoleMatch />
        </section>
        <Experience />
        <Skills />
        <Quest />
        <HiringBrief />
        <Contact />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>
      <TerminalPalette />
      <FloatingChat />
      <InterviewMount />
      <UnderTheHood />
    </>
  );
}

function About() {
  return (
    <section id="about" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <div className="card grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.3fr_0.7fr]" data-journey data-split>
        <div className="prose-copy max-w-2xl">
          <p className="section-label mb-2">In plain words</p>
          <h2 className="type-h2-sm text-ct-text">
            Software engineer in Tunis, Tunisia — full-stack, microservices, AI agent management and applied AI
          </h2>
          <p className="type-lead mt-3">
            <strong className="text-ct-text">Short answer:</strong> Mouhamed Oussama Ben Belgacem is a freelance software engineer and ESPRIT engineering student in Tunis, Tunisia. He builds full-stack web and mobile apps, Spring Boot and .NET microservices, applied AI and RAG document pipelines, configures AI agents (MCP tools, skills, AGENTS.md rules, guardrails, evals, observability) and writes automated QA suites — available for freelance projects and internships in Tunisia or remote.
          </p>
          <p className="mt-3">
            Mouhamed Oussama Ben Belgacem is a computer-science engineering student at ESPRIT and a freelance software engineer with a Licence en Informatique from the Faculté des Sciences de Tunis. He builds complete products: React and Next.js interfaces, Flutter mobile apps, Spring Boot and .NET backends, FastAPI AI services and automated test suites.
          </p>
          <p>
            Recent work includes <strong className="text-ct-text">CastiRo7ek</strong>, a live casting platform with a bilingual Flutter app and Next.js recruiter portals; <strong className="text-ct-text">SmartDocs AI</strong> at Legalyz, a six-layer document-intelligence and RAG pipeline; <strong className="text-ct-text">AutoHub</strong>, a Spring Cloud microservices marketplace with a dedicated Garage microservice; and <strong className="text-ct-text">English Connect Hub</strong>, a personal trilingual site built for an English teacher. He has also published a 16-cohort ensemble-learning study for disease prediction.
          </p>
          <p>
            He works in English, French and Arabic, ships with Docker, GitHub Actions and Vercel, and is available for freelance projects and internship or junior engineering roles in Tunisia or remote. Every claim on this page links to a case study, and Virtual Oussama answers questions with citations from the same content.
          </p>
          <p className="mt-5 font-mono text-xs text-ct-subtext0">
            Last updated <time dateTime={LAST_UPDATED}>December 19, 2026</time> · Based in Tunis, Tunisia · Available remote worldwide
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-3 self-start">
          {[
            ["Based in", "Tunis, Tunisia"],
            ["Education", "ESPRIT · Ingénieur Informatique"],
            ["Experience", "CastiRo7ek · Legalyz · MBM Society"],
            ["Availability", "Freelance & internships"],
            ["Languages", "Arabic · French · English"],
            ["Focus", "Web · Mobile · Microservices · AI · QA"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-ct-surface0/70 bg-ct-mantle/50 px-3 py-2.5">
              <dt className="type-meta">{k}</dt>
              <dd className="mt-1 text-[13.5px] font-medium leading-snug text-ct-text">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
