-- Interxange: core schema (profiles, chats, messages, safety).
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to re-run: every object is created only if it does not exist.

-- ───────────────────────── Profiles ─────────────────────────
-- One row per account, created automatically when someone signs up.
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  name          text not null default '' check (char_length(name) <= 40),
  photo_url     text,
  country       text check (country ~ '^[a-z]{2}$'),
  native        text[] not null default '{}',            -- e.g. {es}
  learning      jsonb  not null default '[]'::jsonb,      -- e.g. [{"lang":"en","level":"B1"}]
  interests     text[] not null default '{}',
  prompts       jsonb  not null default '[]'::jsonb,      -- [{"key":"wordILove","answer":"..."}]
  availability  jsonb  not null default '[]'::jsonb,      -- [{"day":0,"from":18,"to":21}]
  ui_lang       text   not null default 'en',
  birth_year    int    check (birth_year between 1900 and 2100),  -- private: never shown by default
  show_age      boolean not null default false,
  show_local_time boolean not null default false,
  utc_offset    int,
  verified      boolean not null default false,          -- set only by the server
  onboarded     boolean not null default false,
  last_seen     timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Any signed-in person can browse profiles (Discover); only the owner edits.
drop policy if exists "profiles readable by signed-in users" on public.profiles;
create policy "profiles readable by signed-in users"
  on public.profiles for select to authenticated using (true);

drop policy if exists "owner updates own profile" on public.profiles;
create policy "owner updates own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Users cannot give themselves the Verified badge.
create or replace function public.protect_profile_fields() returns trigger
language plpgsql as $$
begin
  if auth.role() = 'authenticated' then
    new.verified := old.verified;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Create the profile row on sign-up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── Blocks ─────────────────────────
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.blocks enable row level security;

drop policy if exists "manage own blocks" on public.blocks;
create policy "manage own blocks" on public.blocks for all to authenticated
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

-- True when either person blocked the other.
create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

-- ───────────────────────── Conversations ─────────────────────────
create table if not exists public.conversations (
  id         uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id) on delete cascade,
  status     text not null default 'request' check (status in ('request', 'active')),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  last_read_at    timestamptz not null default 'epoch',
  primary key (conversation_id, user_id)
);

create index if not exists conversation_members_user_idx on public.conversation_members (user_id);

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;

create or replace function public.is_member(conv uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = conv and user_id = auth.uid()
  );
$$;

drop policy if exists "members read conversations" on public.conversations;
create policy "members read conversations" on public.conversations
  for select to authenticated using (public.is_member(id));

drop policy if exists "members update conversations" on public.conversations;
create policy "members update conversations" on public.conversations
  for update to authenticated using (public.is_member(id)) with check (public.is_member(id));

drop policy if exists "members read membership" on public.conversation_members;
create policy "members read membership" on public.conversation_members
  for select to authenticated using (public.is_member(conversation_id));

drop policy if exists "update own read marker" on public.conversation_members;
create policy "update own read marker" on public.conversation_members
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- The only way to open a chat: returns the existing 1:1 chat or creates a request.
create or replace function public.start_conversation(partner uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  conv uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  if partner = me then raise exception 'cannot chat with yourself'; end if;
  if public.is_blocked(me, partner) then raise exception 'not available'; end if;

  select a.conversation_id into conv
  from public.conversation_members a
  join public.conversation_members b on b.conversation_id = a.conversation_id
  where a.user_id = me and b.user_id = partner
  limit 1;

  if conv is not null then return conv; end if;

  insert into public.conversations (created_by) values (me) returning id into conv;
  insert into public.conversation_members (conversation_id, user_id) values (conv, me), (conv, partner);
  return conv;
end $$;

-- ───────────────────────── Messages ─────────────────────────
create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  kind            text not null default 'text' check (kind in ('text', 'voice', 'correction', 'system', 'call')),
  body            text check (char_length(body) <= 4000),
  lang            text,
  correction      jsonb,   -- {"original":"...","corrected":"...","note":"..."}
  voice           jsonb,   -- {"seconds":12,"path":"..."}
  call            jsonb,   -- {"minutes":15,"video":true}
  created_at      timestamptz not null default now()
);

create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

drop policy if exists "members read messages" on public.messages;
create policy "members read messages" on public.messages
  for select to authenticated using (public.is_member(conversation_id));

drop policy if exists "members send messages" on public.messages;
create policy "members send messages" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and kind <> 'system'
    and public.is_member(conversation_id)
    and not exists (
      select 1 from public.conversation_members m
      where m.conversation_id = messages.conversation_id
        and m.user_id <> auth.uid()
        and public.is_blocked(auth.uid(), m.user_id)
    )
  );

-- Keep the chat list ordered; a reply from the other person accepts the request.
create or replace function public.after_message() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.conversations c
     set last_message_at = new.created_at,
         status = case when c.status = 'request' and new.sender_id <> c.created_by then 'active' else c.status end
   where c.id = new.conversation_id;
  return new;
end $$;

drop trigger if exists after_message on public.messages;
create trigger after_message after insert on public.messages
  for each row execute function public.after_message();

-- ───────────────────────── Reports ─────────────────────────
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_id uuid not null references public.profiles (id) on delete cascade,
  reason      text not null,
  details     text check (char_length(details) <= 2000),
  message_ids uuid[] not null default '{}',   -- evidence
  created_at  timestamptz not null default now()
);

alter table public.reports enable row level security;

-- People can file reports but never read them back (moderators use the dashboard).
drop policy if exists "file reports" on public.reports;
create policy "file reports" on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());

-- ───────────────────────── Realtime ─────────────────────────
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.conversations;
exception when duplicate_object then null; end $$;

-- ───────────────────────── Photo storage ─────────────────────────
-- Public bucket for profile photos; each person writes only inside their own folder (<user id>/...).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "upload own avatar" on storage.objects;
create policy "upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "update own avatar" on storage.objects;
create policy "update own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "delete own avatar" on storage.objects;
create policy "delete own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
