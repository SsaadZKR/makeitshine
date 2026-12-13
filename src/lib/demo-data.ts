import type {
  Achievement,
  AdminStats,
  Announcement,
  AppNotification,
  Category,
  Challenge,
  ChallengeSuggestion,
  CheckIn,
  DailyCheckIn,
  Comment,
  DuoInvitation,
  LeaderboardEntry,
  LeaderboardKind,
  Participation,
  Post,
  Profile,
  Reflection,
  Report,
  Season,
  ThemeProposal,
  TimeBlock,
  UserAchievement,
} from "@/lib/types";
import { todayKey } from "@/lib/utils";

/**
 * Curated fallback content used only when Supabase env vars are absent.
 * It is shaped exactly like database rows so the whole UI can be reviewed
 * without pretending anything is persisted. Every mutation is refused with
 * an explicit demo-mode message.
 */

const now = new Date();
const year = now.getFullYear();
const month = now.getMonth();
const dayOfMonth = now.getDate();

const startOfNext = new Date(year, month + 1, 1, 9, 0, 0);

const iso = (date: Date) => date.toISOString();
const day = (offsetFromToday: number, hour = 10) => {
  const d = new Date(year, month, dayOfMonth + offsetFromToday, hour, 0, 0);
  return iso(d);
};
const inMonth = (dayOfMonth: number, hour = 9) => iso(new Date(year, month, dayOfMonth, hour, 0, 0));

// Rajab 1448 AH runs 10 Dec 2026 – 8 Jan 2027 on the Umm al-Qura calendar.
// The neighbouring seasons are Sha'ban and Jumada al-Akhirah.
const rajabStart = new Date(2026, 11, 10, 0, 0, 0);
const rajabEnd = new Date(2027, 0, 8, 23, 59, 59);
const shabanStart = new Date(2027, 0, 9, 0, 0, 0);
const shabanEnd = new Date(2027, 1, 7, 23, 59, 59);
const jumadaStart = new Date(2026, 10, 11, 0, 0, 0);
const jumadaEnd = new Date(2026, 10, 9, 23, 59, 59);
const inRajab = (date: number, hour = 9) => iso(new Date(2026, 11, date, hour, 0, 0));
const inJan = (date: number, hour = 9) => iso(new Date(2027, 0, date, hour, 0, 0));

export const demoCategories: Category[] = [
  { id: "prayer", slug: "prayer", name: "Prayer", description: "Returning to the five daily prayers, gently and on time.", sort_order: 1 },
  { id: "personal-growth", slug: "personal-growth", name: "Personal growth", description: "Small shifts in how you think, rest and show up.", sort_order: 2 },
  { id: "learning", slug: "learning", name: "Learning", description: "Skills, languages and ideas you keep meaning to start.", sort_order: 3 },
  { id: "creativity", slug: "creativity", name: "Creativity", description: "Make things with no audience and no grade.", sort_order: 4 },
  { id: "social", slug: "social", name: "Social skills", description: "Better questions, braver conversations, real listening.", sort_order: 5 },
  { id: "physical", slug: "physical", name: "Physical activity", description: "Move through the world with a little more curiosity.", sort_order: 6 },
  { id: "productivity", slug: "productivity", name: "Productivity", description: "Make room for what actually matters.", sort_order: 7 },
  { id: "new-experiences", slug: "new-experiences", name: "New experiences", description: "Deliberately step off the familiar path.", sort_order: 8 },
];

const category = (slug: string) => demoCategories.find((c) => c.slug === slug) ?? demoCategories[0];

export const demoSeasons: Season[] = [
  {
    id: "season-rajab-on-time",
    name: "RAJAB — ON TIME",
    slug: "rajab-on-time",
    description:
      "A sacred month to return to the five daily prayers. Fajr every day, and every prayer in its own time — without turning it into a scoreboard.",
    objective: "Pray Fajr every day, and pray each of the five prayers within its time.",
    start_date: iso(rajabStart),
    end_date: iso(rajabEnd),
    status: "active",
    created_at: iso(new Date(2026, 10, 20)),
  },
  {
    id: "season-make-room",
    name: "MAKE ROOM",
    slug: "make-room",
    description:
      "Before adding anything new, clear something out. A quieter month about attention, space and what earns a place in your life.",
    objective: "Remove one commitment, object or habit that no longer fits.",
    start_date: iso(shabanStart),
    end_date: iso(shabanEnd),
    status: "upcoming",
    created_at: iso(new Date(2026, 11, 2)),
  },
  {
    id: "season-slow-down",
    name: "SLOW DOWN",
    slug: "slow-down",
    description:
      "Thirty days of doing fewer things properly. Walks without podcasts, meals without screens, and one honest conversation a week.",
    objective: "Protect one unhurried hour every day.",
    start_date: iso(jumadaStart),
    end_date: iso(jumadaEnd),
    status: "completed",
    created_at: iso(new Date(2026, 9, 18)),
  },
];

const activeSeason = demoSeasons[0];

function challenge(input: {
  id: string;
  title: string;
  slug: string;
  description: string;
  instructions: string;
  kind: Challenge["kind"];
  categorySlug: string;
  difficulty: Challenge["difficulty"];
  duration: number;
  week?: number;
  season?: Season | null;
  starts: string;
  ends: string | null;
}): Challenge {
  const season = input.season === undefined ? activeSeason : input.season;
  return {
    id: input.id,
    season_id: season?.id ?? null,
    category_id: input.categorySlug,
    title: input.title,
    slug: input.slug,
    description: input.description,
    instructions: input.instructions,
    kind: input.kind,
    difficulty: input.difficulty,
    duration_minutes: input.duration,
    week_number: input.week ?? null,
    starts_at: input.starts,
    ends_at: input.ends,
    is_published: true,
    created_at: iso(new Date(year, month - 1, 15)),
    category: category(input.categorySlug),
    season: season
      ? { id: season.id, name: season.name, slug: season.slug, status: season.status }
      : null,
  };
}

export const demoChallenges: Challenge[] = [
  challenge({
    id: "ch-monthly-autopilot",
    title: "Return to the prayers",
    slug: "return-to-the-prayers",
    description:
      "This Rajab, pray Fajr every day and give each of the five prayers its own time. Not a streak to defend — a relationship to return to.",
    instructions:
      "The whole month is one simple promise: Fajr every day, and every prayer in its own time.\n\nFajr is the anchor. Prepare what you can the night before — clothes, a place, a glass of water. When the alarm goes off, don't negotiate. If you miss it, pray it as soon as you remember and begin again tomorrow.\n\nFor the other four, set two gentle alerts: one ten minutes before the time enters, one five minutes before it leaves. When the first one sounds, stop what you can.\n\nA late prayer still counts as a prayer. The goal is return, not perfection. Each evening, note which prayers were on time, which were late, and one small thing to adjust tomorrow.\n\nDates follow the Umm al-Qura calendar. Local moon sightings can differ by a day.",
    kind: "monthly",
    categorySlug: "prayer",
    difficulty: "balanced",
    duration: 60,
    starts: iso(rajabStart),
    ends: iso(rajabEnd),
  }),
  challenge({
    id: "ch-week-1-discover",
    title: "The Fajr Anchor",
    slug: "the-fajr-anchor",
    description: "Pray Fajr every day this week. Seven mornings, no negotiation.",
    instructions:
      "Fajr is the quietest promise in the month. This week is just about showing up for it.\n\nThe night before, lay out what you need: clothes, a place to pray, a glass of water. Put your alarm where you have to get up to reach it. Ask someone to wake you if you trust them to.\n\nWhen the alarm sounds, get up before you start thinking. If you sleep through it, pray as soon as you wake — no catching-up theatre, no guilt. Just return.\n\nEach morning, write one word for how it felt. One word is enough.",
    kind: "weekly",
    categorySlug: "prayer",
    difficulty: "balanced",
    duration: 15,
    week: 1,
    starts: inRajab(10, 0),
    ends: inRajab(16, 23),
  }),
  challenge({
    id: "ch-week-2-connect",
    title: "In its time",
    slug: "in-its-time",
    description: "Pray all five prayers within their own windows this week.",
    instructions:
      "Five times a day, the day asks for a small pause. This week, try to meet each prayer while its time is still open.\n\nSet two gentle alerts for each one: ten minutes before it enters, and five minutes before it leaves. When the first sounds, finish the sentence you are on and stop.\n\nA prayer a few minutes late is still a prayer. If you miss the window, make it up straight away rather than at the end of the day.\n\nKeep a plain tally in your notes — F, D, A, M, I — with a tick for on time. Look at the pattern on Sunday, not to judge it, but to see where the friction sits.",
    kind: "weekly",
    categorySlug: "prayer",
    difficulty: "stretch",
    duration: 15,
    week: 2,
    starts: inRajab(17, 0),
    ends: inRajab(23, 23),
  }),
  challenge({
    id: "ch-week-3-create",
    title: "Presence",
    slug: "one-prayer-with-presence",
    description: "Slow one prayer a day. Ten quiet minutes, no phone.",
    instructions:
      "Choose one prayer each day to do slowly. It can be the same one every day, or whichever one you can protect.\n\nLeave your phone in another room. Stand a little longer than you want to. Notice when your mind wanders and bring it back to the words — that noticing is the practice.\n\nYou are not trying to feel anything in particular. You are just giving one prayer your full attention.\n\nAfterwards, write one sentence: what pulled your attention, and what brought it back.",
    kind: "weekly",
    categorySlug: "prayer",
    difficulty: "balanced",
    duration: 10,
    week: 3,
    starts: inRajab(24, 0),
    ends: inRajab(30, 23),
  }),
  challenge({
    id: "ch-week-4-reflect",
    title: "What stayed",
    slug: "what-stayed-from-rajab",
    description: "Look back at Rajab and choose one thing to carry into Sha'ban.",
    instructions:
      "Set aside twenty quiet minutes. Answer four questions in the weekly reflection form: what you experienced, what was difficult, what you learned, and whether you would do it again.\n\nBe honest about the prayers you missed. They are part of the month too. Reflections are private by default; share one only if it might help someone else.\n\nFinally, choose one small practice to carry into Sha'ban: one alarm, one earlier bedtime, one prayer you will protect. Just one.",
    kind: "weekly",
    categorySlug: "personal-growth",
    difficulty: "gentle",
    duration: 20,
    week: 4,
    starts: inRajab(31, 0),
    ends: inJan(8, 23),
  }),
  challenge({
    id: "ch-daily-01",
    title: "Morning without a screen",
    slug: "morning-without-a-screen",
    description: "The first thirty minutes of your day, offline.",
    instructions:
      "Keep your phone out of reach until you have been awake for thirty minutes. Eat something, look outside, or do nothing at all. Notice what you reach for.",
    kind: "daily",
    categorySlug: "personal-growth",
    difficulty: "gentle",
    duration: 30,
    starts: inMonth(2),
    ends: inMonth(2, 23),
  }),
  challenge({
    id: "ch-daily-02",
    title: "Ask a stranger one question",
    slug: "ask-a-stranger-one-question",
    description: "A real question, not directions.",
    instructions:
      "Ask someone you don't know one genuine question. The person at the counter, someone in a queue, a neighbour you've never spoken to. Keep it light and leave space for them not to answer.",
    kind: "daily",
    categorySlug: "social",
    difficulty: "stretch",
    duration: 15,
    starts: inMonth(3),
    ends: inMonth(3, 23),
  }),
  challenge({
    id: "ch-daily-03",
    title: "Learn ten words",
    slug: "learn-ten-words-in-a-new-language",
    description: "Ten words in a language you don't speak. Use one out loud.",
    instructions:
      "Pick a language you have no claim to. Learn ten useful words. Say one of them to another human being, even if it is only 'thank you'.",
    kind: "daily",
    categorySlug: "learning",
    difficulty: "gentle",
    duration: 15,
    starts: inMonth(4),
    ends: inMonth(4, 23),
  }),
  challenge({
    id: "ch-daily-04",
    title: "Draw your street",
    slug: "draw-your-street-from-memory",
    description: "No map, no reference. Just what you think you know.",
    instructions:
      "Draw your street from memory. Mark your home, the trees, the doors you've never opened. Then walk outside and compare. Notice what you never really looked at.",
    kind: "daily",
    categorySlug: "creativity",
    difficulty: "gentle",
    duration: 20,
    starts: inMonth(5),
    ends: inMonth(5, 23),
  }),
  challenge({
    id: "ch-daily-05",
    title: "The 3,000-step detour",
    slug: "three-thousand-step-detour",
    description: "Take a different route home. Keep walking past your turn.",
    instructions:
      "Add roughly 3,000 steps to a journey you make often. Take the route with no practical advantage. Leave your headphones in your bag for the first ten minutes.",
    kind: "daily",
    categorySlug: "physical",
    difficulty: "gentle",
    duration: 30,
    starts: inMonth(6),
    ends: inMonth(6, 23),
  }),
  challenge({
    id: "ch-daily-06",
    title: "Delete twenty things",
    slug: "delete-twenty-things",
    description: "Files, tabs, subscriptions, objects. Twenty is enough.",
    instructions:
      "Remove twenty digital or physical things that no longer earn their space. Do not reorganise them. Delete, unsubscribe, donate, bin. Twenty, then stop.",
    kind: "daily",
    categorySlug: "productivity",
    difficulty: "gentle",
    duration: 15,
    starts: inMonth(7),
    ends: inMonth(7, 23),
  }),
  challenge({
    id: "ch-daily-07",
    title: "Eat something unpronounceable",
    slug: "eat-something-unpronounceable",
    description: "Order the menu item you can't say. Ask how to say it.",
    instructions:
      "Find a food you have never tried, preferably from a place you have never been. Order it without asking what it is. If you like it, learn its name properly.",
    kind: "daily",
    categorySlug: "new-experiences",
    difficulty: "gentle",
    duration: 30,
    starts: inMonth(8),
    ends: inMonth(8, 23),
  }),
  challenge({
    id: "ch-daily-08",
    title: "Write the letter you won't send",
    slug: "write-the-letter-you-wont-send",
    description: "Ten honest lines. No send button.",
    instructions:
      "Write to someone you have unfinished feelings about. Say the thing clearly. You are not going to send it. The point is to hear yourself be honest for ten lines.",
    kind: "daily",
    categorySlug: "personal-growth",
    difficulty: "stretch",
    duration: 20,
    starts: inMonth(9),
    ends: inMonth(9, 23),
  }),
  challenge({
    id: "ch-daily-09",
    title: "Five-ingredient dinner",
    slug: "five-ingredient-dinner",
    description: "Cook one meal with exactly five ingredients, not counting salt.",
    instructions:
      "Make dinner from five ingredients or fewer. No recipe app. Taste as you go. Eat it somewhere other than where you usually eat.",
    kind: "daily",
    categorySlug: "creativity",
    difficulty: "balanced",
    duration: 45,
    starts: inMonth(10),
    ends: inMonth(10, 23),
  }),
  challenge({
    id: "ch-daily-10",
    title: "Call someone you miss",
    slug: "call-someone-you-miss",
    description: "Not a text. A call, or a voice note longer than thirty seconds.",
    instructions:
      "Think of someone you have meant to call for months. Call them. If they don't answer, leave a real message. Do not wait for a good reason.",
    kind: "daily",
    categorySlug: "social",
    difficulty: "balanced",
    duration: 20,
    starts: inMonth(11),
    ends: inMonth(11, 23),
  }),
  challenge({
    id: "ch-daily-11",
    title: "Read something unfamiliar",
    slug: "read-something-unfamiliar",
    description: "Ten pages from a field you know nothing about.",
    instructions:
      "Pick an essay, manual or book from a subject outside your usual orbit. Read ten pages slowly. Write down one question it gave you.",
    kind: "daily",
    categorySlug: "learning",
    difficulty: "gentle",
    duration: 20,
    starts: inMonth(12),
    ends: inMonth(12, 23),
  }),
  challenge({
    id: "ch-daily-12",
    title: "Watch the sky",
    slug: "watch-the-sky",
    description: "Sunrise or sunset. Twenty minutes. No photos required.",
    instructions:
      "Find out when the sun rises or sets. Be outside for it without a screen in your hand. Stay until the light has fully changed. That's it.",
    kind: "daily",
    categorySlug: "new-experiences",
    difficulty: "gentle",
    duration: 30,
    starts: inMonth(13),
    ends: inMonth(13, 23),
  }),
  challenge({
    id: "ch-extra-01",
    title: "The 24-hour no-complaint experiment",
    slug: "no-complaint-experiment",
    description: "One day without complaining, out loud or in writing.",
    instructions:
      "For twenty-four hours, catch yourself before you complain. You don't have to pretend everything is good. Just state what is true without the complaint wrapper.\n\nKeep a tally of the moments you noticed. Most people are surprised by what is left when the complaint is removed.",
    kind: "standalone",
    categorySlug: "personal-growth",
    difficulty: "stretch",
    duration: 1440,
    season: null,
    starts: iso(new Date(year, month - 2, 5)),
    ends: null,
  }),
  challenge({
    id: "ch-extra-02",
    title: "Learn one layer of the cube",
    slug: "learn-one-layer-of-the-cube",
    description: "Not the whole thing. Just enough to solve one layer.",
    instructions:
      "Find one clear tutorial for the beginner's method of a Rubik's cube. Learn only the first layer. Practice until you can do it without the video. Stop there if you want.",
    kind: "standalone",
    categorySlug: "learning",
    difficulty: "balanced",
    duration: 90,
    season: null,
    starts: iso(new Date(year, month - 2, 12)),
    ends: null,
  }),
  challenge({
    id: "ch-extra-03",
    title: "Make a zine about your week",
    slug: "make-a-zine-about-your-week",
    description: "Eight pages, one evening, no design skills required.",
    instructions:
      "Fold three sheets of A4 into a small zine. Fill it with one week of your life: a receipt, a overheard sentence, a diagram, a bad drawing. Photocopy it and give one to a friend.",
    kind: "standalone",
    categorySlug: "creativity",
    difficulty: "balanced",
    duration: 120,
    season: null,
    starts: iso(new Date(year, month - 2, 19)),
    ends: null,
  }),
  challenge({
    id: "ch-extra-04",
    title: "Host a five-question dinner",
    slug: "host-a-five-question-dinner",
    description: "Invite three people. Ask five better questions.",
    instructions:
      "Invite three people you don't usually put in the same room. Prepare five questions that are not about work. Keep them on a card so you don't default to logistics.\n\nAsk one at the start, one over food, one when the plates are cleared, one outside, and one as people leave.",
    kind: "standalone",
    categorySlug: "social",
    difficulty: "stretch",
    duration: 180,
    season: null,
    starts: iso(new Date(year, month - 2, 26)),
    ends: null,
  }),
  challenge({
    id: "ch-extra-05",
    title: "Ten thousand steps somewhere new",
    slug: "ten-thousand-steps-somewhere-new",
    description: "Walk a neighbourhood you've never had a reason to visit.",
    instructions:
      "Pick a part of your city you have never walked. Get there without planning a route. Walk 10,000 steps. Stop for one drink somewhere local.",
    kind: "standalone",
    categorySlug: "physical",
    difficulty: "balanced",
    duration: 150,
    season: null,
    starts: iso(new Date(year, month - 2, 3)),
    ends: null,
  }),
  challenge({
    id: "ch-extra-06",
    title: "Design your ideal unproductive day",
    slug: "design-your-ideal-unproductive-day",
    description: "Plan it, then actually take it.",
    instructions:
      "Write a schedule for a day with no output. Include the things you only do when you are avoiding work. Protect it in your calendar like a meeting. Then take it without apologising.",
    kind: "standalone",
    categorySlug: "productivity",
    difficulty: "gentle",
    duration: 480,
    season: null,
    starts: iso(new Date(year, month - 2, 10)),
    ends: null,
  }),
  challenge({
    id: "ch-extra-07",
    title: "Say yes to one invitation",
    slug: "say-yes-to-one-invitation",
    description: "The one you would normally decline for a reasonable excuse.",
    instructions:
      "This week, accept one invitation you would usually turn down. It can be small. Go for the experience, not to be seen. Stay twenty minutes longer than you want to.",
    kind: "standalone",
    categorySlug: "new-experiences",
    difficulty: "stretch",
    duration: 120,
    season: null,
    starts: iso(new Date(year, month - 2, 17)),
    ends: null,
  }),
  challenge({
    id: "ch-extra-08",
    title: "Send a genuine thank-you",
    slug: "send-a-genuine-thank-you",
    description: "Name the specific thing they did and why it mattered.",
    instructions:
      "Think of someone who helped you and never got a proper thank-you. Write to them. Name the specific thing, the effect it had, and why you still remember it. Send it by post if you can.",
    kind: "standalone",
    categorySlug: "personal-growth",
    difficulty: "gentle",
    duration: 30,
    season: null,
    starts: iso(new Date(year, month - 2, 24)),
    ends: null,
  }),
  challenge({
    id: "ch-prev-01",
    title: "One unhurried hour",
    slug: "one-unhurried-hour",
    description: "An hour with no inputs, no output, no audience.",
    instructions:
      "Take one hour with nothing to consume and nothing to produce. Walk, sit, cook, stare. If you reach for your phone, put it down again. Repeat once this week.",
    kind: "weekly",
    categorySlug: "personal-growth",
    difficulty: "gentle",
    duration: 60,
    week: 1,
    season: demoSeasons[2],
    starts: iso(new Date(year, month - 1, 2)),
    ends: iso(new Date(year, month - 1, 8, 23)),
  }),
  challenge({
    id: "ch-prev-02",
    title: "A meal without a screen",
    slug: "a-meal-without-a-screen",
    description: "One meal, no phone at the table, no background noise.",
    instructions:
      "Eat one meal this week with no screen and no background audio. If you are with someone, talk. If you are alone, notice the food. Stay at the table for ten minutes after you finish.",
    kind: "weekly",
    categorySlug: "personal-growth",
    difficulty: "gentle",
    duration: 45,
    week: 2,
    season: demoSeasons[2],
    starts: iso(new Date(year, month - 1, 9)),
    ends: iso(new Date(year, month - 1, 15, 23)),
  }),
  challenge({
    id: "ch-next-01",
    title: "Clear one surface",
    slug: "clear-one-surface",
    description: "Choose the surface that quietly stresses you out. Empty it fully.",
    instructions:
      "Pick one surface: a desk, a shelf, a kitchen counter. Take everything off it. Put back only what you used this week. Leave the rest empty for seven days.",
    kind: "weekly",
    categorySlug: "productivity",
    difficulty: "gentle",
    duration: 45,
    week: 1,
    season: demoSeasons[1],
    starts: iso(startOfNext),
    ends: iso(new Date(year, month + 1, 7, 23)),
  }),
];

export const demoProfiles: Profile[] = [
  {
    id: "profile-alex",
    username: "alexrivera",
    display_name: "Alex Rivera",
    bio: "Product designer in Lisbon. Here to stop treating life as a backlog. Currently trying to be worse at small talk and better at long walks.",
    avatar_url: null,
    role: "admin",
    is_public: true,
    show_activity: true,
    show_reflections: true,
    created_at: iso(new Date(year - 1, 8, 14)),
  },
  {
    id: "profile-maya",
    username: "mayachen",
    display_name: "Maya Chen",
    bio: "Bookseller, amateur baker, serial re-reader. I joined for the weekly missions and stayed for the people.",
    avatar_url: null,
    role: "moderator",
    is_public: true,
    show_activity: true,
    show_reflections: true,
    created_at: iso(new Date(year - 1, 9, 2)),
  },
  {
    id: "profile-jonas",
    username: "jonasw",
    display_name: "Jonas Weber",
    bio: "Architecture student in Berlin. Learning that not everything needs to be useful.",
    avatar_url: null,
    role: "user",
    is_public: true,
    show_activity: true,
    show_reflections: true,
    created_at: iso(new Date(year - 1, 10, 8)),
  },
  {
    id: "profile-priya",
    username: "priya-n",
    display_name: "Priya Nair",
    bio: "Engineer, mother of two, recovering perfectionist. My monthly goal is usually to do the thing badly.",
    avatar_url: null,
    role: "user",
    is_public: true,
    show_activity: true,
    show_reflections: false,
    created_at: iso(new Date(year - 1, 7, 19)),
  },
  {
    id: "profile-sam",
    username: "samokafor",
    display_name: "Sam Okafor",
    bio: "Nurse, runner, terrible guitarist. I will always choose the challenge that involves leaving the house.",
    avatar_url: null,
    role: "user",
    is_public: true,
    show_activity: true,
    show_reflections: true,
    created_at: iso(new Date(year, 0, 11)),
  },
  {
    id: "profile-leila",
    username: "leilab",
    display_name: "Leila Benali",
    bio: "Illustrator and professional beginner. Ask me about the zine I made in one evening.",
    avatar_url: null,
    role: "user",
    is_public: true,
    show_activity: true,
    show_reflections: true,
    created_at: iso(new Date(year, 1, 3)),
  },
  {
    id: "profile-theo",
    username: "theomartin",
    display_name: "Theo Martin",
    bio: "Teacher. Trying to take my own advice about curiosity. Very good at starting, working on finishing.",
    avatar_url: null,
    role: "user",
    is_public: true,
    show_activity: true,
    show_reflections: true,
    created_at: iso(new Date(year, 2, 21)),
  },
  {
    id: "profile-nina",
    username: "nina-v",
    display_name: "Nina Volkova",
    bio: "New here. Hoping accountability is less intimidating in a group.",
    avatar_url: null,
    role: "user",
    is_public: false,
    show_activity: false,
    show_reflections: false,
    created_at: iso(new Date(year, month - 1, 28)),
  },
];

const profile = (id: string) => demoProfiles.find((p) => p.id === id) ?? demoProfiles[0];

export const demoViewer = {
  id: "profile-alex",
  email: "alex@demo.levelup.local",
  profile: profile("profile-alex"),
  isDemo: true,
};

export const demoAchievements: Achievement[] = [
  { id: "ach-first-step", code: "first_step", name: "First Step", description: "Complete your first mission.", icon: "footprints", sort_order: 1 },
  { id: "ach-consistent", code: "consistent", name: "Consistent", description: "Complete seven daily missions.", icon: "flame", sort_order: 2 },
  { id: "ach-explorer", code: "explorer", name: "Explorer", description: "Complete five experience-based challenges.", icon: "compass", sort_order: 3 },
  { id: "ach-reflector", code: "reflector", name: "Reflector", description: "Write four weekly reflections.", icon: "notebook-pen", sort_order: 4 },
  { id: "ach-community-hero", code: "community_hero", name: "Community Hero", description: "Receive ten helpful reactions for supporting other members.", icon: "heart-handshake", sort_order: 5 },
  { id: "ach-season-finisher", code: "season_finisher", name: "Season Finisher", description: "Complete all four weekly missions in a season.", icon: "mountain", sort_order: 6 },
];

export const demoUserAchievements: UserAchievement[] = [
  { id: "ua-1", user_id: "profile-alex", achievement_id: "ach-first-step", earned_at: iso(new Date(year, month - 1, 4)), achievement: demoAchievements[0] },
  { id: "ua-2", user_id: "profile-alex", achievement_id: "ach-explorer", earned_at: iso(new Date(year, month - 1, 22)), achievement: demoAchievements[2] },
  { id: "ua-3", user_id: "profile-alex", achievement_id: "ach-consistent", earned_at: iso(new Date(year, month, 2)), achievement: demoAchievements[1] },
];

export const demoParticipations: Participation[] = [
  ...["ch-daily-01", "ch-daily-03", "ch-daily-04", "ch-daily-05", "ch-daily-06", "ch-daily-07", "ch-daily-09", "ch-extra-01", "ch-extra-03", "ch-extra-05", "ch-extra-08", "ch-prev-01", "ch-prev-02"].map((challengeId, index) => ({
    id: `part-${index}`,
    user_id: "profile-alex",
    challenge_id: challengeId,
    status: "completed" as const,
    started_at: day(-20 + index),
    completed_at: day(-19 + index),
    created_at: day(-21 + index),
  })),
  {
    id: "part-current",
    user_id: "profile-alex",
    challenge_id: "ch-week-1-discover",
    status: "completed",
    started_at: inRajab(10),
    completed_at: inRajab(15, 18),
    created_at: inRajab(10),
  },
  {
    id: "part-week-2",
    user_id: "profile-alex",
    challenge_id: "ch-week-2-connect",
    status: "in_progress",
    started_at: inRajab(17),
    completed_at: null,
    created_at: inRajab(17),
  },
  {
    id: "part-monthly",
    user_id: "profile-alex",
    challenge_id: "ch-monthly-autopilot",
    status: "in_progress",
    started_at: inRajab(12),
    completed_at: null,
    created_at: inRajab(12),
  },
];

/** Sample days already marked on the monthly challenge (demo only). Gaps are intentional. */
export const demoCheckIns: CheckIn[] = (() => {
  const pad = (n: number) => String(n).padStart(2, "0");
  const todayKey = `${year}-${pad(month + 1)}-${pad(dayOfMonth)}`;
  const start = new Date(rajabStart);
  const end = new Date(Math.min(now.getTime(), rajabEnd.getTime()));
  const rows: CheckIn[] = [];
  let i = 0;
  for (let cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const d = cursor.getDate();
    const key = `${y}-${pad(m + 1)}-${pad(d)}`;
    if (key > todayKey) break;
    // Skip roughly every 4th day so the grid shows a lived-in pattern.
    if (i % 4 === 3) {
      i += 1;
      continue;
    }
    rows.push({
      id: `check-${rows.length + 1}`,
      user_id: "profile-alex",
      challenge_id: "ch-monthly-autopilot",
      day: key,
      note: null,
      created_at: iso(new Date(y, m, d, 6 + (i % 2), 0, 0)),
    });
    i += 1;
  }
  return rows;
})();

/** Sample daily check-ins for the active season. Gaps are intentional. */
export const demoDailyCheckIns: DailyCheckIn[] = (() => {
  const pad = (n: number) => String(n).padStart(2, "0");
  const start = new Date(rajabStart);
  const end = new Date(Math.min(now.getTime(), rajabEnd.getTime()));
  const rows: DailyCheckIn[] = [];
  let dayNumber = 0;
  for (let cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
    dayNumber += 1;
    if (dayNumber % 4 === 3) continue;
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const d = cursor.getDate();
    const created = new Date(y, m, d, 6 + (dayNumber % 2), 0, 0);
    rows.push({
      id: `daily-check-${dayNumber}`,
      user_id: "profile-alex",
      season_id: activeSeason.id,
      day_number: dayNumber,
      check_date: `${y}-${pad(m + 1)}-${pad(d)}`,
      completed: true,
      note: dayNumber === 1 ? "First day. Went to bed earlier." : null,
      created_at: iso(created),
      updated_at: iso(created),
    });
  }
  return rows;
})();

export const demoTimeBlocks: TimeBlock[] = [
  {
    id: "time-fajr",
    user_id: "profile-alex",
    block_date: todayKey(),
    start_time: "05:00",
    end_time: "05:30",
    title: "Fajr and a quiet minute",
    note: "Phone stays in the other room.",
    created_at: iso(new Date()),
    updated_at: iso(new Date()),
  },
  {
    id: "time-focus",
    user_id: "profile-alex",
    block_date: todayKey(),
    start_time: "09:00",
    end_time: "11:00",
    title: "Focus block",
    note: "One thing only.",
    created_at: iso(new Date()),
    updated_at: iso(new Date()),
  },
  {
    id: "time-walk",
    user_id: "profile-alex",
    block_date: todayKey(),
    start_time: "13:00",
    end_time: "13:30",
    title: "Walk after lunch",
    note: null,
    created_at: iso(new Date()),
    updated_at: iso(new Date()),
  },
  {
    id: "time-reflect",
    user_id: "profile-alex",
    block_date: todayKey(),
    start_time: "21:00",
    end_time: "21:20",
    title: "Evening reflection",
    note: "Three lines before bed.",
    created_at: iso(new Date()),
    updated_at: iso(new Date()),
  },
];

export const demoReflections: Reflection[] = [
  {
    id: "ref-1",
    user_id: "profile-alex",
    challenge_id: "ch-week-1-discover",
    season_id: activeSeason.id,
    week_number: 1,
    experience:
      "Fajr every day this week. I slept through Tuesday and prayed as soon as I woke, then carried on. The other six were on time. The mornings were much quieter than I expected — the hardest part was getting out of bed before I started thinking.",
    difficulty:
      "The alarm. I moved it across the room on Thursday and that helped more than any motivational trick.",
    learned:
      "Getting up is mostly a decision I can make the night before. The version of me at 5am has very little negotiating power.",
    would_repeat: true,
    is_public: true,
    created_at: day(-6),
    author: profile("profile-alex"),
    challenge: { id: "ch-week-1-discover", title: "The Fajr Anchor", slug: "the-fajr-anchor" },
  },
  {
    id: "ref-2",
    user_id: "profile-alex",
    challenge_id: "ch-daily-08",
    season_id: activeSeason.id,
    week_number: 2,
    experience: "I wrote the letter. Ten lines turned into two pages. I didn't send it.",
    difficulty: "Starting. Once I started it was hard to stop.",
    learned: "Clarity arrived before forgiveness did. Both were useful.",
    would_repeat: false,
    is_public: false,
    created_at: day(-2),
    author: profile("profile-alex"),
    challenge: { id: "ch-daily-08", title: "Write the letter you won't send", slug: "write-the-letter-you-wont-send" },
  },
  {
    id: "ref-3",
    user_id: "profile-maya",
    challenge_id: "ch-week-1-discover",
    season_id: activeSeason.id,
    week_number: 1,
    experience:
      "I prayed Fajr all seven days. On Friday I woke up before the alarm and sat for a minute before praying. That minute was the best part of the week.",
    difficulty:
      "Waking up the mornings after a late night. I stopped trying to make it perfect and just kept showing up.",
    learned: "Nobody is keeping score. I was the only one making it heavy.",
    would_repeat: true,
    is_public: true,
    created_at: day(-5),
    author: profile("profile-maya"),
    challenge: { id: "ch-week-1-discover", title: "The Fajr Anchor", slug: "the-fajr-anchor" },
  },
];

export const demoPosts: Post[] = [
  {
    id: "post-1",
    user_id: "profile-maya",
    challenge_id: "ch-week-1-discover",
    body: "Seven for seven, with one made up after I slept through Tuesday. I put the alarm across the room on day three and that changed everything.\n\nThe part I didn't expect: the two quiet minutes before the prayer. I used to rush straight into it. Now I sit for a moment, and it changes the whole morning.",
    image_url: null,
    is_hidden: false,
    created_at: day(0, 9),
    updated_at: day(0, 9),
    author: profile("profile-maya"),
    challenge: { id: "ch-week-1-discover", title: "The Fajr Anchor", slug: "the-fajr-anchor" },
    comment_count: 3,
    reactions: { support: 14, helpful: 6, inspired: 18 },
    viewer_reactions: ["inspired"],
  },
  {
    id: "post-2",
    user_id: "profile-jonas",
    challenge_id: "ch-week-2-connect",
    body: "Two alerts per prayer felt like overengineering until I actually tried it. The ten-minute warning is the one that works — enough time to finish what I'm doing instead of abandoning it mid-sentence.\n\nFour of five on time today. Maghrib got away from me and I made it up as soon as I remembered. Apparently that still counts.",
    image_url: null,
    is_hidden: false,
    created_at: day(0, 7),
    updated_at: day(0, 7),
    author: profile("profile-jonas"),
    challenge: { id: "ch-week-2-connect", title: "In its time", slug: "in-its-time" },
    comment_count: 2,
    reactions: { support: 9, helpful: 11, inspired: 7 },
    viewer_reactions: ["helpful"],
  },
  {
    id: "post-3",
    user_id: "profile-priya",
    challenge_id: "ch-daily-06",
    body: "Twenty things deleted. It took eleven minutes. I have been 'meaning to sort that out' for approximately nine months.\n\nNot posting a before-and-after. Just noting that the barrier was smaller than the story I told about it.",
    image_url: null,
    is_hidden: false,
    created_at: day(-1, 18),
    updated_at: day(-1, 18),
    author: profile("profile-priya"),
    challenge: { id: "ch-daily-06", title: "Delete twenty things", slug: "delete-twenty-things" },
    comment_count: 1,
    reactions: { support: 22, helpful: 4, inspired: 6 },
    viewer_reactions: [],
  },
  {
    id: "post-4",
    user_id: "profile-leila",
    challenge_id: "ch-week-3-create",
    body: "One prayer a day, slowly. I picked Isha because nothing is chasing me then. The first few minutes were all dinner plans; somewhere in the middle I stopped trying and just stood there.\n\nSentence in my notes afterwards: 'the phone was the loudest thing in the room, and it wasn't even in the room.'",
    image_url: null,
    is_hidden: false,
    created_at: day(-2, 20),
    updated_at: day(-2, 20),
    author: profile("profile-leila"),
    challenge: { id: "ch-week-3-create", title: "Presence", slug: "one-prayer-with-presence" },
    comment_count: 2,
    reactions: { support: 17, helpful: 3, inspired: 24 },
    viewer_reactions: ["inspired", "support"],
  },
  {
    id: "post-5",
    user_id: "profile-theo",
    challenge_id: null,
    body: "Question for anyone further along: when you miss Fajr, do you make it up straight away or just start again the next day?\n\nI keep treating one missed morning like the whole week is ruined, and then it kind of is.",
    image_url: null,
    is_hidden: false,
    created_at: day(-3, 11),
    updated_at: day(-3, 11),
    author: profile("profile-theo"),
    challenge: null,
    comment_count: 4,
    reactions: { support: 12, helpful: 8, inspired: 2 },
    viewer_reactions: [],
  },
  {
    id: "post-6",
    user_id: "profile-sam",
    challenge_id: "ch-daily-05",
    body: "3,000-step detour turned into 9,000 steps and a coffee in a part of town I've only ever driven through. Saw a shop that repairs accordions. I do not play the accordion. I now know where to go if I start.",
    image_url: null,
    is_hidden: false,
    created_at: day(-4, 16),
    updated_at: day(-4, 16),
    author: profile("profile-sam"),
    challenge: { id: "ch-daily-05", title: "The 3,000-step detour", slug: "three-thousand-step-detour" },
    comment_count: 1,
    reactions: { support: 8, helpful: 2, inspired: 13 },
    viewer_reactions: [],
  },
];

export const demoComments: Comment[] = [
  {
    id: "comment-1",
    post_id: "post-1",
    user_id: "profile-leila",
    body: "The two quiet minutes before. I started doing that too — it's the only part of the morning I don't rush.",
    is_hidden: false,
    created_at: day(0, 10),
    author: profile("profile-leila"),
  },
  {
    id: "comment-2",
    post_id: "post-1",
    user_id: "profile-alex",
    body: "Moving the alarm across the room is the only piece of advice like this I've ever actually followed.",
    is_hidden: false,
    created_at: day(0, 11),
    author: profile("profile-alex"),
  },
  {
    id: "comment-3",
    post_id: "post-1",
    user_id: "profile-maya",
    body: "Tuesday counts too. You made it up, which is the whole point of this month.",
    is_hidden: false,
    created_at: day(0, 12),
    author: profile("profile-maya"),
  },
  {
    id: "comment-4",
    post_id: "post-2",
    user_id: "profile-priya",
    body: "The ten-minute alert is doing a lot of heavy lifting for me too. I'd never thought about it that way.",
    is_hidden: false,
    created_at: day(0, 8),
    author: profile("profile-priya"),
  },
  {
    id: "comment-5",
    post_id: "post-4",
    user_id: "profile-alex",
    body: "Please post the sentence. 'The loudest thing in the room' is going straight into my notes.",
    is_hidden: false,
    created_at: day(-1, 9),
    author: profile("profile-alex"),
  },
  {
    id: "comment-6",
    post_id: "post-5",
    user_id: "profile-maya",
    body: "For me, making it up straight away is gentler. Treating it as a failed day is what actually costs me the next one.",
    is_hidden: false,
    created_at: day(-2, 14),
    author: profile("profile-maya"),
  },
  {
    id: "comment-7",
    post_id: "post-5",
    user_id: "profile-jonas",
    body: "Same here. One missed Fajr used to turn into a missed week. Now I pray it and move on.",
    is_hidden: false,
    created_at: day(-2, 16),
    author: profile("profile-jonas"),
  },
  {
    id: "comment-8",
    post_id: "post-3",
    user_id: "profile-sam",
    body: "Eleven minutes. I'm writing that on a sticky note.",
    is_hidden: false,
    created_at: day(-1, 19),
    author: profile("profile-sam"),
  },
  {
    id: "comment-9",
    post_id: "post-6",
    user_id: "profile-theo",
    body: "The accordion repair shop is now my favourite place I've never been.",
    is_hidden: false,
    created_at: day(-3, 9),
    author: profile("profile-theo"),
  },
  {
    id: "comment-10",
    post_id: "post-5",
    user_id: "profile-sam",
    body: "If you feel lighter after making it up, the prayer was never the heavy part. The story you tell about it is.",
    is_hidden: false,
    created_at: day(-2, 20),
    author: profile("profile-sam"),
  },
  {
    id: "comment-11",
    post_id: "post-2",
    user_id: "profile-leila",
    body: "This is the most unglamorous thing I've read all week, and somehow the most useful.",
    is_hidden: false,
    created_at: day(0, 9),
    author: profile("profile-leila"),
  },
  {
    id: "comment-12",
    post_id: "post-5",
    user_id: "profile-priya",
    body: "You don't have to solve this before the next prayer. Just make the next one.",
    is_hidden: false,
    created_at: day(-1, 7),
    author: profile("profile-priya"),
  },
];

export const demoAnnouncements: Announcement[] = [
  {
    id: "ann-1",
    title: "Week 2 is live: In its time",
    body: "Five prayers, each within its own window. Two gentle alerts are enough. The weekly reflection opens at the end of Rajab.",
    kind: "update",
    is_published: true,
    published_at: day(0, 8),
    created_at: day(0, 7),
  },
  {
    id: "ann-2",
    title: "Theme voting closes Friday",
    body: "Three proposals for next season are open for a vote. One vote per member; results are reviewed by the moderation team.",
    kind: "event",
    is_published: true,
    published_at: day(-2, 12),
    created_at: day(-2, 10),
  },
  {
    id: "ann-3",
    title: "A note on reflections",
    body: "Reflections are private by default. Sharing is optional, and you can change your mind at any time.",
    kind: "note",
    is_published: true,
    published_at: day(-9, 9),
    created_at: day(-9, 9),
  },
];

export const demoNotifications: AppNotification[] = [
  {
    id: "notif-1",
    user_id: "profile-alex",
    type: "mission",
    title: "Week 2 mission is live",
    body: "In its time — five prayers, each within its own window.",
    link: "/challenges/in-its-time",
    read_at: null,
    created_at: day(0, 8),
  },
  {
    id: "notif-2",
    user_id: "profile-alex",
    type: "comment",
    title: "Maya replied to your reflection",
    body: "“The version of me at 5am has very little negotiating power.”",
    link: "/profile/alexrivera",
    read_at: null,
    created_at: day(0, 10),
  },
  {
    id: "notif-3",
    user_id: "profile-alex",
    type: "achievement",
    title: "You earned Consistent",
    body: "Seven daily missions completed. Quietly impressive.",
    link: "/profile/alexrivera",
    read_at: day(-1, 9),
    created_at: day(-2, 21),
  },
  {
    id: "notif-4",
    user_id: "profile-alex",
    type: "duo",
    title: "Maya invited you to a duo challenge",
    body: "“Do week three together? Let's both slow down one prayer a day.”",
    link: "/notifications",
    read_at: day(-1, 9),
    created_at: day(-2, 14),
  },
  {
    id: "notif-5",
    user_id: "profile-alex",
    type: "announcement",
    title: "Theme voting closes Friday",
    body: "Help choose what we work on next month.",
    link: "/explore",
    read_at: day(-2, 13),
    created_at: day(-2, 12),
  },
  {
    id: "notif-6",
    user_id: "profile-alex",
    type: "reaction",
    title: "Jonas found your post helpful",
    body: "On “Getting up is a decision you make the night before”.",
    link: "/community",
    read_at: day(-4, 9),
    created_at: day(-4, 8),
  },
];

export const demoThemeProposals: ThemeProposal[] = [
  {
    id: "theme-1",
    title: "THE UNCOMFORTABLE MONTH",
    description:
      "One small act of courage each week: the conversation, the class, the ask. Not discomfort for its own sake — the kind that expands what you think you're allowed to do.",
    created_by: "profile-maya",
    status: "open",
    created_at: day(-8),
    vote_count: 42,
    has_voted: true,
    proposer: { username: "mayachen", display_name: "Maya Chen" },
  },
  {
    id: "theme-2",
    title: "MAKE SOMETHING EVERY DAY",
    description:
      "A daily creative practice with a very low bar. Ten minutes counts. Bad work is the point. Ends with one thing you're willing to show someone.",
    created_by: "profile-leila",
    status: "open",
    created_at: day(-8),
    vote_count: 36,
    has_voted: false,
    proposer: { username: "leilab", display_name: "Leila Benali" },
  },
  {
    id: "theme-3",
    title: "OUTSIDE",
    description:
      "A month organised around being outdoors: long walks, cold mornings, eating outside, noticing weather. Built for people who spend too long indoors.",
    created_by: "profile-sam",
    status: "open",
    created_at: day(-8),
    vote_count: 31,
    has_voted: false,
    proposer: { username: "samokafor", display_name: "Sam Okafor" },
  },
];

export const demoReports: Report[] = [
  {
    id: "report-1",
    reporter_id: "profile-priya",
    target_type: "post",
    target_id: "post-hidden-demo",
    reason: "Spam or advertising",
    details: "Repeated links to a supplement shop in three comments.",
    status: "open",
    created_at: day(-1, 12),
    resolved_at: null,
    reporter: { username: "priya-n", display_name: "Priya Nair" },
    target_preview: "“Best nootropic stack for focus — link in bio…”",
  },
  {
    id: "report-2",
    reporter_id: "profile-jonas",
    target_type: "comment",
    target_id: "comment-demo",
    reason: "Harassment or personal attack",
    details: "Targeted comment about another member's appearance.",
    status: "reviewing",
    created_at: day(-3, 17),
    resolved_at: null,
    reporter: { username: "jonasw", display_name: "Jonas Weber" },
    target_preview: "“Maybe try the challenge about leaving the house…”",
  },
];

export const demoSuggestions: ChallengeSuggestion[] = [
  {
    id: "suggestion-1",
    user_id: "profile-theo",
    title: "Teach someone something you take for granted",
    description: "Spend an hour teaching a friend a skill you assume everyone has. Watch what you can't explain.",
    category_id: "learning",
    status: "new",
    created_at: day(-2),
    author: { username: "theomartin", display_name: "Theo Martin" },
  },
  {
    id: "suggestion-2",
    user_id: "profile-nina",
    title: "Eat lunch somewhere you can't use your phone",
    description: "A bench, a park, a table with no signal. One meal without a second screen.",
    category_id: "personal-growth",
    status: "reviewing",
    created_at: day(-5),
    author: { username: "nina-v", display_name: "Nina Volkova" },
  },
];

export const demoDuoInvitations: DuoInvitation[] = [
  {
    id: "duo-1",
    sender_id: "profile-maya",
    recipient_id: "profile-alex",
    challenge_id: "ch-week-3-create",
    message: "Do week three together? Let's both slow down one prayer a day.",
    status: "pending",
    created_at: day(-2, 14),
    sender: { username: "mayachen", display_name: "Maya Chen", avatar_url: null },
    challenge: { id: "ch-week-3-create", title: "Presence", slug: "one-prayer-with-presence" },
  },
];

// Add author objects to posts for convenience in the UI.
for (const post of demoPosts) {
  post.author = profile(post.user_id);
  if (post.challenge) {
    const c = demoChallenges.find((ch) => ch.id === post.challenge_id);
    post.challenge = c ? { id: c.id, title: c.title, slug: c.slug } : null;
  }
}

export function demoLeaderboard(kind: LeaderboardKind): LeaderboardEntry[] {
  const units: Record<LeaderboardKind, string> = {
    consistent: "weeks active",
    completed: "challenges",
    helpful: "helpful reactions",
    creative: "creative works",
  };
  const values: Record<LeaderboardKind, number[]> = {
    consistent: [8, 7, 7, 6, 6, 5, 4, 3],
    completed: [24, 21, 19, 16, 14, 11, 8, 6],
    helpful: [34, 27, 22, 18, 15, 12, 9, 4],
    creative: [12, 10, 9, 8, 7, 6, 5, 4],
  };
  const order = ["profile-maya", "profile-alex", "profile-priya", "profile-sam", "profile-jonas", "profile-leila", "profile-theo", "profile-nina"];
  return order.map((id, index) => {
    const p = profile(id);
    return {
      user_id: p.id,
      username: p.username,
      display_name: p.display_name,
      avatar_url: p.avatar_url,
      value: values[kind][index],
      unit: units[kind],
    };
  });
}

export function demoAdminStats(): AdminStats {
  return {
    members: 284,
    activeSeasons: 1,
    publishedChallenges: 25,
    completions: 1482,
    openReports: 2,
    postsLast7Days: 63,
    activity: [
      { label: "W1", value: 118 },
      { label: "W2", value: 146 },
      { label: "W3", value: 97 },
      { label: "W4", value: 172 },
      { label: "W5", value: 158 },
      { label: "W6", value: 191 },
      { label: "W7", value: 204 },
      { label: "W8", value: 231 },
    ],
  };
}

export function currentDemoWeek() {
  // Week one of Rajab 1448 starts on 10 Dec 2026.
  const start = new Date(2026, 11, 10).getTime();
  const daysSinceStart = Math.floor((Date.now() - start) / (24 * 60 * 60 * 1000));
  return Math.min(4, Math.max(1, Math.floor(daysSinceStart / 7) + 1));
}

export function demoWeekChallenge(week = currentDemoWeek()) {
  return demoChallenges.find((c) => c.kind === "weekly" && c.week_number === week) ?? null;
}

export function demoSeasonForChallenge(challengeId: string) {
  const c = demoChallenges.find((ch) => ch.id === challengeId);
  return demoSeasons.find((s) => s.id === c?.season_id) ?? null;
}

export const demoActiveSeason = activeSeason;
