"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Command, Download, Menu, Moon, Sun, X } from "lucide-react";
import { useQuest } from "@/components/QuestProvider";

const links = [
  { id: "work", label: "Work" },
  { id: "atlas", label: "AI Twin" },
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
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState("home");
  const { award, level, state } = useQuest();

  useEffect(() => {
    const stored = localStorage.getItem("ob-portfolio-theme");
    // Sync React state with the theme already applied by the inline head script.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored === "latte") setTheme("latte");
  }, []);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      setScrolled(window.scrollY > 16);
      setProgress(Math.min(Math.max(window.scrollY / max, 0), 1));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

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
      className={`fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-[padding] duration-300 sm:px-5 ${
        scrolled ? "sm:pt-2.5" : "sm:pt-4"
      }`}
    >
      <nav
        aria-label="Main"
        className={`nav-shell relative mx-auto flex h-14 max-w-6xl flex-nowrap items-center justify-between gap-2 whitespace-nowrap rounded-2xl px-3 transition-all duration-300 sm:h-15 sm:px-4 2xl:max-w-7xl ${
          scrolled ? "nav-shell-scrolled" : ""
        }`}
      >
        <Link href="/#home" className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-base font-bold tracking-tight">
          <span className="nav-logo grid h-9 w-9 place-items-center rounded-xl font-mono text-xs font-bold text-ct-crust transition-transform duration-300 group-hover:rotate-6">
            OB
          </span>
          <span className="hidden flex-col leading-none md:flex">
            <span className="text-sm font-bold leading-tight tracking-tight text-ct-text">Oussama Belgacem</span>
            <span className="mt-0.5 font-mono text-xs font-medium text-ct-subtext1">
              software engineer · tunis
            </span>
          </span>
        </Link>

        <ul className="hidden min-w-0 items-center gap-0.5 rounded-full border border-ct-surface0/60 bg-ct-crust/50 p-1 text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] lg:flex xl:gap-1 xl:text-sm">
          {links.map((l) => {
            const isActive = active === l.id;
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => award(`section:${l.id}`, 10, "Explored a section")}
                  className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 font-medium transition-all duration-200 xl:px-3.5 ${
                    isActive
                      ? "nav-pill-active text-ct-text"
                      : "text-ct-subtext1 hover:bg-ct-surface0/50 hover:text-ct-text"
                  }`}
                >
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-ct-mauve shadow-[0_0_8px_var(--ct-mauve)]" aria-hidden />
                  )}
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-terminal"))}
            className="nav-icon-btn hidden h-9 items-center gap-1.5 rounded-xl px-2.5 font-mono text-xs text-ct-subtext1 xl:flex"
            aria-label="Open terminal command palette"
          >
            <Command size={13} aria-hidden />
            <span>K</span>
          </button>

          <Link
            href="/#quest"
            className="nav-xp hidden items-center gap-2 rounded-xl px-2.5 py-2 font-mono text-xs font-medium text-ct-yellow md:flex"
            aria-label={`Recruiter level ${level.current.name} ${state.xp} XP`}
          >
            <span aria-hidden>{level.current.icon}</span>
            <span className="hidden max-w-[7.5rem] truncate min-[1700px]:inline">{level.current.name}</span>
            <span className="font-semibold text-ct-yellow">{state.xp} XP</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="nav-icon-btn grid h-9 w-9 place-items-center rounded-xl text-ct-subtext1"
            aria-label={theme === "mocha" ? "Switch to light palette" : "Switch to dark palette"}
          >
            {theme === "mocha" ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
          </button>

          <a
            href="/cv.pdf"
            download
            onClick={() => award("cv", 15, "Downloaded the CV")}
            className="btn-primary-glow hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold sm:inline-flex"
          >
            CV <Download size={14} aria-hidden />
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="nav-icon-btn grid h-9 w-9 place-items-center rounded-xl text-ct-text lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
          </button>
        </div>

        {/* scroll progress line pinned to the shell bottom */}
        <span className="pointer-events-none absolute inset-x-3 bottom-0 h-px overflow-hidden rounded-full sm:inset-x-4" aria-hidden>
          <span
            className="block h-full origin-left bg-gradient-to-r from-ct-blue via-ct-mauve to-ct-pink"
            style={{ transform: `scaleX(${progress})` }}
          />
        </span>
      </nav>

      {open && (
        <div
          id="mobile-nav"
          className="nav-shell nav-shell-scrolled mx-auto mt-2 max-w-6xl rounded-2xl p-3 lg:hidden"
        >
          <ul className="flex flex-col gap-0.5">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => {
                    setOpen(false);
                    award(`section:${l.id}`, 10, "Explored a section");
                  }}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-sm transition-colors ${
                    active === l.id
                      ? "bg-ct-surface0/60 text-ct-text"
                      : "text-ct-subtext1 hover:bg-ct-surface0/40 hover:text-ct-text"
                  }`}
                >
                  {l.label}
                  <ArrowUpRight size={14} aria-hidden className="text-ct-overlay0" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2 border-t border-ct-surface0/60 pt-3">
            <a
              href="/cv.pdf"
              download
              onClick={() => {
                setOpen(false);
                award("cv", 15, "Downloaded the CV");
              }}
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
