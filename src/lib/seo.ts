import type { Project } from "@/data/portfolio";
import { site } from "@/data/portfolio";

export const LAST_UPDATED = "2026-12-18";
export const LAST_UPDATED_LABEL = "December 18, 2026";

export function caseStudyUrl(slug: string): string {
  return `${site.url}/work/${slug}`;
}

export function caseStudyDescription(project: Project): string {
  const base = `${project.title}: ${project.tagline} Built by Oussama Ben Belgacem with ${project.stack.slice(0, 5).join(", ")}.`;
  if (base.length <= 158) return base;
  const cut = base.slice(0, 155);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
