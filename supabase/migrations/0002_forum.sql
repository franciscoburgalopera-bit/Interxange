-- Interxange: forum (questions, answers, votes) + starter questions in every country space.
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to re-run: tables are created only if missing and starter questions are inserted only once.

-- ───────────────────────── Tables ─────────────────────────
create table if not exists public.forum_questions (
  id         uuid primary key default gen_random_uuid(),
  lang       text not null check (lang in ('es', 'en', 'pt', 'fr')),
  space      text not null default 'all' check (space = 'all' or space ~ '^[a-z]{2}$'),
  author_id  uuid references public.profiles (id) on delete set null,  -- null = Interxange team
  title      text not null check (char_length(title) between 3 and 200),
  body       text not null default '' check (char_length(body) <= 4000),
  created_at timestamptz not null default now()
);

create index if not exists forum_questions_lang_idx on public.forum_questions (lang, created_at desc);

create table if not exists public.forum_answers (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.forum_questions (id) on delete cascade,
  author_id   uuid not null references public.profiles (id) on delete cascade,
  word        text check (char_length(word) <= 80),
  body        text not null check (char_length(body) between 1 and 4000),
  example     text check (char_length(example) <= 500),
  created_at  timestamptz not null default now()
);

create index if not exists forum_answers_question_idx on public.forum_answers (question_id);

create table if not exists public.forum_votes (
  answer_id  uuid not null references public.forum_answers (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (answer_id, user_id)
);

-- ───────────────────────── Security ─────────────────────────
alter table public.forum_questions enable row level security;
alter table public.forum_answers enable row level security;
alter table public.forum_votes enable row level security;

-- Everyone signed in reads the forum.
drop policy if exists "read questions" on public.forum_questions;
create policy "read questions" on public.forum_questions for select to authenticated using (true);
drop policy if exists "read answers" on public.forum_answers;
create policy "read answers" on public.forum_answers for select to authenticated using (true);
drop policy if exists "read votes" on public.forum_votes;
create policy "read votes" on public.forum_votes for select to authenticated using (true);

-- People post only as themselves (never as the team) and can delete their own posts.
drop policy if exists "ask as yourself" on public.forum_questions;
create policy "ask as yourself" on public.forum_questions for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "delete own question" on public.forum_questions;
create policy "delete own question" on public.forum_questions for delete to authenticated using (author_id = auth.uid());

drop policy if exists "answer as yourself" on public.forum_answers;
create policy "answer as yourself" on public.forum_answers for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "delete own answer" on public.forum_answers;
create policy "delete own answer" on public.forum_answers for delete to authenticated using (author_id = auth.uid());

-- One vote per person per answer; you can take it back.
drop policy if exists "vote as yourself" on public.forum_votes;
create policy "vote as yourself" on public.forum_votes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "remove own vote" on public.forum_votes;
create policy "remove own vote" on public.forum_votes for delete to authenticated using (user_id = auth.uid());

-- ───────────────────────── Starter questions ─────────────────────────
-- Posted by the Interxange team (author_id null) so each country space has something to answer.
insert into public.forum_questions (lang, space, title, body)
select v.lang, v.space, v.title, v.body
from (values
  -- Spanish
  ('es', 'all', '¿Qué palabra en español te costó más aprender?', 'Cuéntanos cuál fue y qué truco te ayudó a recordarla.'),
  ('es', 'all', '¿"Ser" o "estar"? Comparte un ejemplo que te confundió', 'Los nativos pueden explicar por qué se usa uno u otro en cada caso.'),
  ('es', 'mx', '¿Qué significa "ahorita" en México y cuándo se usa?', 'Parece que puede ser "ahora mismo" o "más tarde". ¿Cómo se sabe cuál es?'),
  ('es', 'mx', '¿Qué expresiones mexicanas debería conocer para mi primer viaje?', 'Frases útiles para la calle, la comida o el transporte.'),
  ('es', 'es', '¿Cuándo se usa "vosotros" y cuándo "ustedes" en España?', '¿Suena raro usar "ustedes" con amigos en España?'),
  ('es', 'es', '¿Qué significa "guay" y se sigue usando?', '¿Qué otras palabras usa la gente joven en España para decir que algo está bien?'),
  ('es', 'ar', '¿Cómo funciona el "vos" en Argentina?', '¿Cómo se conjugan los verbos con "vos"? Por ejemplo "tú tienes" y "vos tenés".'),
  ('es', 'ar', '¿Qué es el lunfardo y qué palabras se usan todavía?', 'Palabras como "laburo" o "pibe". ¿Cuáles escucharía hoy en Buenos Aires?'),
  ('es', 'co', '¿Por qué en Colombia se usa tanto "usted", incluso con la familia?', '¿Cuándo es mejor usar "tú" y cuándo "usted"?'),
  ('es', 'co', '¿Qué significa "parce" y "bacano"?', '¿En qué regiones de Colombia se usan más?'),
  ('es', 'pe', '¿Qué palabras son típicas del español de Perú?', 'Por ejemplo "chamba" o "jato". ¿Qué otras debería conocer?'),
  ('es', 'pe', '¿Qué plato peruano recomiendas y cómo se pide en un restaurante?', 'Ayúdanos con el vocabulario de la comida peruana.'),
  -- English
  ('en', 'all', 'What English word did you find hardest to pronounce?', 'Share the word and any trick that helped you say it.'),
  ('en', 'all', 'When do you use the present perfect instead of the past simple?', '"I have seen it" or "I saw it"? Natives, how do you decide?'),
  ('en', 'us', 'What does "I''m down" mean in American English?', 'And what other casual phrases do people in the US use to say yes?'),
  ('en', 'us', 'How do Americans make small talk with strangers?', 'What topics are safe and which ones should I avoid?'),
  ('en', 'gb', 'What do "cheers" and "you alright?" really mean in the UK?', 'How should I answer when someone says "you alright?"'),
  ('en', 'gb', 'Which British slang words are still common today?', 'Words like "knackered" or "gutted". Which ones would I hear every day?'),
  ('en', 'ca', 'What are some words that are typically Canadian?', 'For example "toque" or "double-double". What else should I know?'),
  ('en', 'ca', 'Does Canadian spelling follow British or American rules?', '"Colour" or "color"? "Centre" or "center"?'),
  ('en', 'au', 'Why do Australians shorten so many words?', '"Arvo", "brekkie", "servo"... Which ones should I learn first?'),
  ('en', 'au', 'What does "no worries" mean in Australia?', 'Is it only "you''re welcome", or does it mean more?'),
  -- Portuguese
  ('pt', 'all', 'Qual palavra em português foi mais difícil de aprender?', 'Conte qual foi e o que te ajudou a lembrar.'),
  ('pt', 'all', 'Quando usar "por" e quando usar "para"?', 'Nativos, compartilhem exemplos simples para entender a diferença.'),
  ('pt', 'br', 'O que significa "saudade" e como se usa no dia a dia?', 'É possível traduzir para outros idiomas?'),
  ('pt', 'br', 'Quais gírias brasileiras eu preciso conhecer?', 'Por exemplo "valeu", "beleza", "mano". Quais outras se usam muito?'),
  ('pt', 'pt', 'Quais são as maiores diferenças entre o português de Portugal e o do Brasil?', 'Vocabulário, pronúncia ou gramática: o que mais muda?'),
  ('pt', 'pt', 'Como se usa "tu" e "você" em Portugal?', 'É educado usar "você" com alguém que acabei de conhecer?'),
  ('pt', 'ao', 'Que palavras são típicas do português de Angola?', 'Por exemplo "bué" ou "kota". Que outras devo conhecer?'),
  ('pt', 'ao', 'Que línguas nacionais influenciam o português em Angola?', 'Como o kimbundu ou o umbundu aparecem no português do dia a dia?'),
  -- French
  ('fr', 'all', 'Quel mot français a été le plus difficile à prononcer pour vous ?', 'Partagez le mot et l''astuce qui vous a aidé.'),
  ('fr', 'all', 'Quand utiliser "tu" et quand utiliser "vous" ?', 'Natifs, comment savez-vous quand passer au "tu" ?'),
  ('fr', 'fr', 'Que veulent dire "bof" et "ouf" en France ?', 'Quelles autres petites expressions entend-on tous les jours ?'),
  ('fr', 'fr', 'Comment fonctionne le verlan ?', '"Relou", "chelou", "meuf"... Quels mots sont encore utilisés ?'),
  ('fr', 'ca', 'Quelles expressions sont typiques du français québécois ?', 'Par exemple "char" ou "magasiner". Lesquelles faut-il connaître ?'),
  ('fr', 'ca', 'Pourquoi dit-on "bienvenue" pour répondre à "merci" au Québec ?', 'Est-ce que cela se dit aussi en France ?'),
  ('fr', 'be', 'Comment dit-on 70 et 90 en Belgique ?', '"Septante" et "nonante" : est-ce qu''on les comprend en France ?'),
  ('fr', 'be', 'Quels mots sont typiquement belges ?', 'Par exemple "une fois" ou "savoir" au lieu de "pouvoir". Lesquels utilisez-vous ?'),
  ('fr', 'sn', 'Quels mots wolofs se mélangent au français au Sénégal ?', 'Par exemple "teranga". Lesquels entend-on au quotidien ?'),
  ('fr', 'sn', 'Comment salue-t-on quelqu''un poliment au Sénégal ?', 'Les salutations sont-elles différentes en wolof et en français ?')
) as v(lang, space, title, body)
where not exists (select 1 from public.forum_questions where author_id is null);
