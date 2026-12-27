import type { ReactNode } from "react";

/**
 * Magic UI-inspired, CSS-only effects (Border Beam, Shiny Text, Marquee).
 * No JS runtime: they animate with CSS keyframes and stop under
 * prefers-reduced-motion. They follow the Catppuccin custom properties so
 * Mocha and Latte palettes both work.
 */

export function BorderBeam({
  children,
  className,
  duration = 7,
}: {
  children: ReactNode;
  className?: string;
  duration?: number;
}) {
  return (
    <div className={`border-beam ${className ?? ""}`} style={{ ["--beam-duration" as string]: `${duration}s` }}>
      {children}
    </div>
  );
}

export function ShinyText({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={`shiny-text ${className ?? ""}`}>{children}</span>;
}

export function Marquee({
  items,
  reverse = false,
  ariaLabel,
  className,
}: {
  items: string[];
  reverse?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  // Two identical tracks make the loop seamless; the second track is hidden from
  // assistive tech so screen readers hear the list once.
  return (
    <div
      className={`marquee ${className ?? ""}`}
      aria-label={ariaLabel}
      role="group"
      data-reverse={reverse ? "1" : "0"}
    >
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <ul key={copy} className="marquee-list" aria-hidden={copy === 1 ? true : undefined}>
            {items.map((item, i) => (
              <li key={`${item}-${i}`} className="marquee-item">
                <span className="marquee-dot" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
