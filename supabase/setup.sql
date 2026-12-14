-- Make it shine — one-shot setup
-- Paste this entire file into the Supabase SQL editor and click Run.
-- Fresh projects only.


-- 20260101000000_init.sql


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

-- 20260101000100_policies.sql


-- Make it shine — Row Level Security
-- Every table is protected. Authorization is enforced in the database, not in
-- the client. Staff checks use security-definer helpers from the init migration.

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.seasons enable row level security;
alter table public.challenges enable row level security;
alter table public.participations enable row level security;
alter table public.reflections enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.saved_challenges enable row level security;
alter table public.theme_proposals enable row level security;
alter table public.votes enable row level security;
alter table public.challenge_suggestions enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.announcements enable row level security;
alter table public.duo_invitations enable row level security;
alter table public.user_blocks enable row level security;

grant all on all tables in schema public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create policy "Profiles: public profiles are readable"
  on public.profiles for select
  to anon, authenticated
  using (is_public or id = (select auth.uid()) or public.is_staff());

create policy "Profiles: users insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy "Profiles: users update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

create policy "Profiles: admins delete profiles"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Categories & seasons
-- ---------------------------------------------------------------------------
create policy "Categories are public"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "Categories: admins manage"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Seasons are public"
  on public.seasons for select
  to anon, authenticated
  using (true);

create policy "Seasons: admins insert"
  on public.seasons for insert
  to authenticated
  with check (public.is_admin());

create policy "Seasons: admins update"
  on public.seasons for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Seasons: admins delete"
  on public.seasons for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Challenges
-- ---------------------------------------------------------------------------
create policy "Challenges: published are public"
  on public.challenges for select
  to anon, authenticated
  using (is_published or public.is_staff());

create policy "Challenges: staff insert"
  on public.challenges for insert
  to authenticated
  with check (public.is_staff());

create policy "Challenges: staff update"
  on public.challenges for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Challenges: staff delete"
  on public.challenges for delete
  to authenticated
  using (public.is_staff());

-- ---------------------------------------------------------------------------
-- Participations
-- ---------------------------------------------------------------------------
create policy "Participations: own, public activity, or staff"
  on public.participations for select
  to anon, authenticated
  using (
    user_id = (select auth.uid())
    or public.is_staff()
    or exists (
      select 1 from public.profiles p
      where p.id = participations.user_id and p.is_public and p.show_activity
    )
  );

create policy "Participations: users join published challenges"
  on public.participations for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.challenges c
      where c.id = challenge_id and c.is_published and c.starts_at <= now()
    )
  );

create policy "Participations: users update their own"
  on public.participations for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Participations: users delete their own"
  on public.participations for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Reflections — private by default
-- ---------------------------------------------------------------------------
create policy "Reflections: owner or explicitly public"
  on public.reflections for select
  to anon, authenticated
  using (
    user_id = (select auth.uid())
    or (
      is_public
      and exists (
        select 1 from public.profiles p
        where p.id = reflections.user_id and p.is_public and p.show_reflections
      )
    )
  );

create policy "Reflections: users create their own"
  on public.reflections for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Reflections: users update their own"
  on public.reflections for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Reflections: users delete their own"
  on public.reflections for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Community: posts, comments, reactions
-- ---------------------------------------------------------------------------
create policy "Posts: visible posts from visible profiles"
  on public.posts for select
  to anon, authenticated
  using (
    (not is_hidden or user_id = (select auth.uid()) or public.is_staff())
    and exists (
      select 1 from public.profiles p
      where p.id = posts.user_id
        and (p.is_public or p.id = (select auth.uid()) or public.is_staff())
    )
    and not exists (
      select 1 from public.user_blocks b
      where b.blocker_id = (select auth.uid()) and b.blocked_id = posts.user_id
    )
  );

create policy "Posts: users publish as themselves"
  on public.posts for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Posts: owners and staff update"
  on public.posts for update
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff())
  with check (user_id = (select auth.uid()) or public.is_staff());

create policy "Posts: owners and staff delete"
  on public.posts for delete
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "Comments: visible comments on visible posts"
  on public.comments for select
  to anon, authenticated
  using (
    (not is_hidden or user_id = (select auth.uid()) or public.is_staff())
    and exists (
      select 1 from public.posts p
      where p.id = comments.post_id
        and (not p.is_hidden or p.user_id = (select auth.uid()) or public.is_staff())
    )
    and exists (
      select 1 from public.profiles p
      where p.id = comments.user_id
        and (p.is_public or p.id = (select auth.uid()) or public.is_staff())
    )
    and not exists (
      select 1 from public.user_blocks b
      where b.blocker_id = (select auth.uid()) and b.blocked_id = comments.user_id
    )
  );

create policy "Comments: users comment as themselves"
  on public.comments for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.posts p
      where p.id = post_id and not p.is_hidden
    )
  );

create policy "Comments: owners and staff update"
  on public.comments for update
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff())
  with check (user_id = (select auth.uid()) or public.is_staff());

create policy "Comments: owners and staff delete"
  on public.comments for delete
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "Reactions are readable on visible posts"
  on public.reactions for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = reactions.post_id
        and (not p.is_hidden or p.user_id = (select auth.uid()) or public.is_staff())
    )
  );

create policy "Reactions: users react as themselves"
  on public.reactions for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.posts p
      where p.id = post_id and not p.is_hidden
    )
  );

create policy "Reactions: users remove their own"
  on public.reactions for delete
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- ---------------------------------------------------------------------------
-- Achievements
-- ---------------------------------------------------------------------------
create policy "Achievements are public"
  on public.achievements for select
  to anon, authenticated
  using (true);

create policy "Achievements: admins manage"
  on public.achievements for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "User achievements are public"
  on public.user_achievements for select
  to anon, authenticated
  using (true);

create policy "User achievements: admins grant"
  on public.user_achievements for insert
  to authenticated
  with check (public.is_admin());

create policy "User achievements: admins delete"
  on public.user_achievements for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Saved challenges, theme votes, suggestions
-- ---------------------------------------------------------------------------
create policy "Saved challenges: own rows"
  on public.saved_challenges for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Saved challenges: users save"
  on public.saved_challenges for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Saved challenges: users unsave"
  on public.saved_challenges for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Theme proposals are public"
  on public.theme_proposals for select
  to anon, authenticated
  using (true);

create policy "Theme proposals: members propose"
  on public.theme_proposals for insert
  to authenticated
  with check (created_by = (select auth.uid()));

create policy "Theme proposals: admins update"
  on public.theme_proposals for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Theme proposals: admins delete"
  on public.theme_proposals for delete
  to authenticated
  using (public.is_admin());

create policy "Votes: users see their own"
  on public.votes for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "Votes: members vote once per proposal"
  on public.votes for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.theme_proposals tp
      where tp.id = proposal_id and tp.status in ('open', 'shortlisted')
    )
  );

create policy "Votes: users remove their own vote"
  on public.votes for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Suggestions: own or staff"
  on public.challenge_suggestions for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "Suggestions: members suggest"
  on public.challenge_suggestions for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Suggestions: staff review"
  on public.challenge_suggestions for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Suggestions: admins delete"
  on public.challenge_suggestions for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Notifications, reports, announcements, duo, blocks
-- ---------------------------------------------------------------------------
create policy "Notifications: own rows"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Notifications: own rows update"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Notifications: own rows delete"
  on public.notifications for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Notifications: admins insert"
  on public.notifications for insert
  to authenticated
  with check (public.is_admin());

create policy "Reports: reporters and staff"
  on public.reports for select
  to authenticated
  using (reporter_id = (select auth.uid()) or public.is_staff());

create policy "Reports: members report"
  on public.reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()));

create policy "Reports: staff resolve"
  on public.reports for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Reports: admins delete"
  on public.reports for delete
  to authenticated
  using (public.is_admin());

create policy "Announcements: published are public"
  on public.announcements for select
  to anon, authenticated
  using (is_published or public.is_staff());

create policy "Announcements: admins insert"
  on public.announcements for insert
  to authenticated
  with check (public.is_admin());

create policy "Announcements: admins update"
  on public.announcements for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Announcements: admins delete"
  on public.announcements for delete
  to authenticated
  using (public.is_admin());

create policy "Duo invitations: parties only"
  on public.duo_invitations for select
  to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));

create policy "Duo invitations: members invite"
  on public.duo_invitations for insert
  to authenticated
  with check (sender_id = (select auth.uid()));

create policy "Duo invitations: recipients respond"
  on public.duo_invitations for update
  to authenticated
  using (recipient_id = (select auth.uid()) or sender_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()) or sender_id = (select auth.uid()));

create policy "Duo invitations: parties delete"
  on public.duo_invitations for delete
  to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));

create policy "Blocks: own list"
  on public.user_blocks for select
  to authenticated
  using (blocker_id = (select auth.uid()));

create policy "Blocks: users block"
  on public.user_blocks for insert
  to authenticated
  with check (blocker_id = (select auth.uid()));

create policy "Blocks: users unblock"
  on public.user_blocks for delete
  to authenticated
  using (blocker_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Storage buckets & policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('post-images', 'post-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Avatars are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users update their own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users delete their own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Post images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'post-images');

create policy "Users upload their own post images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users update their own post images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users delete their own post images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 20260101000200_functions.sql


-- Make it shine — functions, guards, notifications and achievements
-- These run as security definer so background bookkeeping can insert rows that
-- normal users are not allowed to insert directly.

-- ---------------------------------------------------------------------------
-- Signup: create a profile from auth metadata, with a safe unique username
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
  candidate citext;
  suffix integer := 0;
begin
  base_name := lower(coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(coalesce(new.email, 'member'), '@', 1),
    'member'
  ));
  base_name := regexp_replace(base_name, '[^a-z0-9_-]', '', 'g');
  if length(base_name) < 3 then
    base_name := 'member';
  end if;
  base_name := left(base_name, 20);

  candidate := base_name;
  while exists (select 1 from public.profiles where username = candidate) loop
    suffix := suffix + 1;
    candidate := (base_name || suffix::text)::citext;
  end loop;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    candidate,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), initcap(base_name)), 60)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Profile guards: users cannot promote themselves or change another identity
-- ---------------------------------------------------------------------------
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.id <> old.id then
    raise exception 'A profile id cannot be changed';
  end if;

  if (select auth.uid()) is not null and new.role <> old.role and not public.is_admin() then
    raise exception 'Only administrators can change roles';
  end if;

  return new;
end;
$$;

create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------------
-- Participation timestamps
-- ---------------------------------------------------------------------------
create or replace function public.set_participation_timestamps()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'in_progress' and new.started_at is null then
    new.started_at = now();
  elsif new.status = 'completed' then
    new.started_at = coalesce(new.started_at, now());
    new.completed_at = coalesce(new.completed_at, now());
  elsif new.status = 'not_started' then
    new.started_at = null;
    new.completed_at = null;
  end if;
  return new;
end;
$$;

create trigger set_participation_timestamps
  before insert or update on public.participations
  for each row execute function public.set_participation_timestamps();

-- ---------------------------------------------------------------------------
-- Staff moderation guards
-- ---------------------------------------------------------------------------
create or replace function public.guard_post_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select auth.uid()) is not null
     and old.user_id <> (select auth.uid())
     and public.is_staff()
     and (
       new.body is distinct from old.body
       or new.image_url is distinct from old.image_url
       or new.challenge_id is distinct from old.challenge_id
     ) then
    raise exception 'Moderators can hide posts, but cannot rewrite another member''s words';
  end if;
  return new;
end;
$$;

create trigger guard_post_edit
  before update on public.posts
  for each row execute function public.guard_post_edit();

create or replace function public.guard_comment_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select auth.uid()) is not null
     and old.user_id <> (select auth.uid())
     and public.is_staff()
     and new.body is distinct from old.body then
    raise exception 'Moderators can hide comments, but cannot rewrite another member''s words';
  end if;
  return new;
end;
$$;

create trigger guard_comment_edit
  before update on public.comments
  for each row execute function public.guard_comment_edit();

-- ---------------------------------------------------------------------------
-- Announcement publishing timestamps
-- ---------------------------------------------------------------------------
create or replace function public.set_announcement_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.is_published and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end;
$$;

create trigger set_announcement_published_at
  before insert or update on public.announcements
  for each row execute function public.set_announcement_published_at();

-- ---------------------------------------------------------------------------
-- Reports: stamp resolution and notify the reporter
-- ---------------------------------------------------------------------------
create or replace function public.resolve_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('resolved', 'dismissed') and old.status is distinct from new.status then
    new.resolved_at = coalesce(new.resolved_at, now());
    new.resolved_by = coalesce(new.resolved_by, (select auth.uid()));

    insert into public.notifications (user_id, type, title, body, link)
    values (
      new.reporter_id,
      'system',
      'Your report was reviewed',
      case when new.status = 'resolved' then 'Thanks — the moderation team took action.' else 'Thanks — the moderation team reviewed this and took no action.' end,
      '/notifications'
    );
  end if;
  return new;
end;
$$;

create trigger resolve_report
  before update on public.reports
  for each row execute function public.resolve_report();

-- ---------------------------------------------------------------------------
-- Achievement engine
-- ---------------------------------------------------------------------------
create or replace function public.award_achievement(p_user uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  achievement_id uuid;
begin
  select id into achievement_id from public.achievements where code = p_code;
  if achievement_id is null then
    return;
  end if;

  insert into public.user_achievements (user_id, achievement_id)
  values (p_user, achievement_id)
  on conflict (user_id, achievement_id) do nothing;

  if found then
    insert into public.notifications (user_id, type, title, body, link)
    select p_user, 'achievement', 'You earned ' || a.name, a.description, '/profile/' || p.username
    from public.achievements a
    join public.profiles p on p.id = p_user
    where a.id = achievement_id;
  end if;
end;
$$;

create or replace function public.check_achievements(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  completed integer;
  dailies integer;
  experiences integer;
  reflection_count integer;
  helpful_count integer;
begin
  select count(*) into completed
  from public.participations
  where user_id = p_user and status = 'completed';

  if completed >= 1 then
    perform public.award_achievement(p_user, 'first_step');
  end if;

  select count(*) into dailies
  from public.participations p
  join public.challenges c on c.id = p.challenge_id
  where p.user_id = p_user and p.status = 'completed' and c.kind = 'daily';

  if dailies >= 7 then
    perform public.award_achievement(p_user, 'consistent');
  end if;

  select count(*) into experiences
  from public.participations p
  join public.challenges c on c.id = p.challenge_id
  join public.categories cat on cat.id = c.category_id
  where p.user_id = p_user and p.status = 'completed' and cat.slug = 'new-experiences';

  if experiences >= 5 then
    perform public.award_achievement(p_user, 'explorer');
  end if;

  select count(*) into reflection_count
  from public.reflections
  where user_id = p_user;

  if reflection_count >= 4 then
    perform public.award_achievement(p_user, 'reflector');
  end if;

  select count(*) into helpful_count
  from public.reactions r
  join public.posts po on po.id = r.post_id
  where po.user_id = p_user and r.kind = 'helpful';

  if helpful_count >= 10 then
    perform public.award_achievement(p_user, 'community_hero');
  end if;

  if exists (
    select 1
    from public.seasons s
    where (
      select count(*)
      from public.challenges c
      where c.season_id = s.id and c.kind = 'weekly' and c.is_published
    ) >= 4
    and not exists (
      select 1
      from public.challenges c
      where c.season_id = s.id
        and c.kind = 'weekly'
        and c.is_published
        and not exists (
          select 1 from public.participations p
          where p.user_id = p_user and p.challenge_id = c.id and p.status = 'completed'
        )
    )
  ) then
    perform public.award_achievement(p_user, 'season_finisher');
  end if;
end;
$$;

create or replace function public.on_participation_completed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'completed' then
    perform public.check_achievements(new.user_id);
  end if;
  return new;
end;
$$;

create trigger on_participation_completed
  after insert or update of status on public.participations
  for each row execute function public.on_participation_completed();

create or replace function public.on_reflection_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.check_achievements(new.user_id);
  return new;
end;
$$;

create trigger on_reflection_created
  after insert on public.reflections
  for each row execute function public.on_reflection_created();

create or replace function public.on_helpful_reaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_author uuid;
begin
  if new.kind = 'helpful' then
    select user_id into post_author from public.posts where id = new.post_id;
    if post_author is not null then
      perform public.check_achievements(post_author);
    end if;
  end if;
  return new;
end;
$$;

create trigger on_helpful_reaction
  after insert on public.reactions
  for each row execute function public.on_helpful_reaction();

-- ---------------------------------------------------------------------------
-- Notifications for community activity
-- ---------------------------------------------------------------------------
create or replace function public.notify_post_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_author uuid;
  actor_name text;
begin
  select p.user_id, pr.display_name
    into post_author, actor_name
  from public.posts p
  join public.profiles pr on pr.id = new.user_id
  where p.id = new.post_id;

  if post_author is not null and post_author <> new.user_id then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      post_author,
      'comment',
      actor_name || ' commented on your post',
      left(new.body, 140),
      '/community/' || new.post_id
    );
  end if;
  return new;
end;
$$;

create trigger notify_post_comment
  after insert on public.comments
  for each row execute function public.notify_post_comment();

create or replace function public.notify_post_reaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_author uuid;
  actor_name text;
  post_title text;
begin
  select p.user_id, pr.display_name, left(p.body, 60)
    into post_author, actor_name, post_title
  from public.posts p
  join public.profiles pr on pr.id = new.user_id
  where p.id = new.post_id;

  if post_author is not null and post_author <> new.user_id then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      post_author,
      'reaction',
      actor_name || ' reacted to your post',
      'On “' || coalesce(post_title, 'your post') || '”',
      '/community/' || new.post_id
    );
  end if;
  return new;
end;
$$;

create trigger notify_post_reaction
  after insert on public.reactions
  for each row execute function public.notify_post_reaction();

create or replace function public.notify_duo_invitation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_name text;
begin
  select display_name into actor_name from public.profiles where id = new.sender_id;
  insert into public.notifications (user_id, type, title, body, link)
  values (
    new.recipient_id,
    'duo',
    coalesce(actor_name, 'Someone') || ' invited you to a duo challenge',
    coalesce(new.message, 'Open your notifications to respond.'),
    '/notifications'
  );
  return new;
end;
$$;

create trigger notify_duo_invitation
  after insert on public.duo_invitations
  for each row execute function public.notify_duo_invitation();

create or replace function public.notify_announcement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_published
     and (tg_op = 'INSERT' or (tg_op = 'UPDATE' and not old.is_published)) then
    insert into public.notifications (user_id, type, title, body, link)
    select p.id, 'announcement', new.title, left(new.body, 140), '/dashboard'
    from public.profiles p
    where new.created_by is null or p.id <> new.created_by;
  end if;
  return new;
end;
$$;

create trigger notify_announcement
  after insert or update of is_published on public.announcements
  for each row execute function public.notify_announcement();

-- ---------------------------------------------------------------------------
-- Leaderboards (privacy-aware, aggregate-only)
-- ---------------------------------------------------------------------------
create or replace function public.get_leaderboard(p_kind text, p_limit integer default 20)
returns table (
  user_id uuid,
  username citext,
  display_name text,
  avatar_url text,
  value bigint,
  unit text
)
language sql
stable
security definer
set search_path = public
as $$
  with eligible as (
    select p.id, p.username, p.display_name, p.avatar_url
    from public.profiles p
    where p.is_public and p.show_activity
  ),
  stats as (
    select
      e.id,
      e.username,
      e.display_name,
      e.avatar_url,
      case p_kind
        when 'consistent' then (
          select count(distinct date_trunc('week', p.completed_at))
          from public.participations p
          where p.user_id = e.id
            and p.status = 'completed'
            and p.completed_at > now() - interval '56 days'
        )
        when 'completed' then (
          select count(*)
          from public.participations p
          where p.user_id = e.id and p.status = 'completed'
        )
        when 'helpful' then (
          select count(*)
          from public.reactions r
          join public.posts po on po.id = r.post_id
          where po.user_id = e.id and r.kind = 'helpful' and not po.is_hidden
        )
        when 'creative' then (
          select count(*)
          from public.participations p
          join public.challenges c on c.id = p.challenge_id
          join public.categories cat on cat.id = c.category_id
          where p.user_id = e.id and p.status = 'completed' and cat.slug = 'creativity'
        )
        else 0
      end as value
    from eligible e
  )
  select
    s.id,
    s.username,
    s.display_name,
    s.avatar_url,
    s.value,
    case p_kind
      when 'consistent' then 'weeks active'
      when 'completed' then 'challenges'
      when 'helpful' then 'helpful reactions'
      else 'creative works'
    end
  from stats s
  where s.value > 0
  order by s.value desc, s.display_name asc
  limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

revoke all on function public.get_leaderboard(text, integer) from public;
grant execute on function public.get_leaderboard(text, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Theme proposals with aggregate vote counts (votes themselves stay private)
-- ---------------------------------------------------------------------------
create or replace function public.get_theme_proposals()
returns table (
  id uuid,
  title text,
  description text,
  created_by uuid,
  status public.theme_status,
  created_at timestamptz,
  vote_count bigint,
  has_voted boolean,
  proposer_username citext,
  proposer_display_name text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    tp.id,
    tp.title,
    tp.description,
    tp.created_by,
    tp.status,
    tp.created_at,
    (select count(*) from public.votes v where v.proposal_id = tp.id),
    exists (
      select 1 from public.votes v
      where v.proposal_id = tp.id and v.user_id = (select auth.uid())
    ),
    p.username,
    p.display_name
  from public.theme_proposals tp
  left join public.profiles p on p.id = tp.created_by
  where tp.status <> 'archived' or public.is_staff()
  order by tp.created_at desc;
$$;

revoke all on function public.get_theme_proposals() from public;
grant execute on function public.get_theme_proposals() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Meeting point: make sure the app role can always read achievements
-- ---------------------------------------------------------------------------
grant select on public.achievements to anon, authenticated;
grant select on public.user_achievements to anon, authenticated;

-- 20260311100000_check_ins.sql


-- Daily check-ins for monthly (and other) challenges.
-- One row per user / challenge / calendar day.

create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  day date not null,
  note text check (note is null or char_length(note) <= 280),
  created_at timestamptz not null default now(),
  unique (user_id, challenge_id, day)
);

create index if not exists check_ins_user_challenge_idx
  on public.check_ins (user_id, challenge_id, day);

create index if not exists check_ins_challenge_day_idx
  on public.check_ins (challenge_id, day);

alter table public.check_ins enable row level security;

drop policy if exists "Check-ins: own, public activity, or staff" on public.check_ins;
create policy "Check-ins: own, public activity, or staff"
  on public.check_ins for select
  to anon, authenticated
  using (
    user_id = (select auth.uid())
    or public.is_staff()
    or exists (
      select 1 from public.profiles p
      where p.id = check_ins.user_id and p.is_public and p.show_activity
    )
  );

drop policy if exists "Check-ins: users mark their own days" on public.check_ins;
create policy "Check-ins: users mark their own days"
  on public.check_ins for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.challenges c
      where c.id = challenge_id
        and c.is_published
        and c.starts_at::date <= day
        and (c.ends_at is null or c.ends_at::date >= day)
        and day <= (timezone('utc', now()))::date
    )
  );

drop policy if exists "Check-ins: users remove their own" on public.check_ins;
create policy "Check-ins: users remove their own"
  on public.check_ins for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 20260312100000_daily_checkins.sql


-- Daily check-in grid for the active monthly season.
-- One row per member / season / day, with an optional note.

create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  season_id uuid not null references public.seasons (id) on delete cascade,
  day_number integer not null check (day_number between 1 and 31),
  check_date date not null,
  completed boolean not null default false,
  note text check (note is null or char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, season_id, day_number)
);

create index if not exists daily_checkins_user_season_idx
  on public.daily_checkins (user_id, season_id, day_number);

alter table public.daily_checkins enable row level security;

drop policy if exists "Daily check-ins: members manage their own"
  on public.daily_checkins;
create policy "Daily check-ins: members manage their own"
  on public.daily_checkins
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists daily_checkins_updated_at on public.daily_checkins;
create trigger daily_checkins_updated_at before update on public.daily_checkins
  for each row execute function public.set_updated_at();

-- 20260313100000_daily_time_blocks.sql


-- Daily time blocks: a simple per-day plan for each member.

create table if not exists public.daily_time_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  block_date date not null,
  start_time time not null,
  end_time time not null,
  title text not null check (char_length(title) between 1 and 120),
  note text check (note is null or char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_time_blocks_order check (end_time > start_time)
);

create index if not exists daily_time_blocks_user_date_idx
  on public.daily_time_blocks (user_id, block_date, start_time);

alter table public.daily_time_blocks enable row level security;

drop policy if exists "Time blocks: members manage their own" on public.daily_time_blocks;
create policy "Time blocks: members manage their own"
  on public.daily_time_blocks
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists daily_time_blocks_updated_at on public.daily_time_blocks;
create trigger daily_time_blocks_updated_at before update on public.daily_time_blocks
  for each row execute function public.set_updated_at();

-- 20260314100000_private_goals.sql


-- Private, client-side-encrypted goals and vision board.
-- The server only ever stores ciphertext; it has no key and cannot read content.

create table if not exists public.goal_vaults (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  salt text not null,
  verifier text not null,
  iv text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.private_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  scope text not null check (scope in ('month', 'year')),
  period text not null,
  iv text not null,
  ciphertext text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, scope, period)
);

create table if not exists public.vision_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  month_key text not null,
  iv text not null,
  ciphertext text not null,
  created_at timestamptz not null default now()
);

create index if not exists private_goals_user_idx on public.private_goals (user_id, scope, period);
create index if not exists vision_photos_user_month_idx on public.vision_photos (user_id, month_key);

alter table public.goal_vaults enable row level security;
alter table public.private_goals enable row level security;
alter table public.vision_photos enable row level security;

drop policy if exists "Vault: owner only" on public.goal_vaults;
create policy "Vault: owner only" on public.goal_vaults
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Private goals: owner only" on public.private_goals;
create policy "Private goals: owner only" on public.private_goals
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Vision photos: owner only" on public.vision_photos;
create policy "Vision photos: owner only" on public.vision_photos
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists private_goals_updated_at on public.private_goals;
create trigger private_goals_updated_at before update on public.private_goals
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------

-- Development seed content

-- ---------------------------------------------------------------------------
-- Make it shine — development seed content
-- Content-only: no users, passwords or administrator accounts are seeded.
-- Re-run safely: rows are matched on slug/code and updated.
-- Run with: supabase db reset   (applies migrations + seed)

-- Categories -----------------------------------------------------------------
insert into public.categories (id, slug, name, description, sort_order) values
  ('10000000-0000-4000-8000-000000000008', 'prayer', 'Prayer', 'Returning to the five daily prayers, gently and on time.', 1),
  ('10000000-0000-4000-8000-000000000001', 'personal-growth', 'Personal growth', 'Small shifts in how you think, rest and show up.', 2),
  ('10000000-0000-4000-8000-000000000002', 'learning', 'Learning', 'Skills, languages and ideas you keep meaning to start.', 3),
  ('10000000-0000-4000-8000-000000000003', 'creativity', 'Creativity', 'Make things with no audience and no grade.', 4),
  ('10000000-0000-4000-8000-000000000004', 'social', 'Social skills', 'Better questions, braver conversations, real listening.', 5),
  ('10000000-0000-4000-8000-000000000005', 'physical', 'Physical activity', 'Move through the world with a little more curiosity.', 6),
  ('10000000-0000-4000-8000-000000000006', 'productivity', 'Productivity', 'Make room for what actually matters.', 7),
  ('10000000-0000-4000-8000-000000000007', 'new-experiences', 'New experiences', 'Deliberately step off the familiar path.', 8)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description, sort_order = excluded.sort_order;

-- Seasons --------------------------------------------------------------------
-- Rajab 1448 AH runs 10 Dec 2026 – 8 Jan 2027 (Umm al-Qura).
insert into public.seasons (id, name, slug, description, objective, start_date, end_date, status) values
  (
    '20000000-0000-4000-8000-000000000001',
    'RAJAB — ON TIME',
    'rajab-on-time',
    'A sacred month to return to the five daily prayers. Fajr every day, and every prayer in its own time — without turning it into a scoreboard.',
    'Pray Fajr every day, and pray each of the five prayers within its time.',
    timestamp '2026-12-10 00:00:00+00',
    timestamp '2027-01-08 23:59:59+00',
    'active'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'MAKE ROOM',
    'make-room',
    'Before adding anything new, clear something out. A quieter month about attention, space and what earns a place in your life.',
    'Remove one commitment, object or habit that no longer fits.',
    timestamp '2027-01-09 00:00:00+00',
    timestamp '2027-02-07 23:59:59+00',
    'upcoming'
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    'SLOW DOWN',
    'slow-down',
    'Thirty days of doing fewer things properly. Walks without podcasts, meals without screens, and one honest conversation a week.',
    'Protect one unhurried hour every day.',
    timestamp '2026-11-11 00:00:00+00',
    timestamp '2026-12-09 23:59:59+00',
    'completed'
  )
on conflict (slug) do update set
  name = excluded.name, description = excluded.description, objective = excluded.objective,
  start_date = excluded.start_date, end_date = excluded.end_date, status = excluded.status;

-- Challenges -----------------------------------------------------------------
with data (id, season_slug, category_slug, title, slug, description, instructions, kind, difficulty, duration_minutes, week_number, starts_at, ends_at, is_published) as (
  values
  (
    '30000000-0000-4000-8000-000000000001'::uuid, 'rajab-on-time', 'prayer',
    'Return to the prayers', 'return-to-the-prayers',
    'This Rajab, pray Fajr every day and give each of the five prayers its own time. Not a streak to defend — a relationship to return to.',
    $txt$The whole month is one simple promise: Fajr every day, and every prayer in its own time.

Fajr is the anchor. Prepare what you can the night before — clothes, a place, a glass of water. When the alarm goes off, don't negotiate. If you miss it, pray it as soon as you remember and begin again tomorrow.

For the other four, set two gentle alerts: one ten minutes before the time enters, one five minutes before it leaves. When the first one sounds, stop what you can.

A late prayer still counts as a prayer. The goal is return, not perfection. Each evening, note which prayers were on time, which were late, and one small thing to adjust tomorrow.

Dates follow the Umm al-Qura calendar. Local moon sightings can differ by a day.$txt$,
    'monthly', 'balanced', 60, null::integer, timestamp '2026-12-10 00:00:00+00', timestamp '2027-01-08 23:59:59+00', true
  ),
  (
    '30000000-0000-4000-8000-000000000002'::uuid, 'rajab-on-time', 'prayer',
    'The Fajr Anchor', 'the-fajr-anchor',
    'Pray Fajr every day this week. Seven mornings, no negotiation.',
    $txt$Fajr is the quietest promise in the month. This week is just about showing up for it.

The night before, lay out what you need: clothes, a place to pray, a glass of water. Put your alarm where you have to get up to reach it. Ask someone to wake you if you trust them to.

When the alarm sounds, get up before you start thinking. If you sleep through it, pray as soon as you wake — no catching-up theatre, no guilt. Just return.

Each morning, write one word for how it felt. One word is enough.$txt$,
    'weekly', 'balanced', 15, 1, timestamp '2026-12-10 00:00:00+00', timestamp '2026-12-16 23:00:00+00', true
  ),
  (
    '30000000-0000-4000-8000-000000000003'::uuid, 'rajab-on-time', 'prayer',
    'In its time', 'in-its-time',
    'Pray all five prayers within their own windows this week.',
    $txt$Five times a day, the day asks for a small pause. This week, try to meet each prayer while its time is still open.

Set two gentle alerts for each one: ten minutes before it enters, and five minutes before it leaves. When the first sounds, finish the sentence you are on and stop.

A prayer a few minutes late is still a prayer. If you miss the window, make it up straight away rather than at the end of the day.

Keep a plain tally in your notes — F, D, A, M, I — with a tick for on time. Look at the pattern on Sunday, not to judge it, but to see where the friction sits.$txt$,
    'weekly', 'stretch', 15, 2, timestamp '2026-12-17 00:00:00+00', timestamp '2026-12-23 23:00:00+00', true
  ),
  (
    '30000000-0000-4000-8000-000000000004'::uuid, 'rajab-on-time', 'prayer',
    'Presence', 'one-prayer-with-presence',
    'Slow one prayer a day. Ten quiet minutes, no phone.',
    $txt$Choose one prayer each day to do slowly. It can be the same one every day, or whichever one you can protect.

Leave your phone in another room. Stand a little longer than you want to. Notice when your mind wanders and bring it back to the words — that noticing is the practice.

You are not trying to feel anything in particular. You are just giving one prayer your full attention.

Afterwards, write one sentence: what pulled your attention, and what brought it back.$txt$,
    'weekly', 'balanced', 10, 3, timestamp '2026-12-24 00:00:00+00', timestamp '2026-12-30 23:00:00+00', true
  ),
  (
    '30000000-0000-4000-8000-000000000005'::uuid, 'rajab-on-time', 'personal-growth',
    'What stayed', 'what-stayed-from-rajab',
    'Look back at Rajab and choose one thing to carry into Sha''ban.',
    $txt$Set aside twenty quiet minutes. Answer four questions in the weekly reflection form: what you experienced, what was difficult, what you learned, and whether you would do it again.

Be honest about the prayers you missed. They are part of the month too. Reflections are private by default; share one only if it might help someone else.

Finally, choose one small practice to carry into Sha'ban: one alarm, one earlier bedtime, one prayer you will protect. Just one.$txt$,
    'weekly', 'gentle', 20, 4, timestamp '2026-12-31 00:00:00+00', timestamp '2027-01-08 23:00:00+00', true
  ),
  (
    '30000000-0000-4000-8000-000000000006'::uuid, 'rajab-on-time', 'personal-growth',
    'Morning without a screen', 'morning-without-a-screen',
    'The first thirty minutes of your day, offline.',
    'Keep your phone out of reach until you have been awake for thirty minutes. Eat something, look outside, or do nothing at all. Notice what you reach for.',
    'daily', 'gentle', 30, null::integer, date_trunc('month', now()) + interval '1 day' + interval '9 hours', date_trunc('month', now()) + interval '1 day' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000007'::uuid, 'rajab-on-time', 'social',
    'Ask a stranger one question', 'ask-a-stranger-one-question',
    'A real question, not directions.',
    'Ask someone you don''t know one genuine question. The person at the counter, someone in a queue, a neighbour you''ve never spoken to. Keep it light and leave space for them not to answer.',
    'daily', 'stretch', 15, null::integer, date_trunc('month', now()) + interval '2 days' + interval '9 hours', date_trunc('month', now()) + interval '2 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000008'::uuid, 'rajab-on-time', 'learning',
    'Learn ten words', 'learn-ten-words-in-a-new-language',
    'Ten words in a language you don''t speak. Use one out loud.',
    'Pick a language you have no claim to. Learn ten useful words. Say one of them to another human being, even if it is only "thank you".',
    'daily', 'gentle', 15, null::integer, date_trunc('month', now()) + interval '3 days' + interval '9 hours', date_trunc('month', now()) + interval '3 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000009'::uuid, 'rajab-on-time', 'creativity',
    'Draw your street', 'draw-your-street-from-memory',
    'No map, no reference. Just what you think you know.',
    'Draw your street from memory. Mark your home, the trees, the doors you''ve never opened. Then walk outside and compare. Notice what you never really looked at.',
    'daily', 'gentle', 20, null::integer, date_trunc('month', now()) + interval '4 days' + interval '9 hours', date_trunc('month', now()) + interval '4 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000010'::uuid, 'rajab-on-time', 'physical',
    'The 3,000-step detour', 'three-thousand-step-detour',
    'Take a different route home. Keep walking past your turn.',
    'Add roughly 3,000 steps to a journey you make often. Take the route with no practical advantage. Leave your headphones in your bag for the first ten minutes.',
    'daily', 'gentle', 30, null::integer, date_trunc('month', now()) + interval '5 days' + interval '9 hours', date_trunc('month', now()) + interval '5 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000011'::uuid, 'rajab-on-time', 'productivity',
    'Delete twenty things', 'delete-twenty-things',
    'Files, tabs, subscriptions, objects. Twenty is enough.',
    'Remove twenty digital or physical things that no longer earn their space. Do not reorganise them. Delete, unsubscribe, donate, bin. Twenty, then stop.',
    'daily', 'gentle', 15, null::integer, date_trunc('month', now()) + interval '6 days' + interval '9 hours', date_trunc('month', now()) + interval '6 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000012'::uuid, 'rajab-on-time', 'new-experiences',
    'Eat something unpronounceable', 'eat-something-unpronounceable',
    'Order the menu item you can''t say. Ask how to say it.',
    'Find a food you have never tried, preferably from a place you have never been. Order it without asking what it is. If you like it, learn its name properly.',
    'daily', 'gentle', 30, null::integer, date_trunc('month', now()) + interval '7 days' + interval '9 hours', date_trunc('month', now()) + interval '7 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000013'::uuid, 'rajab-on-time', 'personal-growth',
    'Write the letter you won''t send', 'write-the-letter-you-wont-send',
    'Ten honest lines. No send button.',
    'Write to someone you have unfinished feelings about. Say the thing clearly. You are not going to send it. The point is to hear yourself be honest for ten lines.',
    'daily', 'stretch', 20, null::integer, date_trunc('month', now()) + interval '8 days' + interval '9 hours', date_trunc('month', now()) + interval '8 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000014'::uuid, 'rajab-on-time', 'creativity',
    'Five-ingredient dinner', 'five-ingredient-dinner',
    'Cook one meal with exactly five ingredients, not counting salt.',
    'Make dinner from five ingredients or fewer. No recipe app. Taste as you go. Eat it somewhere other than where you usually eat.',
    'daily', 'balanced', 45, null::integer, date_trunc('month', now()) + interval '9 days' + interval '9 hours', date_trunc('month', now()) + interval '9 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000015'::uuid, 'rajab-on-time', 'social',
    'Call someone you miss', 'call-someone-you-miss',
    'Not a text. A call, or a voice note longer than thirty seconds.',
    'Think of someone you have meant to call for months. Call them. If they don''t answer, leave a real message. Do not wait for a good reason.',
    'daily', 'balanced', 20, null::integer, date_trunc('month', now()) + interval '10 days' + interval '9 hours', date_trunc('month', now()) + interval '10 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000016'::uuid, 'rajab-on-time', 'learning',
    'Read something unfamiliar', 'read-something-unfamiliar',
    'Ten pages from a field you know nothing about.',
    'Pick an essay, manual or book from a subject outside your usual orbit. Read ten pages slowly. Write down one question it gave you.',
    'daily', 'gentle', 20, null::integer, date_trunc('month', now()) + interval '11 days' + interval '9 hours', date_trunc('month', now()) + interval '11 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000017'::uuid, 'rajab-on-time', 'new-experiences',
    'Watch the sky', 'watch-the-sky',
    'Sunrise or sunset. Twenty minutes. No photos required.',
    'Find out when the sun rises or sets. Be outside for it without a screen in your hand. Stay until the light has fully changed. That''s it.',
    'daily', 'gentle', 30, null::integer, date_trunc('month', now()) + interval '12 days' + interval '9 hours', date_trunc('month', now()) + interval '12 days' + interval '23 hours', true
  ),
  (
    '30000000-0000-4000-8000-000000000018'::uuid, null, 'personal-growth',
    'The 24-hour no-complaint experiment', 'no-complaint-experiment',
    'One day without complaining, out loud or in writing.',
    $txt$For twenty-four hours, catch yourself before you complain. You don't have to pretend everything is good. Just state what is true without the complaint wrapper.

Keep a tally of the moments you noticed. Most people are surprised by what is left when the complaint is removed.$txt$,
    'standalone', 'stretch', 1440, null::integer, now() - interval '2 months', null::timestamptz, true
  ),
  (
    '30000000-0000-4000-8000-000000000019'::uuid, null, 'learning',
    'Learn one layer of the cube', 'learn-one-layer-of-the-cube',
    'Not the whole thing. Just enough to solve one layer.',
    'Find one clear tutorial for the beginner''s method of a Rubik''s cube. Learn only the first layer. Practice until you can do it without the video. Stop there if you want.',
    'standalone', 'balanced', 90, null::integer, now() - interval '2 months', null::timestamptz, true
  ),
  (
    '30000000-0000-4000-8000-000000000020'::uuid, null, 'creativity',
    'Make a zine about your week', 'make-a-zine-about-your-week',
    'Eight pages, one evening, no design skills required.',
    'Fold three sheets of A4 into a small zine. Fill it with one week of your life: a receipt, an overheard sentence, a diagram, a bad drawing. Photocopy it and give one to a friend.',
    'standalone', 'balanced', 120, null::integer, now() - interval '2 months', null::timestamptz, true
  ),
  (
    '30000000-0000-4000-8000-000000000021'::uuid, null, 'social',
    'Host a five-question dinner', 'host-a-five-question-dinner',
    'Invite three people. Ask five better questions.',
    $txt$Invite three people you don't usually put in the same room. Prepare five questions that are not about work. Keep them on a card so you don't default to logistics.

Ask one at the start, one over food, one when the plates are cleared, one outside, and one as people leave.$txt$,
    'standalone', 'stretch', 180, null::integer, now() - interval '2 months', null::timestamptz, true
  ),
  (
    '30000000-0000-4000-8000-000000000022'::uuid, null, 'physical',
    'Ten thousand steps somewhere new', 'ten-thousand-steps-somewhere-new',
    'Walk a neighbourhood you''ve never had a reason to visit.',
    'Pick a part of your city you have never walked. Get there without planning a route. Walk 10,000 steps. Stop for one drink somewhere local.',
    'standalone', 'balanced', 150, null::integer, now() - interval '2 months', null::timestamptz, true
  ),
  (
    '30000000-0000-4000-8000-000000000023'::uuid, null, 'productivity',
    'Design your ideal unproductive day', 'design-your-ideal-unproductive-day',
    'Plan it, then actually take it.',
    'Write a schedule for a day with no output. Include the things you only do when you are avoiding work. Protect it in your calendar like a meeting. Then take it without apologising.',
    'standalone', 'gentle', 480, null::integer, now() - interval '2 months', null::timestamptz, true
  ),
  (
    '30000000-0000-4000-8000-000000000024'::uuid, null, 'new-experiences',
    'Say yes to one invitation', 'say-yes-to-one-invitation',
    'The one you would normally decline for a reasonable excuse.',
    'This week, accept one invitation you would usually turn down. It can be small. Go for the experience, not to be seen. Stay twenty minutes longer than you want to.',
    'standalone', 'stretch', 120, null::integer, now() - interval '2 months', null::timestamptz, true
  ),
  (
    '30000000-0000-4000-8000-000000000025'::uuid, null, 'personal-growth',
    'Send a genuine thank-you', 'send-a-genuine-thank-you',
    'Name the specific thing they did and why it mattered.',
    'Think of someone who helped you and never got a proper thank-you. Write to them. Name the specific thing, the effect it had, and why you still remember it. Send it by post if you can.',
    'standalone', 'gentle', 30, null::integer, now() - interval '2 months', null::timestamptz, true
  ),
  (
    '30000000-0000-4000-8000-000000000026'::uuid, 'slow-down', 'personal-growth',
    'One unhurried hour', 'one-unhurried-hour',
    'An hour with no inputs, no output, no audience.',
    'Take one hour with nothing to consume and nothing to produce. Walk, sit, cook, stare. If you reach for your phone, put it down again. Repeat once this week.',
    'weekly', 'gentle', 60, 1, date_trunc('month', now()) - interval '1 month' + interval '1 day', date_trunc('month', now()) - interval '1 month' + interval '7 days' - interval '1 hour', true
  ),
  (
    '30000000-0000-4000-8000-000000000027'::uuid, 'slow-down', 'personal-growth',
    'A meal without a screen', 'a-meal-without-a-screen',
    'One meal, no phone at the table, no background noise.',
    'Eat one meal this week with no screen and no background audio. If you are with someone, talk. If you are alone, notice the food. Stay at the table for ten minutes after you finish.',
    'weekly', 'gentle', 45, 2, date_trunc('month', now()) - interval '1 month' + interval '8 days', date_trunc('month', now()) - interval '1 month' + interval '14 days' - interval '1 hour', true
  ),
  (
    '30000000-0000-4000-8000-000000000028'::uuid, 'make-room', 'productivity',
    'Clear one surface', 'clear-one-surface',
    'Choose the surface that quietly stresses you out. Empty it fully.',
    'Pick one surface: a desk, a shelf, a kitchen counter. Take everything off it. Put back only what you used this week. Leave the rest empty for seven days.',
    'weekly', 'gentle', 45, 1, date_trunc('month', now()) + interval '1 month', date_trunc('month', now()) + interval '1 month' + interval '7 days' - interval '1 hour', true
  )
)
insert into public.challenges (
  id, season_id, category_id, title, slug, description, instructions, kind, difficulty,
  duration_minutes, week_number, starts_at, ends_at, is_published
)
select
  d.id, s.id, c.id, d.title, d.slug, d.description, d.instructions,
  d.kind::public.challenge_kind, d.difficulty::public.difficulty_level,
  d.duration_minutes, d.week_number, d.starts_at, d.ends_at, d.is_published
from data d
left join public.seasons s on s.slug = d.season_slug
join public.categories c on c.slug = d.category_slug
on conflict (slug) do update set
  season_id = excluded.season_id,
  category_id = excluded.category_id,
  title = excluded.title,
  description = excluded.description,
  instructions = excluded.instructions,
  kind = excluded.kind,
  difficulty = excluded.difficulty,
  duration_minutes = excluded.duration_minutes,
  week_number = excluded.week_number,
  starts_at = excluded.starts_at,
  ends_at = excluded.ends_at,
  is_published = excluded.is_published;

-- Achievements ---------------------------------------------------------------
insert into public.achievements (id, code, name, description, icon, sort_order) values
  ('40000000-0000-4000-8000-000000000001', 'first_step', 'First Step', 'Complete your first mission.', 'footprints', 1),
  ('40000000-0000-4000-8000-000000000002', 'consistent', 'Consistent', 'Complete seven daily missions.', 'flame', 2),
  ('40000000-0000-4000-8000-000000000003', 'explorer', 'Explorer', 'Complete five experience-based challenges.', 'compass', 3),
  ('40000000-0000-4000-8000-000000000004', 'reflector', 'Reflector', 'Write four weekly reflections.', 'notebook-pen', 4),
  ('40000000-0000-4000-8000-000000000005', 'community_hero', 'Community Hero', 'Receive ten helpful reactions for supporting other members.', 'heart-handshake', 5),
  ('40000000-0000-4000-8000-000000000006', 'season_finisher', 'Season Finisher', 'Complete all four weekly missions in a season.', 'mountain', 6)
on conflict (code) do update set
  name = excluded.name, description = excluded.description, icon = excluded.icon, sort_order = excluded.sort_order;

-- Theme proposals ------------------------------------------------------------
insert into public.theme_proposals (id, title, description, status) values
  (
    '50000000-0000-4000-8000-000000000001',
    'THE UNCOMFORTABLE MONTH',
    'One small act of courage each week: the conversation, the class, the ask. Not discomfort for its own sake — the kind that expands what you think you are allowed to do.',
    'open'
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    'MAKE SOMETHING EVERY DAY',
    'A daily creative practice with a very low bar. Ten minutes counts. Bad work is the point. Ends with one thing you are willing to show someone.',
    'open'
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    'OUTSIDE',
    'A month organised around being outdoors: long walks, cold mornings, eating outside, noticing weather. Built for people who spend too long indoors.',
    'open'
  )
on conflict (id) do update set
  title = excluded.title, description = excluded.description;

-- Announcements --------------------------------------------------------------
insert into public.announcements (id, title, body, kind, is_published, published_at) values
  (
    '60000000-0000-4000-8000-000000000001',
    'Welcome to Make it shine',
    'One monthly challenge, four weekly missions, and a community actually doing them. Start with the current week — it is always optional to do more.',
    'update',
    true,
    now() - interval '7 days'
  ),
  (
    '60000000-0000-4000-8000-000000000002',
    'Theme voting is open',
    'Three proposals for next season are open for a vote. One vote per member; the moderation team reviews the result.',
    'event',
    true,
    now() - interval '2 days'
  )
on conflict (id) do update set
  title = excluded.title, body = excluded.body, kind = excluded.kind,
  is_published = excluded.is_published, published_at = excluded.published_at;
