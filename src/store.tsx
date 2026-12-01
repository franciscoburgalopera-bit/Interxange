import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AUTO_REPLIES, EVENTS, ME, ROOMS, SEED_CARDS, SEED_CONVERSATIONS, SEED_QUESTIONS, TIME, USERS, VISITORS } from './data/seed';
import type { Card, Conversation, Lang, Level, Message, Pin, Question, UiLang, User } from './data/types';
import type { CheckResult } from './data/levelTest';
import { TEST_PARTNER_ENABLED, TEST_PARTNER_ID, testPartner, testPartnerReplies } from './data/testPartner';
import { haptic } from './lib';
import { useAuth } from './auth';
import { blankMe, fetchProfile, saveProfile } from './lib/profile';
import { uploadAvatar } from './lib/photo';
import { TEAM, UNKNOWN, fetchForum, fetchPeople, postAnswer, postQuestion, setVote } from './lib/community';

export interface Filters {
  countries: string[];
  onlineOnly: boolean;
  minLevel: Level | 'any';
  sharedInterests: boolean;
}

export interface Settings {
  uiLang: UiLang;
  accent: string;
  hideVisits: boolean;
  showAge: boolean;
  showLocalTime: boolean;
  verifiedOnly: boolean;
  contactVerifiedOnly: boolean;
  contactLearnersOnly: boolean;
  ageMin: number;
  ageMax: number;
  quietHours: boolean;
  notifications: boolean;
}

interface Persisted {
  v: 1;
  me: User;
  activeLang: Lang;
  settings: Settings;
  filters: Filters;
  conversations: Conversation[];
  questions: Question[];
  cards: Card[];
  saved: string[];
  rsvps: string[];
  votes: string[];
  blocked: string[];
  reported: string[];
  challenge: { voiceNote: number; correct: number; call: number };
  celebrated: string[];
  xp: number;
  streak: number;
  welcomed: boolean;
  /** Results of the unofficial level check, newest first. */
  levelChecks: CheckResult[];
}

const BASE_KEY = 'interxange-state-v1';
const keyFor = (userId: string | null) => (userId ? `${BASE_KEY}:${userId}` : BASE_KEY);

function detectLang(): UiLang {
  const full = navigator.language || 'en';
  const l = full.slice(0, 2);
  if (l === 'es') return /-ES$/i.test(full) ? 'es-ES' : 'es';
  return (['en', 'pt', 'fr'] as const).includes(l as 'en') ? (l as Lang) : 'en';
}

function initialState(userId: string | null = null): Persisted {
  // A signed-in account starts clean; only the signed-out preview keeps the sample person.
  const uiLang = detectLang();
  const me = userId ? blankMe(uiLang) : ME;
  return {
    v: 1,
    me,
    activeLang: me.learning[0].lang,
    settings: {
      uiLang, accent: '#0066CC', hideVisits: false, showAge: false, showLocalTime: false,
      verifiedOnly: false, contactVerifiedOnly: false, contactLearnersOnly: true, ageMin: 18, ageMax: 99,
      quietHours: true, notifications: true,
    },
    filters: { countries: [], onlineOnly: false, minLevel: 'any', sharedInterests: false },
    conversations: userId ? [] : SEED_CONVERSATIONS,
    questions: SEED_QUESTIONS,
    cards: userId ? [] : SEED_CARDS,
    saved: [],
    rsvps: [],
    votes: [],
    blocked: [],
    reported: [],
    challenge: userId ? { voiceNote: 0, correct: 0, call: 0 } : { voiceNote: 0, correct: 1, call: 1 },
    celebrated: userId ? [] : ['call'],
    xp: userId ? 0 : 260,
    streak: userId ? 0 : 12,
    welcomed: false,
    levelChecks: [],
  };
}

function load(userId: string | null): Persisted {
  try {
    const raw = localStorage.getItem(keyFor(userId));
    if (!raw) {
      // Carry the language picked on the welcome screen into a new account.
      const fresh = initialState(userId);
      try { const anon = JSON.parse(localStorage.getItem(BASE_KEY) || 'null'); if (anon?.settings?.uiLang) { fresh.settings.uiLang = anon.settings.uiLang; if (userId) { fresh.me = blankMe(anon.settings.uiLang); fresh.activeLang = fresh.me.learning[0].lang; } } } catch { /* ignore */ }
      return fresh;
    }
    const parsed = JSON.parse(raw) as Persisted;
    if (parsed.v !== 1) return initialState(userId);
    const palette = ['#0066CC', '#5856D6', '#8944AB', '#D30F45', '#C93400', '#1F7A36'];
    if (parsed.settings && !palette.includes(parsed.settings.accent)) parsed.settings.accent = '#0066CC';
    return { ...initialState(userId), ...parsed };
  } catch {
    return initialState(userId);
  }
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const CHALLENGES = [
  { id: 'voiceNote' as const, target: 1, points: 40 },
  { id: 'correct' as const, target: 3, points: 60 },
  { id: 'call' as const, target: 1, points: 80 },
];

function useStoreValue(userId: string | null) {
  const [state, setState] = useState<Persisted>(() => load(userId));
  // null while the account's profile is loading; always ready for the signed-out preview.
  const [onboarded, setOnboarded] = useState<boolean | null>(userId ? null : true);
  // Signed-in accounts see real people and the real forum from Supabase; the sample data stays only for the signed-out preview.
  const [people, setPeople] = useState<User[]>(userId ? [] : USERS);
  const [forum, setForum] = useState<{ questions: Question[]; myVotes: string[] } | null>(null);
  const refreshForum = useCallback(() => {
    if (userId) fetchForum(userId).then(setForum);
  }, [userId]);
  const [typing, setTyping] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ msg: string; action?: { label: string; run: () => void } } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const audio = useRef<Record<string, string>>({}); // message id → blob url, kept in memory only

  useEffect(() => {
    // Recorded audio lives only in memory, so strip blob URLs before saving.
    const clean: Persisted = {
      ...state,
      conversations: state.conversations.map((c) => ({
        ...c,
        messages: c.messages.map((m) => (m.voice?.url ? { ...m, voice: { ...m.voice, url: undefined } } : m)),
      })),
    };
    localStorage.setItem(keyFor(userId), JSON.stringify(clean));
  }, [state, userId]);

  // The account's profile lives in Supabase; the server copy wins over the local one.
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    fetchProfile(userId, load(userId).me).then((res) => {
      if (!alive) return;
      if (res) {
        // Keep the practised language valid for this profile (it may still hold a default from before the profile loaded).
        setState((s) => ({ ...s, me: res.me, activeLang: res.me.learning.some((l) => l.lang === s.activeLang) ? s.activeLang : res.me.learning[0]?.lang ?? s.activeLang }));
        setOnboarded(res.onboarded);
      }
      else setOnboarded(false);
    });
    return () => { alive = false; };
  }, [userId]);

  useEffect(() => {
    if (!userId || !onboarded) return;
    fetchPeople(userId).then(setPeople);
    refreshForum();
  }, [userId, onboarded, refreshForum]);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', state.settings.accent);
    document.documentElement.style.setProperty('--accent-ink', shade(state.settings.accent, -0.22));
    document.documentElement.style.setProperty('--accent-tint', mix(state.settings.accent, 0.9));
    document.documentElement.style.setProperty('--accent-line', mix(state.settings.accent, 0.78));
    document.documentElement.lang = state.settings.uiLang;
  }, [state.settings.accent, state.settings.uiLang]);

  const update = useCallback((fn: (s: Persisted) => Persisted) => setState((s) => fn(s)), []);

  const showToast = useCallback((msg: string, action?: { label: string; run: () => void }) => {
    setToast({ msg, action });
    window.clearTimeout(toastTimer.current);
    // A toast with an action stays a little longer so there is time to tap it.
    toastTimer.current = window.setTimeout(() => setToast(null), action ? 5000 : 2600);
  }, []);

  const user = useCallback((id: string): User => {
    if (id === 'me' || id === userId) return state.me;
    if (id === 'team') return TEAM;
    if (userId && TEST_PARTNER_ENABLED && id === TEST_PARTNER_ID) return testPartner(state.me, state.activeLang);
    return people.find((u) => u.id === id) ?? (userId ? UNKNOWN : USERS[0]);
  }, [state.me, state.activeLang, people, userId]);

  const bumpChallenge = (s: Persisted, id: keyof Persisted['challenge']): Persisted => {
    const def = CHALLENGES.find((c) => c.id === id)!;
    const before = s.challenge[id];
    const after = before + 1;
    const xp = before < def.target && after >= def.target ? s.xp + def.points : s.xp;
    return { ...s, challenge: { ...s.challenge, [id]: after }, xp };
  };

  const pushMessage = (convId: string, msg: Message) =>
    update((s) => ({
      ...s,
      conversations: s.conversations.map((c) => (c.id === convId ? { ...c, messages: [...c.messages, msg] } : c)),
    }));

  const simulateReply = (convId: string, partnerId: string, mine?: { text: string; lang?: Lang }) => {
    // TEMPORARY test partner: answers (and sometimes corrects) so the chat features can be tried.
    if (userId && partnerId === TEST_PARTNER_ID) {
      const partner = testPartner(state.me, state.activeLang);
      const history = state.conversations.find((c) => c.id === convId)?.messages ?? [];
      const replies = testPartnerReplies(partner, history, mine ?? { text: '' });
      window.setTimeout(() => setTyping((t) => ({ ...t, [convId]: true })), 900);
      replies.forEach((r, i) => window.setTimeout(() => {
        if (i === replies.length - 1) setTyping((t) => ({ ...t, [convId]: false }));
        pushMessage(convId, { ...r, id: uid(), at: Date.now() } as Message);
      }, 2600 + i * 1400));
      return;
    }
    // Canned replies only exist for the sample people; real chat arrives with Supabase Realtime.
    if (userId) return;
    const options = AUTO_REPLIES[partnerId] ?? AUTO_REPLIES.default;
    const pick = options[Math.floor(Math.random() * options.length)];
    window.setTimeout(() => setTyping((t) => ({ ...t, [convId]: true })), 1200);
    window.setTimeout(() => {
      setTyping((t) => ({ ...t, [convId]: false }));
      pushMessage(convId, { id: uid(), from: partnerId, kind: 'text', text: pick.text, lang: pick.lang, translation: pick.translation, at: Date.now() });
    }, 3600);
  };

  const actions = {
    setWelcomed: () => update((s) => ({ ...s, welcomed: true })),
    markCelebrated: (ids: string[]) => update((s) => ({ ...s, celebrated: Array.from(new Set([...s.celebrated, ...ids])) })),
    setSettings: (patch: Partial<Settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    setFilters: (patch: Partial<Filters>) => update((s) => ({ ...s, filters: { ...s.filters, ...patch } })),
    resetFilters: () => update((s) => ({ ...s, filters: initialState().filters })),
    setActiveLang: (lang: Lang) => update((s) => ({ ...s, activeLang: lang })),
    updateMe: (patch: Partial<User>) => update((s) => {
      const me = { ...s.me, ...patch };
      if (userId) saveProfile(userId, me, onboarded ?? false).then(({ error }) => { if (error) showToast(error.message); });
      return { ...s, me };
    }),
    /** Uploads a new profile photo and saves it on the profile. Returns an error message, or null. */
    uploadPhoto: async (file: File): Promise<string | null> => {
      if (!userId) return 'not signed in';
      const { url, error } = await uploadAvatar(userId, file);
      if (error || !url) return error ?? 'upload';
      actions.updateMe({ photo: url });
      return null;
    },
    /** First save of the profile: stores it and opens the app. */
    completeOnboarding: async (patch: Partial<User>) => {
      const me = { ...state.me, ...patch };
      if (!userId) return 'not signed in';
      const { error } = await saveProfile(userId, me, true);
      if (error) return error.message;
      setState((s) => ({ ...s, me, activeLang: me.learning[0].lang }));
      setOnboarded(true);
      return null;
    },
    toggleSaved: (id: string) => {
      haptic();
      update((s) => ({ ...s, saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] }));
    },
    markRead: (convId: string) =>
      update((s) => ({ ...s, conversations: s.conversations.map((c) => (c.id === convId ? { ...c, unread: 0 } : c)) })),
    startConversation: (userId: string, text: string, lang: Lang): string => {
      const existing = state.conversations.find((c) => c.userId === userId);
      const id = existing?.id ?? `c-${userId}`;
      const msg: Message = { id: uid(), from: 'me', kind: 'text', text, lang, at: Date.now() };
      update((s) => {
        const has = s.conversations.some((c) => c.id === id);
        const conversations = has
          ? s.conversations.map((c) => (c.id === id ? { ...c, status: 'active' as const, messages: [...c.messages, msg] } : c))
          : [{ id, userId, unread: 0, status: 'active' as const, messages: [msg] }, ...s.conversations];
        return { ...s, conversations };
      });
      simulateReply(id, userId, { text, lang });
      return id;
    },
    sendText: (convId: string, text: string, lang: Lang) => {
      haptic();
      const conv = state.conversations.find((c) => c.id === convId);
      pushMessage(convId, { id: uid(), from: 'me', kind: 'text', text, lang, at: Date.now() });
      if (conv) simulateReply(convId, conv.userId, { text, lang });
    },
    sendVoice: (convId: string, seconds: number, url?: string) => {
      const id = uid();
      if (url) audio.current[id] = url;
      update((s) => {
        const next = {
          ...s,
          conversations: s.conversations.map((c) =>
            c.id === convId
              ? { ...c, messages: [...c.messages, { id, from: 'me', kind: 'voice' as const, voice: { seconds, transcript: '' }, at: Date.now() }] }
              : c,
          ),
        };
        return seconds >= 60 ? bumpChallenge(next, 'voiceNote') : next;
      });
      const conv = state.conversations.find((c) => c.id === convId);
      if (conv?.userId === TEST_PARTNER_ID) simulateReply(convId, conv.userId);
    },
    audioFor: (msgId: string) => audio.current[msgId],
    addCorrection: (convId: string, original: string, corrected: string, note: string) => {
      haptic();
      update((s) => {
        const next = {
          ...s,
          conversations: s.conversations.map((c) =>
            c.id === convId
              ? { ...c, messages: [...c.messages, { id: uid(), from: 'me', kind: 'correction' as const, correction: { original, corrected, note }, at: Date.now() }] }
              : c,
          ),
          me: { ...s.me, stats: { ...s.me.stats, corrections: s.me.stats.corrections + 1 } },
        };
        return bumpChallenge(next, 'correct');
      });
    },
    logCall: (convId: string, minutes: number, video: boolean) =>
      update((s) => {
        const next = {
          ...s,
          conversations: s.conversations.map((c) =>
            c.id === convId ? { ...c, messages: [...c.messages, { id: uid(), from: 'me', kind: 'call' as const, call: { minutes, video }, at: Date.now() }] } : c,
          ),
        };
        return minutes >= 15 ? bumpChallenge(next, 'call') : next;
      }),
    scheduleCall: (convId: string, at: number, firstLang: Lang) =>
      update((s) => ({
        ...s,
        conversations: s.conversations.map((c) => (c.id === convId ? { ...c, scheduledCall: { at, minutes: 30, firstLang } } : c)),
      })),
    cancelCall: (convId: string) =>
      update((s) => ({ ...s, conversations: s.conversations.map((c) => (c.id === convId ? { ...c, scheduledCall: undefined } : c)) })),
    acceptRequest: (convId: string) =>
      update((s) => ({ ...s, conversations: s.conversations.map((c) => (c.id === convId ? { ...c, status: 'active' as const } : c)) })),
    declineRequest: (convId: string) => update((s) => ({ ...s, conversations: s.conversations.filter((c) => c.id !== convId) })),
    saveCard: (card: Omit<Card, 'id' | 'due' | 'interval' | 'ease' | 'reps'>): boolean => {
      if (state.cards.some((c) => c.front === card.front && c.back === card.back)) return false;
      update((s) => ({ ...s, cards: [...s.cards, { ...card, id: uid(), due: Date.now(), interval: 0, ease: 2.5, reps: 0 }] }));
      return true;
    },
    hasCard: (front: string, back: string) => state.cards.some((c) => c.front === front && c.back === back),
    reviewCard: (id: string, grade: 0 | 1 | 2 | 3) => {
      haptic(grade === 0 ? 20 : 8);
      update((s) => ({
        ...s,
        xp: s.xp + 2,
        cards: s.cards.map((c) => {
          if (c.id !== id) return c;
          // Simplified SM-2: Again resets, Hard/Good/Easy grow the interval.
          const ease = Math.max(1.3, c.ease + [-0.2, -0.15, 0, 0.15][grade]);
          const interval = grade === 0 ? 0 : c.reps === 0 ? [0, 1, 1, 3][grade] : Math.round(c.interval * [0, 1.2, ease, ease * 1.3][grade]) || 1;
          const due = grade === 0 ? Date.now() + 10 * TIME.MIN : Date.now() + interval * TIME.DAY;
          return { ...c, ease, interval, due, reps: grade === 0 ? 0 : c.reps + 1 };
        }),
      }));
    },
    /** Fix something from the conversation in the shared notebook; optionally add it to review too. */
    pinMessage: (convId: string, pin: Omit<Pin, 'id' | 'at' | 'by'>, review: boolean): Pin => {
      haptic();
      const full: Pin = { ...pin, id: uid(), by: 'me', at: Date.now() };
      update((s) => ({ ...s, conversations: s.conversations.map((c) => (c.id === convId ? { ...c, pins: [full, ...(c.pins ?? [])] } : c)) }));
      if (review) actions.saveCard({ lang: pin.lang, front: pin.text, back: pin.note || pin.context, note: pin.note ? pin.context : '', source: 'manual' });
      return full;
    },
    updatePin: (convId: string, pinId: string, patch: Partial<Pin>, review: boolean) => {
      let saved: Pin | undefined;
      update((s) => ({ ...s, conversations: s.conversations.map((c) => (c.id === convId ? { ...c, pins: (c.pins ?? []).map((p) => (p.id === pinId ? (saved = { ...p, ...patch }) : p)) } : c)) }));
      const p = { ...(state.conversations.find((c) => c.id === convId)?.pins ?? []).find((x) => x.id === pinId), ...patch } as Pin;
      if (review && p.text) actions.saveCard({ lang: p.lang, front: p.text, back: p.note || p.context, note: p.note ? p.context : '', source: 'manual' });
      return saved;
    },
    saveLevelCheck: (r: CheckResult) => update((s) => ({ ...s, levelChecks: [r, ...s.levelChecks].slice(0, 20) })),
    unpin: (convId: string, pinId: string) =>
      update((s) => ({ ...s, conversations: s.conversations.map((c) => (c.id === convId ? { ...c, pins: (c.pins ?? []).filter((p) => p.id !== pinId) } : c)) })),
    deleteCard: (id: string) => update((s) => ({ ...s, cards: s.cards.filter((c) => c.id !== id) })),
    vote: (answerId: string) => {
      haptic();
      if (userId) {
        const on = !(forum?.myVotes ?? []).includes(answerId);
        // Show the change at once, then save it.
        setForum((f) => f && {
          myVotes: on ? [...f.myVotes, answerId] : f.myVotes.filter((v) => v !== answerId),
          questions: f.questions.map((q) => ({ ...q, answers: q.answers.map((a) => (a.id === answerId ? { ...a, votes: a.votes + (on ? 1 : -1) } : a)) })),
        });
        setVote(userId, answerId, on).then(({ error }) => { if (error) { showToast(error.message); refreshForum(); } });
        return;
      }
      update((s) => {
        const voted = s.votes.includes(answerId);
        return {
          ...s,
          votes: voted ? s.votes.filter((v) => v !== answerId) : [...s.votes, answerId],
          questions: s.questions.map((q) => ({
            ...q,
            answers: q.answers.map((a) => (a.id === answerId ? { ...a, votes: a.votes + (voted ? -1 : 1) } : a)),
          })),
        };
      });
    },
    askQuestion: async (q: Omit<Question, 'id' | 'at' | 'answers' | 'authorId'>): Promise<string | null> => {
      if (userId) {
        const { data, error } = await postQuestion(userId, q);
        if (error || !data) { showToast(error?.message ?? 'Error'); return null; }
        setForum((f) => f && { ...f, questions: [{ ...q, id: data.id, at: Date.now(), authorId: 'me', answers: [] }, ...f.questions] });
        return data.id;
      }
      const id = uid();
      update((s) => ({ ...s, questions: [{ ...q, id, at: Date.now(), authorId: 'me', answers: [] }, ...s.questions] }));
      return id;
    },
    answerQuestion: async (questionId: string, body: string, word?: string, example?: string) => {
      if (userId) {
        const { error } = await postAnswer(userId, questionId, { body, word, example });
        if (error) showToast(error.message);
        refreshForum();
        return;
      }
      update((s) => ({
        ...s,
        me: { ...s.me, stats: { ...s.me.stats, answers: s.me.stats.answers + 1 } },
        questions: s.questions.map((q) =>
          q.id === questionId ? { ...q, answers: [...q.answers, { id: uid(), authorId: 'me', body, word, example, votes: 0, at: Date.now() }] } : q,
        ),
      }));
    },
    toggleRsvp: (eventId: string) => {
      haptic();
      update((s) => ({ ...s, rsvps: s.rsvps.includes(eventId) ? s.rsvps.filter((x) => x !== eventId) : [...s.rsvps, eventId] }));
    },
    block: (userId: string) =>
      update((s) => ({
        ...s,
        blocked: s.blocked.includes(userId) ? s.blocked : [...s.blocked, userId],
        conversations: s.conversations.filter((c) => c.userId !== userId),
      })),
    unblock: (userId: string) => update((s) => ({ ...s, blocked: s.blocked.filter((b) => b !== userId) })),
    report: (userId: string) => update((s) => ({ ...s, reported: [...s.reported, userId] })),
    resetDemo: () => {
      localStorage.removeItem(keyFor(userId));
      setState((s) => ({ ...initialState(userId), me: userId ? s.me : ME }));
    },
  };

  const real = !!userId;
  return {
    ...state,
    // Real accounts: forum from Supabase; no sample rooms, events or visitors (they belong to sample people).
    questions: real ? forum?.questions ?? [] : state.questions,
    votes: real ? forum?.myVotes ?? [] : state.votes,
    forumLoading: real && forum === null,
    onboarded, typing, toast, showToast, user,
    users: real && TEST_PARTNER_ENABLED ? [testPartner(state.me, state.activeLang), ...people] : people,
    rooms: real ? [] : ROOMS,
    events: real ? [] : EVENTS,
    visitors: real ? [] : VISITORS,
    ...actions,
  };
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex(rgb: number[]) {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
function shade(hex: string, amount: number) {
  return toHex(hexToRgb(hex).map((v) => v * (1 + amount)));
}
function mix(hex: string, whiteRatio: number) {
  return toHex(hexToRgb(hex).map((v) => v + (255 - v) * whiteRatio));
}

type Store = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<Store | null>(null);

function StoreForUser({ userId, children }: { userId: string | null; children: ReactNode }) {
  const value = useStoreValue(userId);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** Each account gets its own state; switching accounts remounts the store. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return null;
  const userId = session?.user.id ?? null;
  return <StoreForUser key={userId ?? 'signed-out'} userId={userId}>{children}</StoreForUser>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore outside provider');
  return ctx;
}

/** Partners who are native in the language I'm practicing and learn one of my native languages. */
export function useMatches() {
  const s = useStore();
  return useMemo(() => {
    const levelIdx = (l: Level) => ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(l);
    return s.users
      .filter((u) => !s.blocked.includes(u.id))
      .filter((u) => u.native.includes(s.activeLang))
      .filter((u) => u.learning.some((l) => s.me.native.includes(l.lang)))
      .filter((u) => (s.settings.verifiedOnly ? u.verified : true))
      .filter((u) => (s.filters.onlineOnly ? u.online : true))
      .filter((u) => (s.filters.countries.length ? s.filters.countries.includes(u.country) : true))
      .filter((u) => (s.filters.sharedInterests ? u.interests.some((i) => s.me.interests.includes(i)) : true))
      .filter((u) => {
        if (s.filters.minLevel === 'any') return true;
        const l = u.learning.find((x) => s.me.native.includes(x.lang));
        return l ? levelIdx(l.level) >= levelIdx(s.filters.minLevel) : false;
      });
  }, [s.users, s.blocked, s.activeLang, s.me, s.settings.verifiedOnly, s.filters]);
}
