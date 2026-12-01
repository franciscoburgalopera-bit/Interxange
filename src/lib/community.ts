import { supabase } from './supabase';
import type { Lang, Question, User } from '../data/types';

/** Shown as the author of the starter questions in every forum space. */
export const TEAM: User = {
  id: 'team', name: 'Interxange', photo: '/icon.svg', tone: '#E8F3EF', country: '', native: ['es', 'en', 'pt', 'fr'], learning: [],
  verified: true, online: false, prompts: [], interests: [], replyMinutes: 0, availability: [], stats: { corrections: 0, answers: 0 }, joined: '2026-12-01',
};

/** Placeholder for an account that was deleted or is not loaded yet. */
export const UNKNOWN: User = {
  id: 'unknown', name: '—', tone: '#E5E5EA', country: '', native: [], learning: [],
  verified: false, online: false, prompts: [], interests: [], replyMinutes: 0, availability: [], stats: { corrections: 0, answers: 0 }, joined: '2026-12-01',
};

type ProfileRow = {
  id: string; name: string; photo_url: string | null; country: string | null; native: string[];
  learning: User['learning']; interests: string[]; prompts: User['prompts']; availability: User['availability'];
  verified: boolean; last_seen: string; created_at: string;
};

// Warm placeholder tones for people without a photo, in tune with the beige page.
const TONES = ['#DCD2C3', '#D6CAB8', '#E0D5C5', '#D2C6B5', '#D9CDBE'];

function toUser(r: ProfileRow): User {
  return {
    id: r.id,
    name: r.name || '—',
    photo: r.photo_url ?? undefined,
    tone: TONES[r.id.charCodeAt(0) % TONES.length],
    country: r.country ?? '',
    native: r.native as Lang[],
    learning: r.learning,
    verified: r.verified,
    online: Date.now() - new Date(r.last_seen).getTime() < 5 * 60_000,
    prompts: r.prompts,
    interests: r.interests as User['interests'],
    replyMinutes: 0,
    availability: r.availability,
    stats: { corrections: 0, answers: 0 },
    joined: r.created_at.slice(0, 10),
  };
}

/** Everyone who finished their profile, except me. */
export async function fetchPeople(myId: string): Promise<User[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id,name,photo_url,country,native,learning,interests,prompts,availability,verified,last_seen,created_at')
    .eq('onboarded', true)
    .neq('id', myId)
    .order('last_seen', { ascending: false })
    .limit(500);
  if (error || !data) return [];
  return (data as ProfileRow[]).map(toUser);
}

type QuestionRow = {
  id: string; lang: Lang; space: string; author_id: string | null; title: string; body: string; created_at: string;
  forum_answers: { id: string; author_id: string; word: string | null; body: string; example: string | null; created_at: string }[];
};

/** Author ids as the app uses them: 'me' for my posts, 'team' for starter questions. */
const authorKey = (id: string | null, myId: string) => (id === null ? 'team' : id === myId ? 'me' : id);

export async function fetchForum(myId: string): Promise<{ questions: Question[]; myVotes: string[] }> {
  const [q, v] = await Promise.all([
    supabase
      .from('forum_questions')
      .select('id,lang,space,author_id,title,body,created_at,forum_answers(id,author_id,word,body,example,created_at)')
      .order('created_at', { ascending: false })
      .limit(500),
    supabase.from('forum_votes').select('answer_id,user_id').limit(10000),
  ]);
  const votes = (v.data ?? []) as { answer_id: string; user_id: string }[];
  const count = new Map<string, number>();
  votes.forEach((x) => count.set(x.answer_id, (count.get(x.answer_id) ?? 0) + 1));
  const questions: Question[] = ((q.data ?? []) as QuestionRow[]).map((r) => ({
    id: r.id,
    lang: r.lang,
    space: r.space,
    authorId: authorKey(r.author_id, myId),
    title: r.title,
    body: r.body,
    at: new Date(r.created_at).getTime(),
    answers: r.forum_answers
      .map((a) => ({
        id: a.id,
        authorId: authorKey(a.author_id, myId),
        word: a.word ?? undefined,
        body: a.body,
        example: a.example ?? undefined,
        votes: count.get(a.id) ?? 0,
        at: new Date(a.created_at).getTime(),
      }))
      .sort((a, b) => a.at - b.at),
  }));
  return { questions, myVotes: votes.filter((x) => x.user_id === myId).map((x) => x.answer_id) };
}

export async function postQuestion(myId: string, q: { lang: Lang; space: string; title: string; body: string }) {
  return supabase.from('forum_questions').insert({ ...q, author_id: myId }).select('id').single<{ id: string }>();
}

export async function postAnswer(myId: string, questionId: string, a: { body: string; word?: string; example?: string }) {
  return supabase.from('forum_answers').insert({ question_id: questionId, author_id: myId, body: a.body, word: a.word || null, example: a.example || null });
}

export async function setVote(myId: string, answerId: string, on: boolean) {
  return on
    ? supabase.from('forum_votes').insert({ answer_id: answerId, user_id: myId })
    : supabase.from('forum_votes').delete().eq('answer_id', answerId).eq('user_id', myId);
}
