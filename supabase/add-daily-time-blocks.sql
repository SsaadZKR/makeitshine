-- Make it shine — add the daily time planner to an existing database.
-- Paste into the Supabase SQL editor and click Run. Safe to run once.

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
