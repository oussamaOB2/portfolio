import { projects, site } from "@/data/portfolio";

export function Footer() {
  const year = 2026;
  return (
    <footer className="border-t border-ct-surface0/70 bg-ct-mantle/30">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-ct-subtext0 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          © {year} {site.name}. Built with Next.js, Tailwind CSS and Three.js · deployed on{" "}
          <a href="https://vercel.com" target="_blank" rel="noreferrer" className="link-underline">
            Vercel
          </a>
        </p>
        <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
          <a href={`mailto:${site.email}`} className="hover:text-ct-mauve">
            email
          </a>
          <a href={site.github} target="_blank" rel="noreferrer" className="hover:text-ct-mauve">
            github
          </a>
          <a href={site.linkedin} target="_blank" rel="noreferrer" className="hover:text-ct-mauve">
            linkedin
          </a>
          <a href="/cv.pdf" download className="hover:text-ct-mauve">
            cv.pdf
          </a>
          <a href="#brief" className="hover:text-ct-mauve">
            hiring brief
          </a>
          <a href="/llms.txt" className="hover:text-ct-mauve">
            llms.txt
          </a>
          <a href="/feed.xml" className="hover:text-ct-mauve">
            rss
          </a>
          <a href="/sitemap.xml" className="hover:text-ct-mauve">
            sitemap
          </a>
        </div>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-6 font-mono text-[10.5px] leading-relaxed text-ct-subtext0 sm:px-6">
        Projects: {projects.map((p) => p.title).join(" · ")}. Keywords: full-stack developer Tunisia, freelance software engineer Tunis, Next.js developer, Flutter developer, Spring Boot microservices, RAG document AI, QA automation.
      </p>
    </footer>
  );
}
