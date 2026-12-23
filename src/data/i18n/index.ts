import type { Locale } from "@/lib/i18n";
import { enDict, t, type Dict } from "@/data/i18n/en";
import { frDict } from "@/data/i18n/fr";
import { arDict } from "@/data/i18n/ar";

const DICTS: Record<Locale, Dict> = { en: enDict, fr: frDict, ar: arDict };

export function getDict(locale: Locale): Dict {
  return DICTS[locale] ?? enDict;
}

export { enDict, t };
export type { Dict };

/** Localized labels for skill levels on the ARIA meter. */
export const LEVEL_NUM_WORDS: Record<Locale, string[]> = {
  en: ["one", "two", "three", "four", "five"],
  fr: ["un", "deux", "trois", "quatre", "cinq"],
  ar: ["1", "2", "3", "4", "5"],
};
