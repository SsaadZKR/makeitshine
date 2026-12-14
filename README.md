# Make it shine

A public community platform for deliberate growth: one monthly theme, four weekly
missions, small daily experiments, honest reflections and people doing them
alongside you.

The app is a Next.js 16 / React 19 project. It ships with a full read-only demo
mode so every screen can be explored without a database.

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

With no Supabase keys the app shows curated sample content. Every write is
refused on purpose and explains that nothing was saved — it never pretends a
post, vote or reflection was stored. All pages, filters, forms and navigation
still work and can be reviewed.

What you can explore in demo mode:

- **Today** (`/dashboard`) — current mission, season map, dailies and progress.
- **Daily check-in** (`/tracker`) — a 30-day grid for the active season: tick each day you did the practice, add a note, and see the month fill in.
- **Daily time** (`/time`) — a simple day planner: add, edit and remove time blocks for any date, with notes and a total planned time.
- **Private goals** (`/goals`) — month and year goals plus a monthly photo vision board. Protected by a passphrase you set; goals and photos are encrypted in your browser before upload and only ciphertext is stored. There is no password recovery.
- **The story** (`/story`) — a three-minute branching introduction to the practice, with save/resume, backlog, skip, auto and three unlockable endings. Progress is stored on the device only.
- **Challenges** (`/challenges`, `/challenges/[slug]`) — monthly, weekly, daily
  and standalone challenges with instructions, reflections and a duo invite.
- **Community** (`/community`, `/community/[id]`) — feed, reactions, comments,
  reporting and sharing an update.
- **Explore** (`/explore`) — random daily prompt, theme voting, ideas and
  leaderboards.
- **Leaderboard** (`/leaderboard`), **Notifications** (`/notifications`),
  **Profile** (`/profile/[username]`), **Settings** (`/settings`) and
  **Admin** (`/admin`).

## Enable real accounts and data

1. Create a Supabase project, then set it up in either of two ways:

   - **SQL editor (simplest):** paste the whole contents of `supabase/setup.sql`
     into the SQL editor and click **Run**. This applies the schema, policies,
     functions and development seed content in one go. Only do this once on a
     fresh project.
   - **Supabase CLI:** `supabase db push` (or `supabase db reset`, which also
     applies `seed.sql`). The individual files live in `supabase/migrations/`.

   If you already ran setup before the check-in tables were added, paste
   `supabase/apply-check-ins.sql` into the SQL editor once. It adds both
   `check_ins` and `daily_checkins` without touching your existing content. For the day planner, also paste
   `supabase/add-daily-time-blocks.sql` once, and
   `supabase/add-private-goals.sql` once for the encrypted vault.

2. Copy the environment template and fill in your project values:

   ```bash
   cp .env.example .env.local
   ```

   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (used for auth callback links such as password resets)
   - `SUPABASE_SERVICE_ROLE_KEY` is optional — only trusted server-only admin
     scripts use it.

   In Supabase, go to **Authentication → Providers → Email** and switch off
   **Confirm email**, then save. New members are signed in immediately after
   registering — no inbox step.

   Under **Authentication → URL Configuration**, add
   `http://localhost:3000/auth/callback` to **Redirect URLs** (plus your deployed
   origin later, e.g. `https://your-app.vercel.app/auth/callback`).

3. Restart the dev server. The demo banner disappears, sign-up and sign-in work,
   and all writes (progress, reflections, posts, reactions, votes, moderation)
   persist.

4. Give yourself admin access by setting `role = 'admin'` on your row in
   `public.profiles` after signing up. Admins and moderators see `/admin`.

## Scripts

```bash
npm run dev     # development server
npm run build   # production build
npm run start   # serve the production build
npm run lint    # ESLint
```
