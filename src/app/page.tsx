import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { Nav } from "@/components/Nav";
import { SceneMount } from "@/components/SceneMount";
import { ScrollUI } from "@/components/ScrollUI";
import { Hero } from "@/components/Hero";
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
import { Footer } from "@/components/Footer";
import { faqs, projects, roles, services, site, skillGroups, certifications, education, spokenLanguages } from "@/data/portfolio";

export const metadata: Metadata = {
  title: "Oussama Ben Belgacem — Full-Stack, DevOps & Applied AI Engineer in Tunis",
  description:
    "Portfolio of Mouhamed Oussama Ben Belgacem, software engineer in Tunis. Freelance full-stack web & mobile apps, Spring Boot microservices, .NET APIs, RAG document AI and QA automation. Download CV, try Atlas AI and run a role-fit match.",
  alternates: { canonical: site.url },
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
      "Software engineer and ESPRIT computer-science student in Tunis, Tunisia, specialising in full-stack web and mobile development, microservices, applied AI/RAG and QA automation.",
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
    sameAs: [site.github, site.linkedin],
  };

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      person,
      {
        "@type": "WebSite",
        "@id": `${site.url}/#website`,
        url: site.url,
        name: `${site.name} — Portfolio`,
        description: "Portfolio and case studies of Mouhamed Oussama Ben Belgacem.",
        inLanguage: "en",
        publisher: { "@id": `${site.url}/#person` },
      },
      {
        "@type": "ProfilePage",
        "@id": `${site.url}/#profilepage`,
        url: site.url,
        name: "Oussama Ben Belgacem — Full-Stack, DevOps & Applied AI Engineer",
        isPartOf: { "@id": `${site.url}/#website` },
        mainEntity: { "@id": `${site.url}/#person` },
        about: { "@id": `${site.url}/#person` },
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
        name: p.title,
        description: p.summary,
        url: p.links[0]?.href ?? `${site.url}/#work`,
        creator: { "@id": `${site.url}/#person` },
        keywords: p.keywords.join(", "),
        dateCreated: p.year,
        genre: p.category,
      })),
      {
        "@type": "FAQPage",
        "@id": `${site.url}/#faq`,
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
      <JsonLd />
      <SceneMount />
      <ScrollUI />
      <Nav />
      <main id="main" className="relative z-10">
        <Hero />
        <About />
        <Work />
        <AtlasAI />
        <section id="fit" className="mx-auto max-w-6xl px-4 pb-4 sm:px-6" aria-label="Role fit matcher">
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
    </>
  );
}

function About() {
  return (
    <section id="about" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <div className="card grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="prose-copy max-w-2xl">
          <p className="section-label mb-2">In plain words</p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ct-text sm:text-3xl">
            Software engineer in Tunis, Tunisia — full-stack, microservices, applied AI and QA automation
          </h2>
          <p className="mt-3">
            Mouhamed Oussama Ben Belgacem is a computer-science engineering student at ESPRIT and a freelance software engineer with a Licence en Informatique from the Faculté des Sciences de Tunis. He builds complete products: React and Next.js interfaces, Flutter mobile apps, Spring Boot and .NET backends, FastAPI AI services and automated test suites.
          </p>
          <p>
            Recent work includes <strong className="text-ct-text">CastiRo7ek</strong>, a live casting platform with a bilingual Flutter app and Next.js recruiter portals; <strong className="text-ct-text">SmartDocs AI</strong> at Legalyz, a six-layer document-intelligence and RAG pipeline; <strong className="text-ct-text">AutoHub</strong>, a Spring Cloud microservices marketplace with a dedicated Garage microservice; and <strong className="text-ct-text">English Connect Hub</strong>, a personal trilingual site built for an English teacher. He has also published a 16-cohort ensemble-learning study for disease prediction.
          </p>
          <p>
            He works in English, French and Arabic, ships with Docker, GitHub Actions and Vercel, and is available for freelance projects and internship or junior engineering roles in Tunisia or remote. Every claim on this page links to a case study, and Atlas AI answers questions with citations from the same content.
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
              <dt className="font-mono text-[10.5px] text-ct-subtext0">{k}</dt>
              <dd className="mt-0.5 text-xs font-medium leading-snug text-ct-text">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
