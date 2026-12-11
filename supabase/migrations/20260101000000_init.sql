-- Make it shine — schema
-- Run with: supabase db push  (or paste into the Supabase SQL editor in order)

create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('user', 'moderator', 'admin');
create type public.season_status as enum ('upcoming', 'active', 'completed');
create type public.challenge_kind as enum ('monthly', 'weekly', 'daily', 'standalone');
create type public.difficulty_level as enum ('gentle', 'balanced', 'stretch');
create type public.participation_status as enum ('not_started', 'in_progress', 'completed');
create type public.reaction_kind as enum ('support', 'helpful', 'inspired');
create type public.report_target as enum ('post', 'comment', 'user');
create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');
create type public.duo_status as enum ('pending', 'accepted', 'declined');
create type public.notification_type as enum ('mission', 'comment', 'reaction', 'announcement', 'duo', 'achievement', 'system');
create type public.announcement_kind as enum ('update', 'event', 'note');
create type public.theme_status as enum ('open', 'shortlisted', 'selected', 'archived');
create type public.suggestion_status as enum ('new', 'reviewing', 'accepted', 'declined');

-- ---------------------------------------------------------------------------
-- Core tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext not null unique
    check (username ~ '^[a-z0-9][a-z0-9_-]{2,23}$'),
  display_name text not null
    check (char_length(display_name) between 2 and 60),
  bio text check (char_length(bio) <= 280),
  avatar_url text,
  role public.user_role not null default 'user',
  is_public boolean not null default true,
  show_activity boolean not null default true,
  show_reflections boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug citext not null unique,
  name text not null unique,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug citext not null unique,
  description text not null,
  objective text not null,
  start_date timestamptz not null,
  end_date timestamptz not null,
  status public.season_status not null default 'upcoming',
  cover_image_url text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seasons_dates_check check (end_date > start_date)
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  season_id uuid references public.seasons (id) on delete set null,
  category_id uuid not null references public.categories (id) on delete restrict,
  title text not null,
  slug citext not null unique,
  description text not null,
  instructions text not null,
  kind public.challenge_kind not null,
  difficulty public.difficulty_level not null default 'balanced',
  duration_minutes integer not null check (duration_minutes between 1 and 10080),
  week_number integer check (week_number between 1 and 5),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_published boolean not null default false,
  cover_image_url text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint challenges_dates_check check (ends_at is null or ends_at > starts_at)
);

create table public.participations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  status public.participation_status not null default 'in_progress',
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, challenge_id)
);

create table public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid references public.challenges (id) on delete set null,
  season_id uuid references public.seasons (id) on delete set null,
  week_number integer check (week_number between 1 and 5),
  experience text not null check (char_length(experience) between 3 and 3000),
  difficulty text not null check (char_length(difficulty) between 1 and 2000),
  learned text not null check (char_length(learned) between 1 and 2000),
  would_repeat boolean not null default true,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reflections_context_check check (challenge_id is not null or season_id is not null)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid references public.challenges (id) on delete set null,
  body text not null check (char_length(body) between 1 and 4000),
  image_url text,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.reaction_kind not null,
  created_at timestamptz not null default now(),
  unique (post_id, user_id, kind)
);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  code citext not null unique,
  name text not null,
  description text not null,
  icon text not null default 'award',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  earned_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

create table public.saved_challenges (
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

create table public.theme_proposals (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 80),
  description text not null check (char_length(description) between 10 and 1200),
  created_by uuid references public.profiles (id) on delete set null,
  status public.theme_status not null default 'open',
  created_at timestamptz not null default now()
);

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.theme_proposals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, proposal_id)
);

create table public.challenge_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 1200),
  category_id uuid references public.categories (id) on delete set null,
  status public.suggestion_status not null default 'new',
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null default 'system',
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type public.report_target not null,
  target_id uuid not null,
  reason text not null check (char_length(reason) between 3 and 120),
  details text check (char_length(details) <= 1000),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  body text not null check (char_length(body) between 3 and 2000),
  kind public.announcement_kind not null default 'update',
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.duo_invitations (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid references public.challenges (id) on delete set null,
  message text check (char_length(message) <= 300),
  status public.duo_status not null default 'pending',
  created_at timestamptz not null default now(),
  constraint duo_not_self check (sender_id <> recipient_id)
);

create table public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  constraint block_not_self check (blocker_id <> blocked_id)
);

create unique index duo_invitations_pending_unique
  on public.duo_invitations (sender_id, recipient_id, challenge_id)
  where status = 'pending';

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index profiles_role_idx on public.profiles (role);
create index categories_sort_idx on public.categories (sort_order);
create index seasons_status_dates_idx on public.seasons (status, start_date, end_date);
create index challenges_season_idx on public.challenges (season_id);
create index challenges_category_idx on public.challenges (category_id);
create index challenges_kind_published_idx on public.challenges (kind, is_published, starts_at);
create index participations_user_idx on public.participations (user_id, status);
create index participations_challenge_idx on public.participations (challenge_id, status);
create index participations_completed_idx on public.participations (completed_at) where status = 'completed';
create index reflections_user_idx on public.reflections (user_id, created_at desc);
create index reflections_public_idx on public.reflections (is_public, created_at desc);
create index posts_user_idx on public.posts (user_id, created_at desc);
create index posts_created_idx on public.posts (created_at desc) where is_hidden = false;
create index posts_challenge_idx on public.posts (challenge_id);
create index comments_post_idx on public.comments (post_id, created_at);
create index reactions_post_idx on public.reactions (post_id, kind);
create index reactions_user_idx on public.reactions (user_id);
create index user_achievements_user_idx on public.user_achievements (user_id);
create index saved_challenges_user_idx on public.saved_challenges (user_id);
create index votes_proposal_idx on public.votes (proposal_id);
create index suggestions_user_idx on public.challenge_suggestions (user_id);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;
create index reports_status_idx on public.reports (status, created_at desc);
create index announcements_published_idx on public.announcements (is_published, published_at desc);
create index duo_recipient_idx on public.duo_invitations (recipient_id, created_at desc);
create index user_blocks_blocker_idx on public.user_blocks (blocker_id);

-- ---------------------------------------------------------------------------
-- Permission helpers (security definer so policies never recurse)
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('moderator', 'admin')
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_moderator();
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_moderator() from public;
revoke all on function public.is_staff() from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_moderator() to authenticated;
grant execute on function public.is_staff() to authenticated;

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger seasons_updated_at before update on public.seasons
  for each row execute function public.set_updated_at();
create trigger challenges_updated_at before update on public.challenges
  for each row execute function public.set_updated_at();
create trigger participations_updated_at before update on public.participations
  for each row execute function public.set_updated_at();
create trigger reflections_updated_at before update on public.reflections
  for each row execute function public.set_updated_at();
create trigger posts_updated_at before update on public.posts
  for each row execute function public.set_updated_at();
