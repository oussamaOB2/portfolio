import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ExternalLink, Layers, Target } from "lucide-react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { CaseTracker } from "@/components/CaseTracker";
import { ScrollMotion } from "@/components/ScrollMotion";
import { FloatingChat } from "@/components/FloatingChat";
import { GithubIcon } from "@/components/BrandIcons";
import { projects, site } from "@/data/portfolio";
import { LAST_UPDATED, LAST_UPDATED_LABEL, caseStudyDescription, caseStudyUrl } from "@/lib/seo";

const InterviewMount = dynamic(() => import("@/components/InterviewMount").then((m) => m.InterviewMount), {
  loading: () => null,
});

type CaseStudyProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: CaseStudyProps): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((item) => item.slug === slug);
  if (!project) return {};

  const description = caseStudyDescription(project);
  const title = `${project.title} — ${project.tagline}`;
  const canonical = `/work/${project.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: caseStudyUrl(project.slug),
      title: `${project.title} · ${site.name}`,
      description,
      images: [
        {
          url: "/og.png",
          width: 1200,
          height: 630,
          alt: `${project.title} case study by Oussama Ben Belgacem`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og.png"],
    },
    other: { "article:modified_time": LAST_UPDATED },
  };
}

export default async function CaseStudyPage({ params }: CaseStudyProps) {
  const { slug } = await params;
  const index = projects.findIndex((item) => item.slug === slug);
  const project = projects[index];
  if (!project) notFound();

  const pageUrl = caseStudyUrl(project.slug);
  const previous = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${pageUrl}#work`,
        url: pageUrl,
        name: project.title,
        headline: project.title,
        description: project.summary,
        abstract: project.tagline,
        genre: project.category,
        keywords: project.keywords.join(", "),
        creator: { "@id": `${site.url}/#person` },
        author: { "@id": `${site.url}/#person` },
        dateCreated: `${project.year}-01-01`,
        dateModified: LAST_UPDATED,
        inLanguage: "en",
        isPartOf: { "@id": `${site.url}/#website` },
        mainEntityOfPage: { "@id": pageUrl },
        image: project.images.map((image) => `${site.url}${image.src}`),
        ...(project.links.length > 0 ? { sameAs: project.links.map((link) => link.href) } : {}),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name: "Work", item: `${site.url}/#work` },
          { "@type": "ListItem", position: 3, name: project.title, item: pageUrl },
        ],
      },
      {
        "@type": "WebPage",
        "@id": pageUrl,
        url: pageUrl,
        name: `${project.title} — ${project.tagline}`,
        description: caseStudyDescription(project),
        isPartOf: { "@id": `${site.url}/#website` },
        about: { "@id": `${pageUrl}#work` },
        author: { "@id": `${site.url}/#person` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        dateModified: LAST_UPDATED,
        inLanguage: "en",
        ...(project.images[0]
          ? { primaryImageOfPage: { "@type": "ImageObject", url: `${site.url}${project.images[0].src}` } }
          : {}),
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: [".case-summary", ".case-answer"],
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <CaseTracker slug={project.slug} />
      <Nav />
      <main id="main" className="relative z-10 mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 font-mono text-[11px] text-ct-subtext0">
          <Link href="/" className="hover:text-ct-mauve">
            Home
          </Link>
          <span aria-hidden>/</span>
          <Link href="/#work" className="hover:text-ct-mauve">
            Work
          </Link>
          <span aria-hidden>/</span>
          <span className="text-ct-subtext1">{project.title}</span>
        </nav>

        <header>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-ct-mauve/40 bg-ct-mauve/10 px-2.5 py-0.5 font-mono text-[11px] text-ct-mauve">
              {project.category}
            </span>
            <span className="rounded-full border border-ct-surface1 px-2.5 py-0.5 font-mono text-[11px] text-ct-subtext0">
              {project.status}
            </span>
            <span className="font-mono text-[11px] text-ct-subtext0">{project.year}</span>
            <span className="font-mono text-[11px] text-ct-subtext0">·</span>
            <span className="font-mono text-[11px] text-ct-subtext0">{project.role}</span>
          </div>

          <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">{project.title}</h1>
          <p className="mt-3 text-lg font-medium text-ct-mauve">{project.tagline}</p>
          <p className="case-summary mt-4 max-w-3xl text-base leading-relaxed text-ct-subtext1">{project.summary}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] text-ct-subtext0">
            <time dateTime={LAST_UPDATED}>Updated {LAST_UPDATED_LABEL}</time>
            <span>By Oussama Ben Belgacem · Tunis, Tunisia</span>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {project.links.map((link) => (
              <a key={link.href} href={link.href} target="_blank" rel="noreferrer" className="btn btn-primary">
                {link.label === "GitHub" ? <GithubIcon width={15} height={15} aria-hidden /> : <ExternalLink size={15} aria-hidden />}
                {link.label}
              </a>
            ))}
            <Link href="/#contact" className="btn btn-ghost">
              Talk about a similar project <ArrowUpRight size={15} aria-hidden />
            </Link>
          </div>
        </header>

        {project.images.length > 0 && (
          <div className="mt-8 flex gap-3 overflow-x-auto pb-2">
            {project.images.map((image, i) => (
              <Image
                key={image.src}
                src={image.src}
                alt={image.alt}
                width={image.width}
                height={image.height}
                priority={i === 0}
                sizes="(max-width: 768px) 90vw, 720px"
                className="h-56 w-auto shrink-0 rounded-xl border border-ct-surface0 bg-ct-mantle object-contain sm:h-72"
              />
            ))}
          </div>
        )}

        <section id="answer" className="mt-10 grid gap-4 sm:grid-cols-2" aria-label="Problem and solution" data-scroll-group>
          <div className="card p-5">
            <p className="mb-2 flex items-center gap-1.5 font-mono text-xs text-ct-red">
              <Target size={13} aria-hidden /> Problem
            </p>
            <p className="case-answer text-sm leading-relaxed text-ct-subtext1">{project.problem}</p>
          </div>
          <div className="card p-5">
            <p className="mb-2 flex items-center gap-1.5 font-mono text-xs text-ct-green">
              <Layers size={13} aria-hidden /> Solution
            </p>
            <p className="case-answer text-sm leading-relaxed text-ct-subtext1">{project.solution}</p>
          </div>
        </section>

        <section className="mt-10" aria-labelledby="built-heading">
          <h2 id="built-heading" className="font-display text-2xl font-bold tracking-tight">
            What Oussama built
          </h2>
          <ul className="mt-4 space-y-2.5">
            {project.highlights.map((highlight) => (
              <li key={highlight} className="flex gap-2.5 text-sm leading-relaxed text-ct-subtext1">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ct-mauve" aria-hidden />
                {highlight}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10" aria-labelledby="numbers-heading">
          <h2 id="numbers-heading" className="font-display text-2xl font-bold tracking-tight">
            Key numbers
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" data-scroll-group>
            {project.metrics.map((metric) => (
              <div key={metric.label} className="card p-4">
                <dd className="font-display text-2xl font-bold text-ct-blue">{metric.value}</dd>
                <dt className="mt-0.5 text-xs leading-snug text-ct-subtext0">{metric.label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-10" aria-labelledby="stack-heading">
          <h2 id="stack-heading" className="font-display text-2xl font-bold tracking-tight">
            Stack and technologies
          </h2>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.stack.map((item) => (
              <span key={item} className="chip">
                {item}
              </span>
            ))}
          </div>
        </section>

        <section className="mt-10" aria-labelledby="more-heading">
          <h2 id="more-heading" className="font-display text-2xl font-bold tracking-tight">
            More case studies
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2" data-scroll-group>
            <Link href={`/work/${previous.slug}`} className="card card-hover p-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ct-subtext0">
                <ArrowLeft size={12} aria-hidden /> Previous
              </span>
              <p className="mt-1 font-display text-lg font-bold text-ct-text">{previous.title}</p>
              <p className="mt-1 text-sm text-ct-subtext1">{previous.tagline}</p>
            </Link>
            <Link href={`/work/${next.slug}`} className="card card-hover p-4 text-right">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ct-subtext0">
                Next <ArrowRight size={12} aria-hidden />
              </span>
              <p className="mt-1 font-display text-lg font-bold text-ct-text">{next.title}</p>
              <p className="mt-1 text-sm text-ct-subtext1">{next.tagline}</p>
            </Link>
          </div>
          <div className="mt-5">
            <Link href="/#work" className="btn btn-ghost">
              <ArrowLeft size={15} aria-hidden /> All projects
            </Link>
          </div>
        </section>
      </main>
      <ScrollMotion />
      <div className="relative z-10">
        <Footer />
      </div>
      <FloatingChat />
      <InterviewMount />
    </>
  );
}
