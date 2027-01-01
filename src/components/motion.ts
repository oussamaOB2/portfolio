/** Shared motion: one critically damped spring for the scene and the page. */
export type Spring = { value: number; velocity: number };

/** Moves the spring towards `target` without overshoot. Same result at 30, 60 or 144 fps. */
export function step(s: Spring, target: number, dt: number, stiffness = 9): number {
  const x = s.value - target;
  const k = s.velocity + stiffness * x;
  const decay = Math.exp(-stiffness * dt);
  s.value = target + (x + k * dt) * decay;
  s.velocity = (s.velocity - stiffness * k * dt) * decay;
  return s.value;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Springs every [data-journey] panel in and out. Call once; returns a cleanup function. */
export function startPanelMotion(): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const springs = new Map<HTMLElement, Spring>();
  let raf = 0;
  let last = performance.now();

  // The stage covers the top of the screen on phones, so panels enter below it.
  const screenTop = () => {
    const main = document.querySelector("main");
    return main ? parseFloat(getComputedStyle(main).paddingTop) || 0 : 0;
  };

  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const top = screenTop();
    const height = window.innerHeight - top;
    const panels = document.querySelectorAll<HTMLElement>("[data-journey]");

    panels.forEach((el) => {
      // offsetTop-based position ignores our own transform, so there is no feedback jitter.
      let y = -window.scrollY;
      for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) {
        y += n.offsetTop;
      }
      const target = clamp((window.innerHeight - y) / (height * 0.35));
      let s = springs.get(el);
      if (!s) {
        s = { value: target, velocity: 0 };
        springs.set(el, s);
      }
      const t = step(s, target, dt);
      // Phones: no horizontal travel (it would widen the scroll area); depth comes from Y/Z only.
      const wide = window.innerWidth >= 1024;
      const side = !wide
        ? 0
        : el.dataset.journey === "left"
          ? -1
          : el.dataset.journey === "right"
            ? 1
            : 0;
      if (t > 0.999) {
        el.style.opacity = "";
        el.style.transform = "";
      } else {
        el.style.opacity = t.toFixed(3);
        el.style.transform = `translate3d(${(side * 40 * (1 - t)).toFixed(2)}px, ${(
          36 *
          (1 - t)
        ).toFixed(2)}px, 0) scale(${(0.97 + 0.03 * t).toFixed(4)})`;
      }
    });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    springs.forEach((_, el) => {
      el.style.opacity = "";
      el.style.transform = "";
    });
  };
}
