"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m as motion } from "framer-motion";
import { Terminal, X } from "lucide-react";
import { useQuest } from "@/components/QuestProvider";
import { answerQuestion } from "@/lib/assistant";

type Line = { kind: "input" | "output" | "error"; text: string };

const HELP = `Available commands:
  help                 show this help
  whoami               quick bio
  projects             list case studies
  project <slug>       open a project case study
  skills               list skill groups
  experience           work history summary
  contact              how to reach Oussama
  ask <question>       ask Atlas AI
  goto <section>       scroll to home | work | atlas | experience | skills | quest | contact
  theme                toggle Catppuccin Mocha / Latte
  cv                   download the one-page CV
  clear                clear the terminal
  exit                 close the terminal`;

export function TerminalPalette() {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([
    { kind: "output", text: "Welcome to oussama.dev terminal. Type 'help' to list commands." },
  ]);
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { award, markContacted } = useQuest();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-terminal", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-terminal", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [lines]);

  const push = (newLines: Line[]) => setLines((prev) => [...prev, ...newLines]);

  const run = useMemo(
    () =>
      (raw: string) => {
        const cmd = raw.trim();
        if (!cmd) return;
        push([{ kind: "input", text: `$ ${cmd}` }]);
        const [name, ...rest] = cmd.split(/\s+/);
        const arg = rest.join(" ").trim();
        const lower = name.toLowerCase();

        switch (lower) {
          case "help":
            push([{ kind: "output", text: HELP }]);
            break;
          case "whoami":
            push([
              {
                kind: "output",
                text: "Mouhamed Oussama Ben Belgacem — Software Engineer · Full-Stack · DevOps · Applied AI\nLocation: Tunis, Tunisia · Open to freelance & internships\nLanguages: Arabic (native), French B2, English B2",
              },
            ]);
            break;
          case "projects":
            push([
              {
                kind: "output",
                text: "smartdocs-ai · castiro7ek · autohub · english-connect-hub · aml-ensemble-disease · checkini-ai · sitechecker · conference-app\nUse: project <slug>",
              },
            ]);
            break;
          case "project": {
            const slug = arg.toLowerCase().replace(/\s+/g, "-");
            const valid = [
              "smartdocs-ai",
              "castiro7ek",
              "autohub",
              "english-connect-hub",
              "aml-ensemble-disease",
              "checkini-ai",
              "sitechecker",
              "conference-app",
            ];
            if (valid.includes(slug)) {
              document.getElementById(`work`)?.scrollIntoView({ behavior: "smooth" });
              window.dispatchEvent(new CustomEvent("open-project", { detail: slug }));
              push([{ kind: "output", text: `Opening case study: ${slug}` }]);
            } else {
              push([{ kind: "error", text: `Unknown project '${arg}'. Run 'projects' to list them.` }]);
            }
            break;
          }
          case "skills":
            push([
              {
                kind: "output",
                text: "Frontend/Mobile: React, Next.js, TypeScript, Tailwind, Flutter, Angular\nBackend: Spring Boot/Cloud, .NET/C#, FastAPI, Python, REST/OpenAPI\nData: PostgreSQL, MySQL, SQL Server, SQLite\nAI/ML: PyTorch, Transformers, RAG, QLoRA, Scikit-learn, SHAP, OCR\nDevOps/QA: Docker, GitHub Actions, Vercel, Playwright, Selenium, Postman, Kafka, Spark, Airflow",
              },
            ]);
            break;
          case "experience":
            push([
              {
                kind: "output",
                text: "CastiRo7ek — Freelance Full-Stack Engineer (1.5 months)\nLegalyz — AI Software Engineering Intern — SmartDocs AI (Summer 2025)\nMBM Society — QA Automation Engineer Intern, PFE (Feb–May 2025)\nOoredoo Tunisia — IT Intern (Jun 2024)",
              },
            ]);
            break;
          case "contact":
            push([
              {
                kind: "output",
                text: "Email: oussamabbelgacem@gmail.com\nPhone: +216 55 435 015\nLinkedIn: linkedin.com/in/oussama-belgacem-6786991a6\nGitHub: github.com/oussamaOB2\nCV: /cv.pdf",
              },
            ]);
            markContacted();
            break;
          case "ask": {
            if (!arg) {
              push([{ kind: "error", text: "Usage: ask <your question>" }]);
              break;
            }
            const res = answerQuestion(arg);
            award("ai", 15, "Asked Atlas AI");
            push([{ kind: "output", text: res.text }]);
            break;
          }
          case "goto": {
            const target = arg.toLowerCase();
            const valid = ["home", "work", "atlas", "experience", "skills", "quest", "contact"];
            if (valid.includes(target)) {
              document.getElementById(target)?.scrollIntoView({ behavior: "smooth" });
              setOpen(false);
            } else {
              push([{ kind: "error", text: `Unknown section '${arg}'. Try: ${valid.join(", ")}` }]);
            }
            break;
          }
          case "theme": {
            const next = document.documentElement.getAttribute("data-theme") === "latte" ? "mocha" : "latte";
            document.documentElement.setAttribute("data-theme", next);
            try {
              localStorage.setItem("ob-portfolio-theme", next);
            } catch {
              // ignore
            }
            award("theme", 5, "Changed the theme");
            push([{ kind: "output", text: `Theme switched to ${next}.` }]);
            break;
          }
          case "cv": {
            const a = document.createElement("a");
            a.href = "/cv.pdf";
            a.download = "Oussama-Ben-Belgacem-CV.pdf";
            a.click();
            award("cv", 15, "Downloaded the CV");
            push([{ kind: "output", text: "Downloading Oussama-Ben-Belgacem-CV.pdf …" }]);
            break;
          }
          case "clear":
            setLines([]);
            break;
          case "exit":
            setOpen(false);
            break;
          default:
            push([{ kind: "error", text: `Command not found: ${name}. Type 'help'.` }]);
        }
        award("terminal", 5, "Used the terminal");
      },
    [award, markContacted],
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 hidden items-center gap-2 rounded-full border border-ct-surface1 bg-ct-mantle/90 px-3.5 py-2.5 font-mono text-xs text-ct-subtext1 shadow-lg transition-colors hover:border-ct-green hover:text-ct-green sm:flex"
        aria-label="Open terminal palette ⌘K"
      >
        <Terminal size={14} aria-hidden /> <span>⌘K</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-start justify-center bg-ct-crust/80 p-3 pt-[10vh] sm:p-6 sm:pt-[12vh]"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Portfolio terminal"
          >
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="terminal w-full max-w-2xl shadow-2xl"
            >
              <div className="terminal-bar flex items-center gap-2 px-4 py-2.5">
                <Terminal size={13} className="text-ct-green" aria-hidden />
                <span className="font-mono text-xs text-ct-subtext0">oussama@portfolio: ~</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="ml-auto grid h-6 w-6 place-items-center rounded text-ct-subtext0 hover:text-ct-red"
                  aria-label="Close terminal"
                >
                  <X size={14} aria-hidden />
                </button>
              </div>

              <div ref={scrollRef} className="h-[300px] space-y-1.5 overflow-y-auto px-4 py-3 font-mono text-[12.5px] leading-relaxed sm:h-[340px]">
                {lines.map((l, i) => (
                  <pre
                    key={i}
                    className={`whitespace-pre-wrap break-words ${
                      l.kind === "input" ? "text-ct-green" : l.kind === "error" ? "text-ct-red" : "text-ct-subtext1"
                    }`}
                  >
                    {l.text}
                  </pre>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(input);
                  setInput("");
                }}
                className="flex items-center gap-2 border-t border-ct-surface0/70 px-4 py-3"
              >
                <span className="font-mono text-xs text-ct-mauve">$</span>
                <label htmlFor="terminal-input" className="sr-only">
                  Terminal command
                </label>
                <input
                  ref={inputRef}
                  id="terminal-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="type a command…"
                  className="min-w-0 flex-1 bg-transparent font-mono text-[12.5px] text-ct-text placeholder:text-ct-subtext0 focus:outline-none"
                />
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
