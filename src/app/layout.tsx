import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";
import "./journey.css";
import "./motion.css";
import "./unify.css";
import "./journey-story.css";
import { QuestProvider } from "@/components/QuestProvider";
import { site } from "@/data/portfolio";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

const title = "Oussama Ben Belgacem — Full-Stack, DevOps, AI Agent & Applied AI Engineer";
const description =
  "Portfolio of Mouhamed Oussama Ben Belgacem, software engineer in Tunis: full-stack web & mobile apps (Next.js, Flutter, Spring Boot, .NET, FastAPI), AI agent management & configuration (MCP, skills, guardrails, evals), applied AI & RAG pipelines, microservices and QA automation. Open to freelance and internships.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: title,
    template: "%s · Oussama Ben Belgacem",
  },
  description,
  keywords: [
    "Oussama Ben Belgacem",
    "Mouhamed Oussama Ben Belgacem",
    "software engineer Tunis",
    "full-stack developer Tunisia",
    "freelance developer Tunisie",
    "Next.js developer Tunisia",
    "Flutter developer Tunisia",
    "Spring Boot microservices",
    "AI RAG developer",
    "AI agent engineer Tunisia",
    "AI agent management",
    "MCP server configuration",
    "agent evals guardrails",
    "AI agent orchestration",
    "DevOps engineer Tunisia",
    "QA automation Playwright",
    "SmartDocs AI",
    "CastiRo7ek",
    "AutoHub microservices",
    "ESPRIT engineer",
  ],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  alternates: { canonical: "/" },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["fr_FR", "ar_TN"],
    url: site.url,
    siteName: `${site.name} — Portfolio`,
    title,
    description,
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Oussama Ben Belgacem — Software Engineer portfolio terminal card",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  category: "technology",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#1e1e2e" },
    { media: "(prefers-color-scheme: light)", color: "#eff1f5" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
};

const themeScript = `(() => {
  try {
    const t = localStorage.getItem("ob-portfolio-theme");
    document.documentElement.setAttribute("data-theme", t === "latte" ? "latte" : "mocha");
  } catch {}
  try {
    if (sessionStorage.getItem("ob-portfolio-intro-seen") === "1") document.documentElement.dataset.intro = "off";
  } catch {}
})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="mocha"
      suppressHydrationWarning
      className={`${bricolage.variable} ${manrope.variable} ${jetbrains.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <noscript>
          <style>{`.intro-root{display:none!important}`}</style>
        </noscript>
      </head>
      <body className="min-h-screen bg-ct-base text-ct-text antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-ct-mauve focus:px-4 focus:py-2 focus:text-ct-crust"
        >
          Skip to content
        </a>
        <QuestProvider>{children}</QuestProvider>
      </body>
    </html>
  );
}
