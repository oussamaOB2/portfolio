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
  let raf = 0, last = performance.now();

  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // The stage covers the top of the screen on phones, so panels enter below it
    const main = document.querySelector("main");
    const top = main ? parseFloat(getComputedStyle(main).paddingTop) || 0 : 0;
    const height = window.innerHeight - top;

    document.querySelectorAll<HTMLElement>("[data-journey]").forEach((el) => {
      // offsetTop-based position ignores our own transform, so there is no feedback jitter
      let y = -window.scrollY;
      for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
      const target = clamp((window.innerHeight - y) / (height * 0.35));
      let s = springs.get(el);
      if (!s) springs.set(el, (s = { value: target, velocity: 0 }));
      const t = step(s, target, dt);
      const side = el.dataset.journey === "left" ? -1 : el.dataset.journey === "right" ? 1 : 0;
      el.style.opacity = t > 0.999 ? "" : t.toFixed(3);
      el.style.transform = t > 0.999 ? "" : `translate3d(${side * 40 * (1 - t)}px, ${36 * (1 - t)}px, 0) scale(${0.97 + 0.03 * t})`;
    });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    springs.forEach((_, el) => { el.style.opacity = ""; el.style.transform = ""; });
  };
}
