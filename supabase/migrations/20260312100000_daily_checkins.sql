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
