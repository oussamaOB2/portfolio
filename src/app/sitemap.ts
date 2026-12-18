import type { MetadataRoute } from "next";
import { projects, site } from "@/data/portfolio";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const hash = (slug: string) => ({ url: `${site.url}/#work-${slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 });
  return [
    { url: site.url, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/cv.pdf`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    ...projects.map((p) => hash(p.slug)),
  ];
}
