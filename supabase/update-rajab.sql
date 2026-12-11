-- Patch an existing LEVEL UP / Make it shine seed database to the Rajab 1448
-- prayer season. Safe to run once on a database created from the earlier seed.
-- Paste into the Supabase SQL editor and click Run.

insert into public.categories (id, slug, name, description, sort_order) values
  ('10000000-0000-4000-8000-000000000008', 'prayer', 'Prayer', 'Returning to the five daily prayers, gently and on time.', 1)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description, sort_order = excluded.sort_order;

update public.seasons set
  name = 'RAJAB — ON TIME',
  slug = 'rajab-on-time',
  description = 'A sacred month to return to the five daily prayers. Fajr every day, and every prayer in its own time — without turning it into a scoreboard.',
  objective = 'Pray Fajr every day, and pray each of the five prayers within its time.',
  start_date = timestamp '2026-12-10 00:00:00+00',
  end_date = timestamp '2027-01-08 23:59:59+00',
  status = 'active'
where id = '20000000-0000-4000-8000-000000000001';

update public.seasons set
  start_date = timestamp '2027-01-09 00:00:00+00',
  end_date = timestamp '2027-02-07 23:59:59+00'
where id = '20000000-0000-4000-8000-000000000002';

update public.seasons set
  start_date = timestamp '2026-11-11 00:00:00+00',
  end_date = timestamp '2026-12-09 23:59:59+00'
where id = '20000000-0000-4000-8000-000000000003';

-- Monthly challenge -----------------------------------------------------------
update public.challenges set
  category_id = (select id from public.categories where slug = 'prayer'),
  title = 'Return to the prayers',
  slug = 'return-to-the-prayers',
  description = 'This Rajab, pray Fajr every day and give each of the five prayers its own time. Not a streak to defend — a relationship to return to.',
  instructions = $txt$The whole month is one simple promise: Fajr every day, and every prayer in its own time.

Fajr is the anchor. Prepare what you can the night before — clothes, a place, a glass of water. When the alarm goes off, don't negotiate. If you miss it, pray it as soon as you remember and begin again tomorrow.

For the other four, set two gentle alerts: one ten minutes before the time enters, one five minutes before it leaves. When the first one sounds, stop what you can.

A late prayer still counts as a prayer. The goal is return, not perfection. Each evening, note which prayers were on time, which were late, and one small thing to adjust tomorrow.

Dates follow the Umm al-Qura calendar. Local moon sightings can differ by a day.$txt$,
  difficulty = 'balanced',
  duration_minutes = 60,
  starts_at = timestamp '2026-12-10 00:00:00+00',
  ends_at = timestamp '2027-01-08 23:59:59+00'
where id = '30000000-0000-4000-8000-000000000001';

-- Week 1: Fajr ----------------------------------------------------------------
update public.challenges set
  category_id = (select id from public.categories where slug = 'prayer'),
  title = 'The Fajr Anchor',
  slug = 'the-fajr-anchor',
  description = 'Pray Fajr every day this week. Seven mornings, no negotiation.',
  instructions = $txt$Fajr is the quietest promise in the month. This week is just about showing up for it.

The night before, lay out what you need: clothes, a place to pray, a glass of water. Put your alarm where you have to get up to reach it. Ask someone to wake you if you trust them to.

When the alarm sounds, get up before you start thinking. If you sleep through it, pray as soon as you wake — no catching-up theatre, no guilt. Just return.

Each morning, write one word for how it felt. One word is enough.$txt$,
  difficulty = 'balanced',
  duration_minutes = 15,
  week_number = 1,
  starts_at = timestamp '2026-12-10 00:00:00+00',
  ends_at = timestamp '2026-12-16 23:00:00+00'
where id = '30000000-0000-4000-8000-000000000002';

-- Week 2: on time -------------------------------------------------------------
update public.challenges set
  category_id = (select id from public.categories where slug = 'prayer'),
  title = 'In its time',
  slug = 'in-its-time',
  description = 'Pray all five prayers within their own windows this week.',
  instructions = $txt$Five times a day, the day asks for a small pause. This week, try to meet each prayer while its time is still open.

Set two gentle alerts for each one: ten minutes before it enters, and five minutes before it leaves. When the first sounds, finish the sentence you are on and stop.

A prayer a few minutes late is still a prayer. If you miss the window, make it up straight away rather than at the end of the day.

Keep a plain tally in your notes — F, D, A, M, I — with a tick for on time. Look at the pattern on Sunday, not to judge it, but to see where the friction sits.$txt$,
  difficulty = 'stretch',
  duration_minutes = 15,
  week_number = 2,
  starts_at = timestamp '2026-12-17 00:00:00+00',
  ends_at = timestamp '2026-12-23 23:00:00+00'
where id = '30000000-0000-4000-8000-000000000003';

-- Week 3: presence ------------------------------------------------------------
update public.challenges set
  category_id = (select id from public.categories where slug = 'prayer'),
  title = 'Presence',
  slug = 'one-prayer-with-presence',
  description = 'Slow one prayer a day. Ten quiet minutes, no phone.',
  instructions = $txt$Choose one prayer each day to do slowly. It can be the same one every day, or whichever one you can protect.

Leave your phone in another room. Stand a little longer than you want to. Notice when your mind wanders and bring it back to the words — that noticing is the practice.

You are not trying to feel anything in particular. You are just giving one prayer your full attention.

Afterwards, write one sentence: what pulled your attention, and what brought it back.$txt$,
  difficulty = 'balanced',
  duration_minutes = 10,
  week_number = 3,
  starts_at = timestamp '2026-12-24 00:00:00+00',
  ends_at = timestamp '2026-12-30 23:00:00+00'
where id = '30000000-0000-4000-8000-000000000004';

-- Week 4: reflection ----------------------------------------------------------
update public.challenges set
  category_id = (select id from public.categories where slug = 'personal-growth'),
  title = 'What stayed',
  slug = 'what-stayed-from-rajab',
  description = 'Look back at Rajab and choose one thing to carry into Sha''ban.',
  instructions = $txt$Set aside twenty quiet minutes. Answer four questions in the weekly reflection form: what you experienced, what was difficult, what you learned, and whether you would do it again.

Be honest about the prayers you missed. They are part of the month too. Reflections are private by default; share one only if it might help someone else.

Finally, choose one small practice to carry into Sha'ban: one alarm, one earlier bedtime, one prayer you will protect. Just one.$txt$,
  difficulty = 'gentle',
  duration_minutes = 20,
  week_number = 4,
  starts_at = timestamp '2026-12-31 00:00:00+00',
  ends_at = timestamp '2027-01-08 23:00:00+00'
where id = '30000000-0000-4000-8000-000000000005';

-- Announcement ----------------------------------------------------------------
update public.announcements
set title = 'Week 2 is live: In its time',
    body = 'Five prayers, each within its own window. Two gentle alerts are enough. The weekly reflection opens at the end of Rajab.'
where id = '60000000-0000-4000-8000-000000000001';
