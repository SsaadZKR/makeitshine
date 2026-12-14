-- Make it shine — add the private goals vault.
-- Paste into the Supabase SQL editor and click Run. Safe to run once.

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
