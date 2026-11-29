import { useCallback } from 'react';
import type { Lang, UiLang } from './data/types';
import { useStore } from './store';
import { en } from './locales/en';
import { es } from './locales/es';
import { pt } from './locales/pt';
import { fr } from './locales/fr';
import { esES } from './locales/esES';

export type Key = keyof typeof en;
export type Dict = Record<Key, string>;

export const DICTS: Record<UiLang, Dict> = { en, es, 'es-ES': esES, pt, fr };

export function format(str: string, vars?: Record<string, string | number>) {
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}

/** Translate into a specific language (used for openers written in the partner's language). */
export function tIn(lang: Lang, key: Key, vars?: Record<string, string | number>) {
  return format(DICTS[lang][key] ?? en[key], vars);
}

export function useT() {
  const { settings } = useStore();
  const lang = settings.uiLang;
  return useCallback((key: Key, vars?: Record<string, string | number>) => format(DICTS[lang][key] ?? en[key], vars), [lang]);
}

export function useLocale(): string {
  const { settings } = useStore();
  // Locale for dates, numbers and language/country names: Latin American Spanish uses es-419.
  return settings.uiLang === 'es' ? 'es-419' : settings.uiLang;
}
