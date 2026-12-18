# Oussama Ben Belgacem — Portfolio

Personal portfolio of Mouhamed Oussama Ben Belgacem, software engineer in Tunis (full-stack, DevOps, applied AI).

## Stack

Next.js 16 (App Router, Turbopack) · React 19 · Tailwind CSS v4 · Framer Motion (LazyMotion) · Three.js · TypeScript · Vitest · Lighthouse.

## Features

- **Catppuccin theme** — Mocha (dark, default) and Latte (light), persisted to `localStorage`.
- **Scroll-reactive 3D scene** — Three.js wireframe icosahedron that orbits, shifts sides and changes accent color as you move through sections (desktop only, deferred until idle; static for reduced-motion and disabled below 1024px).
- **Case studies** — SmartDocs AI, CastiRo7ek, AutoHub (Spring Cloud microservices incl. Garage microservice), English Connect Hub, AML Ensembles, CheckIni.AI, SiteChecker and Conference App.
- **Atlas AI** — client-side grounded assistant (BM25 retrieval over the same page content) with citations and no network calls.
- **Role-fit matcher** — weighted matching for six engineering roles with evidence, interview questions and honest gaps.
- **Recruiter Quest** — XP, levels, badges, quiz, scroll journey rail, progress bar and a ⌘K terminal palette.
- **SEO / GEO / AEO** — metadata, Open Graph image, JSON-LD (Person, WebSite, ProfilePage, Service, CreativeWork, FAQPage), sitemap, robots, `llms.txt`, `marketing.md` and a one-page CV PDF.
- **Performance** — server components for static sections, lazy-loaded widgets, LazyMotion, no backdrop blur, accessible contrast.

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run test       # vitest (12 tests)
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
```

## Deployment

Deployed on Vercel from `github.com/oussamaOB2/portfolio`. Set `NEXT_PUBLIC_SITE_URL` if the production domain differs from `https://portfolio-two-psi-95.vercel.app`.

## Content

Source of truth: `src/data/portfolio.ts`. CV source: `public/cv.tex` (compile with `pdflatex` to regenerate `public/cv.pdf`).
