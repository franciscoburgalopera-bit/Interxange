import { supabase } from './supabase';
import type { Lang, User } from '../data/types';

/** A brand-new account: no photo, no stats, nothing borrowed from the sample data. */
export function blankMe(uiLang: string): User {
  const native: Lang = (['es', 'en', 'pt', 'fr'] as const).find((l) => uiLang.startsWith(l)) ?? 'en';
  return {
    id: 'me', name: '', tone: '#CFCBC4', country: '', native: [native],
    learning: [{ lang: native === 'en' ? 'es' : 'en', level: 'A2' }],
    verified: false, online: true, prompts: [], interests: [], replyMinutes: 0, availability: [],
    stats: { corrections: 0, answers: 0 }, joined: new Date().toISOString().slice(0, 10),
  };
}

type Row = {
  name: string; photo_url: string | null; country: string | null; native: string[];
  learning: User['learning']; interests: string[]; prompts: User['prompts']; availability: User['availability'];
  verified: boolean; onboarded: boolean; created_at: string;
};

export async function fetchProfile(userId: string, base: User): Promise<{ me: User; onboarded: boolean } | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle<Row>();
  if (error || !data) return null;
  const me: User = {
    ...base,
    name: data.name,
    photo: data.photo_url ?? undefined,
    country: data.country ?? '',
    native: data.native.length ? (data.native as Lang[]) : base.native,
    learning: data.learning.length ? data.learning : base.learning,
    interests: data.interests as User['interests'],
    prompts: data.prompts,
    availability: data.availability,
    verified: data.verified,
    joined: data.created_at.slice(0, 10),
  };
  return { me, onboarded: data.onboarded };
}

export async function saveProfile(userId: string, me: User, onboarded: boolean) {
  return supabase.from('profiles').update({
    name: me.name.slice(0, 40),
    photo_url: me.photo ?? null,
    country: me.country || null,
    native: me.native,
    learning: me.learning,
    interests: me.interests,
    prompts: me.prompts,
    availability: me.availability,
    onboarded,
  }).eq('id', userId);
}
