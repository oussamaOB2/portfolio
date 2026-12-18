"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Command, Download, Menu, Moon, Sun, X } from "lucide-react";
import { useQuest } from "@/components/QuestProvider";

const links = [
  { id: "work", label: "Work" },
  { id: "atlas", label: "Atlas AI" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "quest", label: "Recruiter Quest" },
  { id: "contact", label: "Contact" },
].map((l) => ({ ...l, href: `/#${l.id}` }));

const sections = ["home", "work", "atlas", "experience", "skills", "quest", "contact"];

export function Nav() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"mocha" | "latte">("mocha");
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("home");
  const { award, level, state } = useQuest();

  useEffect(() => {
    const stored = localStorage.getItem("ob-portfolio-theme");
    // Sync React state with the theme already applied by the inline head script.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored === "latte") setTheme("latte");
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    for (const id of sections) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const toggleTheme = () => {
    const next = theme === "mocha" ? "latte" : "mocha";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("ob-portfolio-theme", next);
    } catch {
      // ignore
    }
    award("theme", 5, "Changed the theme");
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all ${
        scrolled ? "border-b border-ct-surface0/70 bg-ct-base/85" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6" aria-label="Main">
        <Link href="/#home" className="flex items-center gap-2 font-display text-base font-bold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-ct-mauve/40 bg-ct-mantle font-mono text-xs text-ct-mauve">
            OB
          </span>
          <span className="hidden md:inline">
            oussama belgacem
          </span>
        </Link>

        <ul className="hidden items-center gap-0.5 rounded-full border border-ct-surface0/70 bg-ct-mantle/70 px-1.5 py-1 text-sm lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={() => award(`section:${l.id}`, 10, "Explored a section")}
                className={`rounded-full px-3 py-1.5 transition-colors ${
                  active === l.id
                    ? "bg-ct-surface0 text-ct-text"
                    : "text-ct-subtext0 hover:text-ct-text"
                }`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-terminal"))}
            className="hidden items-center gap-1.5 rounded-lg border border-ct-surface1 px-2.5 py-1.5 font-mono text-xs text-ct-subtext0 transition-colors hover:border-ct-blue hover:text-ct-blue sm:flex"
            aria-label="Open terminal command palette"
          >
            <Command size={13} aria-hidden />
            <span>K</span>
          </button>

          <Link
            href="/#quest"
            className="hidden items-center gap-2 rounded-lg border border-ct-yellow/30 bg-ct-yellow/10 px-2.5 py-1.5 font-mono text-xs text-ct-yellow transition-colors hover:border-ct-yellow/60 md:flex"
            aria-label={`Recruiter level ${level.current.name} ${state.xp} XP`}
          >
            <span aria-hidden>{level.current.icon}</span>
            <span>{level.current.name}</span>
            <span className="text-ct-yellow/70">{state.xp} XP</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="grid h-9 w-9 place-items-center rounded-lg border border-ct-surface1 text-ct-subtext1 transition-colors hover:border-ct-mauve hover:text-ct-mauve"
            aria-label={theme === "mocha" ? "Switch to light palette" : "Switch to dark palette"}
          >
            {theme === "mocha" ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
          </button>

          <a
            href="/cv.pdf"
            download
            onClick={() => award("cv", 15, "Downloaded the CV")}
            className="hidden items-center gap-1.5 rounded-lg bg-ct-mauve px-3 py-2 text-sm font-semibold text-ct-crust transition-colors hover:bg-ct-lavender sm:inline-flex"
          >
            CV <Download size={14} aria-hidden />
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-ct-surface1 text-ct-text lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-ct-surface0 bg-ct-base/95 px-4 pb-4 pt-2 lg:hidden">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-3 text-sm text-ct-subtext1 hover:bg-ct-mantle hover:text-ct-text"
                >
                  {l.label}
                  <ArrowUpRight size={14} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <a
              href="/cv.pdf"
              download
              onClick={() => award("cv", 15, "Downloaded the CV")}
              className="btn btn-primary flex-1"
            >
              Download CV
            </a>
            <Link href="/#contact" onClick={() => setOpen(false)} className="btn btn-ghost flex-1">
              Contact
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
