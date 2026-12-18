import type { MetadataRoute } from "next";
import { site } from "@/data/portfolio";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name} — Software Engineer Portfolio`,
    short_name: site.shortName,
    description:
      "Portfolio and case studies of Mouhamed Oussama Ben Belgacem: full-stack web and mobile, microservices, applied AI/RAG and QA automation.",
    start_url: "/",
    display: "standalone",
    background_color: "#1e1e2e",
    theme_color: "#1e1e2e",
    lang: "en",
    categories: ["portfolio", "technology", "developer"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
