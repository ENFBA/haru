-- HARU — esquema inicial para Supabase
-- Execute este arquivo no SQL Editor do projeto Supabase.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null default 'peach',
  created_at timestamptz not null default now(),
  unique(user_id, name)
);

create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  name text not null,
  description text,
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  front text not null,
  back text not null,
  is_favorite boolean not null default false,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.deck_cards (
  deck_id uuid not null references public.decks(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  primary key(deck_id, card_id)
);

create table if not exists public.card_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  rating text not null check (rating in ('again','hard','good','easy')),
  reviewed_at timestamptz not null default now(),
  elapsed_ms integer,
  scheduled_days integer,
  created_at timestamptz not null default now()
);

create table if not exists public.error_deck_cards (
  user_id uuid not null references auth.users(id) on delete cascade,
  card_id uuid not null references public.cards(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key(user_id, card_id)
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'flashcards',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer not null default 0,
  cards_studied integer not null default 0,
  correct_count integer not null default 0,
  error_count integer not null default 0
);

create table if not exists public.study_session_decks (
  session_id uuid not null references public.study_sessions(id) on delete cascade,
  deck_id uuid not null references public.decks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key(session_id, deck_id)
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'light' check (theme in ('light','dark','focus')),
  visual_style text not null default 'woodstock',
  daily_goal_minutes integer not null default 180,
  desired_retention numeric(4,3) not null default 0.900 check (desired_retention between 0.700 and 0.990),
  max_interval_days integer not null default 365,
  new_cards_per_day integer not null default 20,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_decks_user on public.decks(user_id);
create index if not exists idx_cards_user on public.cards(user_id);
create index if not exists idx_deck_cards_user on public.deck_cards(user_id);
create index if not exists idx_reviews_user_date on public.card_reviews(user_id, reviewed_at desc);
create index if not exists idx_sessions_user_date on public.study_sessions(user_id, started_at desc);

-- Trigger para criar perfil e preferências ao registrar usuário.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_haru on auth.users;
create trigger on_auth_user_created_haru
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- RLS em todas as tabelas com dados privados.
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.decks enable row level security;
alter table public.cards enable row level security;
alter table public.deck_cards enable row level security;
alter table public.card_reviews enable row level security;
alter table public.error_deck_cards enable row level security;
alter table public.study_sessions enable row level security;
alter table public.study_session_decks enable row level security;
alter table public.user_preferences enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "subjects_all_own" on public.subjects for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "decks_all_own" on public.decks for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cards_all_own" on public.cards for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "deck_cards_all_own" on public.deck_cards for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "card_reviews_all_own" on public.card_reviews for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "error_deck_cards_all_own" on public.error_deck_cards for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "study_sessions_all_own" on public.study_sessions for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "study_session_decks_all_own" on public.study_session_decks for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "user_preferences_all_own" on public.user_preferences for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Lixeira de decks (rode este trecho se você já tinha criado o banco antes).
alter table public.decks add column if not exists is_deleted boolean not null default false;
