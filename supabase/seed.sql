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
