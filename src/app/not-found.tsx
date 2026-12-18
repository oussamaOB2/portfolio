import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative z-10 mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 text-center">
      <p className="section-label mb-3">404</p>
      <h1 className="font-display text-4xl font-bold tracking-tight">This page was deleted by a passing bug.</h1>
      <p className="mt-3 text-ct-subtext1">The portfolio lives at the root. Head back home to explore the case studies.</p>
      <Link href="/" className="btn btn-primary mt-6">
        Back to portfolio
      </Link>
    </main>
  );
}
