export type Lang = 'es' | 'en' | 'pt' | 'fr';
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export const LANGS: Lang[] = ['es', 'en', 'pt', 'fr'];
export const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/** Interface languages: the four learning languages, with Spanish split into Latin America and Spain. */
export type UiLang = Lang | 'es-ES';
export const UI_LANGS: UiLang[] = ['es', 'es-ES', 'en', 'pt', 'fr'];
export const UI_LANG_NAMES: Record<UiLang, string> = { es: 'Español (Latinoamérica)', 'es-ES': 'Español (España)', en: 'English', pt: 'Português', fr: 'Français' };

/** Countries offered for each language in Discover, Forum and events. */
export const LANG_COUNTRIES: Record<Lang, string[]> = {
  es: ['mx', 'es', 'ar', 'co', 'pe'],
  en: ['us', 'gb', 'ca', 'au'],
  pt: ['br', 'pt', 'ao'],
  fr: ['fr', 'ca', 'be', 'sn'],
};

export type PromptKey = 'wordILove' | 'wantToPractice' | 'askMeAbout';
export type Interest = 'photography' | 'hiking' | 'football' | 'cooking' | 'film' | 'music' | 'travel' | 'books' | 'tech' | 'art';
export const INTERESTS: Interest[] = ['photography', 'hiking', 'football', 'cooking', 'film', 'music', 'travel', 'books', 'tech', 'art'];

export interface Slot { day: number; from: number; to: number } // day 0 = Monday, hours in the person's own time zone

export interface User {
  id: string;
  name: string;
  photo?: string;
  tone: string;
  country: string;
  native: Lang[];
  learning: { lang: Lang; level: Level }[];
  verified: boolean;
  online: boolean;
  age?: number;
  utcOffset?: number; // shown only when the person shares local time
  prompts: { key: PromptKey; answer: string }[];
  interests: Interest[];
  replyMinutes: number;
  availability: Slot[];
  stats: { corrections: number; answers: number };
  voiceIntro?: { seconds: number; script: string };
  joined: string;
}

export interface CorrectionData {
  original: string;
  corrected: string;
  note: string;
  helpful?: boolean;
}

export type MessageKind = 'text' | 'voice' | 'correction' | 'system' | 'call';

export interface Message {
  id: string;
  from: string; // 'me' or a user id
  kind: MessageKind;
  text?: string;
  lang?: Lang;
  translation?: string;
  correction?: CorrectionData;
  voice?: { seconds: number; transcript: string; url?: string };
  call?: { minutes: number; video: boolean };
  at: number;
}

export type PinKind = 'expression' | 'culture' | 'word';

/** Something worth keeping from a conversation, fixed to the exact message where it came up. */
export interface Pin {
  id: string;
  messageId: string;
  kind: PinKind;
  text: string;      // the expression, word or idea itself
  context: string;   // the full sentence where it appeared
  note?: string;     // meaning or explanation, optional
  lang: Lang;
  by: string;        // 'me' or the partner's id: who pinned it
  voice?: boolean;   // came from a voice note (its audio stays with the message)
  at: number;
}

export interface Conversation {
  id: string;
  userId: string;
  messages: Message[];
  pins?: Pin[];
  unread: number;
  status: 'active' | 'request';
  scheduledCall?: { at: number; minutes: number; firstLang: Lang };
}

export interface Answer {
  id: string;
  authorId: string;
  word?: string;
  body: string;
  example?: string;
  votes: number;
  at: number;
}

export interface Question {
  id: string;
  lang: Lang;
  space: string; // 'all' or a country code
  authorId: string;
  title: string;
  body: string;
  at: number;
  answers: Answer[];
}

export interface Room {
  id: string;
  lang: Lang;
  band: 'beginner' | 'intermediate' | 'advanced';
  title: string;
  levels: string;
  hostId: string;
  speakers: string[];
  listeners: number;
}

export type EventKind = 'discussion' | 'workshop' | 'culture' | 'qa';

/** Online event held inside the app (audio/video room), never in person. */
export interface EventItem {
  id: string;
  kind: EventKind;
  lang: Lang;
  country: string;
  speakers?: string[];
  title: string;
  description: string;
  photo?: string;
  at: number;
  minutes: number;
  going: number;
  hostId: string;
}

export interface Card {
  id: string;
  lang: Lang;
  front: string; // what you wrote
  back: string; // the correct version
  note: string;
  source: 'correction' | 'manual' | 'forum';
  due: number;
  interval: number; // days
  ease: number;
  reps: number;
}

export interface ChallengeDef {
  id: 'voiceNote' | 'correct' | 'call';
  target: number;
  points: number;
}
