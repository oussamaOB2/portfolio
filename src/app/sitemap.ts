import type { MetadataRoute } from "next";
import { projects, site } from "@/data/portfolio";
import { LAST_UPDATED, caseStudyUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date(LAST_UPDATED);
  return [
    { url: site.url, lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...projects.map((p) => ({
      url: caseStudyUrl(p.slug),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${site.url}/cv.pdf`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site.url}/feed.xml`, lastModified: now, changeFrequency: "weekly", priority: 0.4 },
  ];
}
