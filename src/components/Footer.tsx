import { site } from "@/data/portfolio";
import { WhatsappIcon } from "@/components/BrandIcons";

export function Footer() {
  const year = 2026;
  return (
    <footer className="border-t border-ct-surface0/70 bg-ct-mantle/30">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-9 text-xs leading-relaxed text-ct-subtext0 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-[13px]">
        <p>
          © {year} {site.name}. Built with Next.js, Tailwind CSS, Three.js and configured AI agents (MCP, skills, evals) · deployed on{" "}
          <a href="https://vercel.com" target="_blank" rel="noreferrer" className="link-underline">
            Vercel
          </a>
        </p>
        <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
          <a href={`mailto:${site.email}`} className="hover:text-ct-mauve">
            email
          </a>
          <a
            href={site.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-ct-green"
            aria-label="Chat on WhatsApp"
          >
            <WhatsappIcon width={13} height={13} aria-hidden /> whatsapp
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
        </div>
      </div>
    </footer>
  );
}
