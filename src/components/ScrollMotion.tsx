"use client";

import { useEffect } from "react";

/**
 * Scroll-driven card motion: ties each card's transform (enter offset, 3D tilt,
 * scale, parallax drift) and glow to its position in the viewport, with a
 * per-card stagger inside every [data-scroll-group]. Elements marked
 * [data-scroll-card] animate on their own.
 *
 * Writes CSS custom properties only (individual translate/rotate/scale in
 * globals.css). Setup is deferred until after first paint so it never adds to
 * initial hydration cost. Fully skipped when the visitor prefers reduced motion.
 */

type MotionItem = {
  el: HTMLElement;
  delay: number;
  top: number;
  height: number;
  live: boolean;
  lastY: number;
  lastX: number;
  lastTilt: number;
  lastScale: number;
  lastGlow: number;
};

const clamp = (min: number, max: number, v: number) => (v < min ? min : v > max ? max : v);

/** A section marked [data-cinema] receives --cin-p (0→1 through it) and --cin-c (-1→1 centre offset). */
type CinemaItem = {
  el: HTMLElement;
  top: number;
  height: number;
  lastP: number;
  lastC: number;
};

let rescanCallback: (() => void) | null = null;

/** Re-observe [data-cin-reveal] elements mounted after initial scroll setup. */
export function rescanCinemaReveals() {
  rescanCallback?.();
}

export function ScrollMotion() {
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let items: MotionItem[] = [];
    let cinema: CinemaItem[] = [];
    let raf = 0;
    let collectTimer = 0;
    let startTimer = 0;
    let observer: MutationObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let revealObserver: IntersectionObserver | null = null;
    let active = false;

    const root = document.documentElement;

    const resetOld = () => {
      for (const old of Array.from(document.querySelectorAll<HTMLElement>("[data-sm-item]"))) {
        old.removeAttribute("data-sm-item");
        old.removeAttribute("data-sm-live");
        old.style.removeProperty("--sm-ay");
        old.style.removeProperty("--sm-x");
        old.style.removeProperty("--sm-y");
        old.style.removeProperty("--sm-tilt");
        old.style.removeProperty("--sm-scale");
        old.style.removeProperty("--sm-glow");
        delete old.dataset.smDir;
      }
      for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-cinema]"))) {
        el.style.removeProperty("--cin-p");
        el.style.removeProperty("--cin-c");
      }
    };

    const measure = () => {
      const sy = window.scrollY;
      for (const it of items) {
        const r = it.el.getBoundingClientRect();
        it.top = r.top + sy;
        it.height = r.height;
      }
      for (const c of cinema) {
        const r = c.el.getBoundingClientRect();
        c.top = r.top + sy;
        c.height = r.height;
      }
    };

    const update = () => {
      raf = 0;
      if (!active) return;
      const vh = window.innerHeight;
      const sy = window.scrollY;
      const maxScroll = Math.max(1, root.scrollHeight - vh);
      root.style.setProperty("--scroll-progress", clamp(0, 1, sy / maxScroll).toFixed(4));

      for (const it of items) {
        const top = it.top - sy;
        // Skip far-away elements entirely; their transform stays off-screen.
        const near = top < vh * 1.35 && top + it.height > -vh * 0.35;
        if (!near) {
          if (it.live) {
            it.el.removeAttribute("data-sm-live");
            it.live = false;
          }
          continue;
        }
        if (!it.live) {
          it.el.setAttribute("data-sm-live", "1");
          it.live = true;
        }

        // Entry progress: 0 when the card top enters at 92% of the viewport,
        // 1 once it settles around 30% of the viewport.
        const span = Math.max(220, vh * 0.62);
        const raw = clamp(0, 1, (vh * 0.92 - top) / span);
        const local = it.delay > 0 ? clamp(0, 1, (raw - it.delay) / (1 - it.delay)) : raw;
        const sp = local * local * (3 - 2 * local); // smoothstep

        // Through-view drift: cards parallax slightly as they cross the viewport.
        const centerNorm = clamp(-1, 1, (top + it.height / 2 - vh / 2) / (vh * 0.85));

        // Cinematic entry: the box lifts in from above with a slight 3D tilt and
        // settles to flat, then drifts with a gentle parallax as it crosses the
        // viewport. Never slides down over following content, and horizontal
        // travel stays small so cards never widen the mobile scroll area.
        const y = -(1 - sp) * 46 - centerNorm * 16;
        const x = clamp(-1, 1, it.el.dataset.smDir === "1" ? 1 : -1) * ((1 - sp) * 8 + centerNorm * 3);
        const tilt = (1 - sp) * -8;
        const scale = 0.94 + sp * 0.06;
        const glow = sp;

        if (!Number.isFinite(it.lastY) || Math.abs(y - it.lastY) > 0.25) {
          it.el.style.setProperty("--sm-y", `${y.toFixed(2)}px`);
          it.lastY = y;
        }
        if (!Number.isFinite(it.lastX) || Math.abs(x - it.lastX) > 0.25) {
          it.el.style.setProperty("--sm-x", `${x.toFixed(2)}px`);
          it.lastX = x;
        }
        if (!Number.isFinite(it.lastTilt) || Math.abs(tilt - it.lastTilt) > 0.05) {
          it.el.style.setProperty("--sm-tilt", `${tilt.toFixed(2)}deg`);
          it.lastTilt = tilt;
        }
        if (!Number.isFinite(it.lastScale) || Math.abs(scale - it.lastScale) > 0.001) {
          it.el.style.setProperty("--sm-scale", scale.toFixed(3));
          it.lastScale = scale;
        }
        if (!Number.isFinite(it.lastGlow) || Math.abs(glow - it.lastGlow) > 0.01) {
          it.el.style.setProperty("--sm-glow", glow.toFixed(2));
          it.lastGlow = glow;
        }
      }

      // Per-section cinema: 0 when the section enters from the bottom, 1 when it
      // has fully left the top. --cin-c tracks how far the section's centre is
      // from the viewport centre (-1 entering, 0 centred, +1 leaving).
      for (const c of cinema) {
        const top = c.top - sy;
        const near = top < vh * 1.2 && top + c.height > -vh * 0.2;
        if (!near) continue;
        const p = clamp(0, 1, (vh - top) / Math.max(1, vh + c.height));
        const center = top + c.height / 2 - vh / 2;
        const cval = clamp(-1, 1, center / Math.max(1, (vh + c.height) / 2));
        if (!Number.isFinite(c.lastP) || Math.abs(p - c.lastP) > 0.002) {
          c.el.style.setProperty("--cin-p", p.toFixed(3));
          c.lastP = p;
        }
        if (!Number.isFinite(c.lastC) || Math.abs(cval - c.lastC) > 0.004) {
          c.el.style.setProperty("--cin-c", cval.toFixed(3));
          c.lastC = cval;
        }
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const collect = () => {
      collectTimer = 0;
      if (!active) return;
      resetOld();
      const seen = new Set<HTMLElement>();
      const next: MotionItem[] = [];

      const add = (el: HTMLElement, index: number, count: number) => {
        if (seen.has(el)) return;
        seen.add(el);
        const delay = count > 1 ? Math.min(index * 0.075, 0.4) : 0;
        el.dataset.smItem = "";
        el.dataset.smDir = index % 2 === 0 ? "1" : "-1";
        el.style.setProperty("--sm-ay", index % 2 === 0 ? "0.45" : "-0.45");
        next.push({
          el,
          delay,
          top: 0,
          height: 0,
          live: false,
          lastY: NaN,
          lastX: NaN,
          lastTilt: NaN,
          lastScale: NaN,
          lastGlow: NaN,
        });
      };

      for (const group of Array.from(document.querySelectorAll<HTMLElement>("[data-scroll-group]"))) {
        const kids = Array.from(group.children).filter(
          (c): c is HTMLElement => c instanceof HTMLElement && !c.hasAttribute("data-scroll-skip"),
        );
        kids.forEach((el, i) => add(el, i, kids.length));
      }
      for (const card of Array.from(document.querySelectorAll<HTMLElement>("[data-scroll-card]"))) {
        add(card, 0, 1);
      }
      items = next;
      cinema = Array.from(document.querySelectorAll<HTMLElement>("[data-cinema]")).map((el) => ({
        el,
        top: 0,
        height: 0,
        lastP: Number.NaN,
        lastC: Number.NaN,
      }));
      measure();
      schedule();
    };

    const scheduleCollect = () => {
      if (collectTimer) return;
      collectTimer = window.setTimeout(collect, 120);
    };

    const teardown = () => {
      active = false;
      observer?.disconnect();
      observer = null;
      resizeObserver?.disconnect();
      resizeObserver = null;
      revealObserver?.disconnect();
      revealObserver = null;
      rescanCallback = null;
      root.classList.remove("cin-armed");
      for (const el of Array.from(document.querySelectorAll<HTMLElement>(".cin-in"))) {
        el.classList.remove("cin-in");
      }
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(startTimer);
      startTimer = 0;
      cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(collectTimer);
      collectTimer = 0;
      resetOld();
      items = [];
      cinema = [];
      root.style.removeProperty("--scroll-progress");
    };

    // Expose a re-scan for elements mounted after start (tabs, filters, modals).
    const rescanReveal = () => {
      if (!active || !revealObserver) return;
      for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-cin-reveal]"))) {
        if (el.classList.contains("cin-in")) continue;
        revealObserver.observe(el);
      }
    };

    const onResize = () => {
      measure();
      schedule();
    };

    const start = () => {
      if (!active) return;
      collect();
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", onResize, { passive: true });
      observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          // Ignore our own attribute/style writes; react to child list changes.
          if (m.type === "childList" && (m.addedNodes.length > 0 || m.removedNodes.length > 0)) {
            scheduleCollect();
            break;
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          measure();
          schedule();
        });
        resizeObserver.observe(document.body);
      }
      // One-shot entrances: an element with data-cin-reveal fades/slides up the
      // first time it enters the viewport, then stays. Only arm the hidden
      // start state once JS is ready, so no-JS and reduced-motion visitors
      // always see the content.
      if (typeof IntersectionObserver !== "undefined" && !media.matches) {
        root.classList.add("cin-armed");
        revealObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              const el = entry.target as HTMLElement;
              el.classList.add("cin-in");
              revealObserver?.unobserve(el);
            }
          },
          { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
        );
        for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-cin-reveal]"))) {
          if (el.classList.contains("cin-in")) continue;
          revealObserver.observe(el);
        }
        rescanCallback = rescanReveal;
      }
      document.fonts?.ready
        .then(() => {
          if (!active) return;
          measure();
          schedule();
        })
        .catch(() => {});
      update();
    };

    const setup = () => {
      if (active) return;
      active = true;
      // Defer setup until after first paint so hydration stays fast.
      startTimer = window.setTimeout(start, 350);
    };

    const syncPreference = () => {
      if (media.matches) teardown();
      else setup();
    };

    syncPreference();
    media.addEventListener("change", syncPreference);

    return () => {
      media.removeEventListener("change", syncPreference);
      teardown();
    };
  }, []);

  return null;
}
