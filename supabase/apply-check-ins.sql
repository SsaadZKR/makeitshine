-- Make it shine — enable the daily check-in dashboard.
-- Paste into the Supabase SQL editor and click Run.
-- Adds both check-in tables. Safe to run more than once.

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

-- ---------------------------------------------------------------------------

-- Season grid (used by /tracker)

-- ---------------------------------------------------------------------------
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
