export const LOCALES = ["en", "fr", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "fr" || value === "ar";
}

export const HTML_LANG: Record<Locale, string> = {
  en: "en",
  fr: "fr",
  ar: "ar",
};

export const OG_LOCALE: Record<Locale, string> = {
  en: "en_US",
  fr: "fr_FR",
  ar: "ar_TN",
};

export const DIR: Record<Locale, "ltr" | "rtl"> = {
  en: "ltr",
  fr: "ltr",
  ar: "rtl",
};

/** Human label for the language switcher. */
export const LOCALE_LABEL: Record<Locale, string> = {
  en: "EN",
  fr: "FR",
  ar: "AR",
};

/** Prefix a site-relative path with the locale prefix. English stays at the root. */
export function localePath(locale: Locale, path = "/"): string {
  const clean = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  if (locale === "en") return clean === "" ? "/" : clean;
  return `/${locale}${clean}` || `/${locale}`;
}

/** Absolute URL for a locale + path. */
export function localeUrl(siteUrl: string, locale: Locale, path = "/"): string {
  const base = siteUrl.replace(/\/$/, "");
  const p = localePath(locale, path);
  return `${base}${p === "/" ? "" : p}` || base;
}

/** hreflang alternates map (includes x-default pointing at English). */
export function hreflangAlternates(siteUrl: string, path = "/"): Record<string, string> {
  const out: Record<string, string> = {};
  for (const locale of LOCALES) {
    const url = localeUrl(siteUrl, locale, path);
    out[locale === "en" ? "en" : locale] = url;
  }
  out["x-default"] = localeUrl(siteUrl, "en", path);
  // Use conventional language-region tags as well, expected by many crawlers.
  out["fr-FR"] = localeUrl(siteUrl, "fr", path);
  out["ar-TN"] = localeUrl(siteUrl, "ar", path);
  return out;
}

/** Fill {placeholders} in a translated template string. */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}
