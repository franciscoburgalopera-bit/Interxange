import type { Lang, Slot } from './data/types';

export type Seg = { t: 'same' | 'del' | 'ins'; s: string };

/** Word-level diff (LCS) used to draw a correction as strike-through + insertion. */
export function diffWords(a: string, b: string): Seg[] {
  const x = a.split(/(\s+)/).filter(Boolean);
  const y = b.split(/(\s+)/).filter(Boolean);
  const m = x.length;
  const n = y.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: Seg[] = [];
  const push = (t: Seg['t'], s: string) => {
    const last = out[out.length - 1];
    if (last && last.t === t) last.s += s;
    else out.push({ t, s });
  };
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (x[i] === y[j]) { push('same', x[i]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { push('del', x[i]); i++; }
    else { push('ins', y[j]); j++; }
  }
  while (i < m) push('del', x[i++]);
  while (j < n) push('ins', y[j++]);
  // Whitespace-only runs between a deletion and an insertion read better as plain spacing.
  return out.map((sg) => (sg.t !== 'same' && !sg.s.trim() ? { t: 'same' as const, s: sg.s } : sg));
}

const SPEECH: Record<Lang, string> = { es: 'es-ES', en: 'en-US', pt: 'pt-BR', fr: 'fr-FR' };

/** Pronunciation using the browser's own voices (free, works offline on most phones). */
export function speak(text: string, lang: Lang, rate = 0.95) {
  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = SPEECH[lang];
  u.rate = rate;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(SPEECH[lang].slice(0, 2)));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
  return true;
}

/** Guess which of the four languages a short text is in. Good enough for the 50/50 meter until the server does it. */
export function guessLang(text: string, fallback: Lang): Lang {
  const s = ` ${text.toLowerCase()} `;
  const score: Record<Lang, number> = { es: 0, en: 0, pt: 0, fr: 0 };
  const hints: Record<Lang, string[]> = {
    es: [' el ', ' la ', ' que ', ' de ', ' y ', ' es ', ' por ', ' para ', ' con ', ' una ', ' qué ', '¿', '¡', 'ñ', ' muy ', ' pero ', ' tengo '],
    en: [' the ', ' and ', ' is ', ' you ', ' to ', ' of ', ' it ', ' that ', ' what ', ' do ', ' i ', ' my ', ' are ', ' with '],
    pt: [' não ', ' você ', ' é ', ' uma ', ' com ', ' para ', 'ção', ' muito ', ' obrigad', ' tudo ', ' ão', ' os ', ' das '],
    fr: [' le ', ' les ', ' est ', ' et ', ' je ', ' tu ', ' vous ', ' pas ', ' une ', ' des ', ' c’est', " c'est", ' très ', ' oui ', 'ç'],
  };
  (Object.keys(hints) as Lang[]).forEach((l) => hints[l].forEach((h) => { if (s.includes(h)) score[l]++; }));
  const best = (Object.keys(score) as Lang[]).sort((a, b) => score[b] - score[a])[0];
  return score[best] === 0 ? fallback : best;
}

export function relTime(at: number, locale: string) {
  const diff = (at - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  return rtf.format(Math.round(diff / 86400), 'day');
}

export function clock(at: number, locale: string) {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(at);
}

export function shortDate(at: number, locale: string) {
  const d = new Date(at);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return clock(at, locale);
  const diffDays = (today.getTime() - at) / 86400000;
  if (diffDays < 6 && diffDays > 0) return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(at);
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(at);
}

export function longDate(at: number, locale: string) {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(at);
}

export function dayLabel(at: number, locale: string) {
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(at);
}

/** Language name as used inside a sentence (lowercase in Spanish, Portuguese and French, as their grammar requires). */
export function langName(code: Lang, locale: string) {
  try {
    return new Intl.DisplayNames([locale], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Language name as a standalone label (tabs, chips, headings). */
export function langLabel(code: Lang, locale: string) {
  const n = langName(code, locale);
  return n.charAt(0).toUpperCase() + n.slice(1);
}

export function countryName(code: string, locale: string) {
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function weekdayShort(day: number, locale: string) {
  // 2024-01-01 was a Monday
  return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 1 + day));
}

export function hourLabel(h: number, locale: string) {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric' }).format(new Date(2024, 0, 1, h));
}

/** Count days where two people's free slots overlap (ignores time-zone shifts in the demo). */
export function overlapDays(a: Slot[], b: Slot[]) {
  return new Set(a.filter((x) => b.some((y) => y.day === x.day && y.from < x.to && x.from < y.to)).map((x) => x.day)).size;
}

export function replyLabel(minutes: number) {
  if (minutes < 60) return { n: minutes, unit: 'min' as const };
  return { n: Math.round(minutes / 60), unit: 'h' as const };
}

/** Very small blocker for contact details in early messages, mirrors the server rule planned for Supabase. */
export function maskContacts(text: string) {
  const patterns = [
    /\+?\d[\d\s().-]{7,}\d/g,
    /@[a-z0-9_.]{3,}/gi,
    /\b(insta(gram)?|ig|whats ?app|wa\.me|telegram|t\.me|snap(chat)?)\b[:\s]*\S*/gi,
    /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g,
  ];
  let masked = text;
  let hit = false;
  patterns.forEach((p) => {
    masked = masked.replace(p, (m) => { hit = true; return '•'.repeat(Math.min(10, m.length)); });
  });
  return { masked, hit };
}

/** Light tap on phones that support it (Android). iPhones ignore it from the web. */
export function haptic(ms = 10) {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}
/** Free look-ups that open in a new tab: Google Translate, Wiktionary and Wikipedia. */
const base = (lang: string) => lang.slice(0, 2);
export const openExternal = (url: string) => window.open(url, '_blank', 'noopener,noreferrer');
export const translateUrl = (text: string, from: string, to: string) =>
  `https://translate.google.com/?sl=${base(from)}&tl=${base(to)}&text=${encodeURIComponent(text)}&op=translate`;
export const wiktionaryUrl = (term: string, uiLang: string) =>
  `https://${base(uiLang)}.wiktionary.org/w/index.php?search=${encodeURIComponent(term)}`;
export const wikipediaUrl = (term: string, uiLang: string) =>
  `https://${base(uiLang)}.wikipedia.org/w/index.php?search=${encodeURIComponent(term)}`;
