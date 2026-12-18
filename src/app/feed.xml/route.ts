import { projects, site } from "@/data/portfolio";
import { LAST_UPDATED, caseStudyUrl, escapeXml } from "@/lib/seo";

export function GET() {
  const items = projects
    .map(
      (project) => `    <item>
      <title>${escapeXml(`${project.title} — ${project.tagline}`)}</title>
      <link>${escapeXml(caseStudyUrl(project.slug))}</link>
      <guid isPermaLink="true">${escapeXml(caseStudyUrl(project.slug))}</guid>
      <pubDate>${new Date(LAST_UPDATED).toUTCString()}</pubDate>
      <description>${escapeXml(project.summary)}</description>
    </item>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${site.name} — Case studies`)}</title>
    <link>${escapeXml(`${site.url}/#work`)}</link>
    <atom:link href="${escapeXml(`${site.url}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <description>Case studies from Oussama Ben Belgacem: full-stack, microservices, applied AI and QA automation.</description>
    <language>en</language>
    <lastBuildDate>${new Date(LAST_UPDATED).toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
