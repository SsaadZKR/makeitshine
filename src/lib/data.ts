import "server-only";

import { cache } from "react";

import {
  demoAchievements,
  demoActiveSeason,
  demoAdminStats,
  demoAnnouncements,
  demoCategories,
  demoChallenges,
  demoCheckIns,
  demoDailyCheckIns,
  demoComments,
  demoDuoInvitations,
  demoLeaderboard,
  demoNotifications,
  demoParticipations,
  demoPosts,
  demoProfiles,
  demoReflections,
  demoReports,
  demoSeasons,
  demoSuggestions,
  demoThemeProposals,
  demoTimeBlocks,
  demoUserAchievements,
  demoWeekChallenge,
  currentDemoWeek,
} from "@/lib/demo-data";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type {
  Achievement,
  AdminStats,
  Announcement,
  AppNotification,
  Category,
  Challenge,
  ChallengeFilters,
  ChallengeSuggestion,
  CheckIn,
  DailyCheckIn,
  Comment,
  DuoInvitation,
  GoalVault,
  PrivateGoalRow,
  VisionPhotoRow,
  FeedFilters,
  LeaderboardEntry,
  LeaderboardKind,
  Participation,
  Post,
  Profile,
  ProfileBundle,
  ReactionKind,
  Reflection,
  Report,
  SavedChallenge,
  Season,
  ThemeProposal,
  TimeBlock,
  UserAchievement,
} from "@/lib/types";
import { daysBetween } from "@/lib/utils";

function fail(context: string, message: string | undefined): never {
  throw new Error(`${context}: ${message ?? "database request failed"}`);
}

const photoJoin = "category:categories(id, slug, name, description, sort_order)";
const seasonJoin = "season:seasons(id, name, slug, status)";

const demoParticipationsForViewer = demoParticipations;

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!isSupabaseConfigured) return demoCategories;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) fail("Could not load categories", error.message);
  return (data ?? []) as Category[];
});

export const getSeasons = cache(async (): Promise<Season[]> => {
  if (!isSupabaseConfigured) return demoSeasons;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("seasons")
    .select("*")
    .order("start_date", { ascending: false });
  if (error) fail("Could not load seasons", error.message);
  return (data ?? []) as Season[];
});

export const getActiveSeason = cache(async (): Promise<Season | null> => {
  if (!isSupabaseConfigured) return demoActiveSeason;
  const supabase = await createClient();
  const today = new Date().toISOString();
  const { data, error } = await supabase
    .from("seasons")
    .select("*")
    .eq("status", "active")
    .lte("start_date", today)
    .gte("end_date", today)
    .order("start_date", { ascending: false })
    .limit(1)
    .maybeSingle<Season>();
  if (error) fail("Could not load the active season", error.message);
  if (data) return data;

  const { data: fallback } = await supabase
    .from("seasons")
    .select("*")
    .order("start_date", { ascending: false })
    .limit(1)
    .maybeSingle<Season>();
  return fallback ?? null;
});

export const getSeasonBySlug = cache(async (slug: string): Promise<Season | null> => {
  if (!isSupabaseConfigured) return demoSeasons.find((s) => s.slug === slug) ?? null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("seasons")
    .select("*")
    .eq("slug", slug)
    .maybeSingle<Season>();
  if (error) fail("Could not load that season", error.message);
  return data ?? null;
});

export const getChallenges = cache(async (filters: ChallengeFilters = {}): Promise<Challenge[]> => {
  const { kind = "all", category, search, seasonId, limit, includeUnpublished } = filters;

  if (!isSupabaseConfigured) {
    let results = demoChallenges.filter((c) => c.is_published);
    if (kind === "archived") {
      results = results.filter((c) => c.ends_at && new Date(c.ends_at) < new Date());
    } else if (kind !== "all") {
      results = results.filter((c) => c.kind === kind);
    }
    if (category) results = results.filter((c) => c.category?.slug === category);
    if (seasonId) results = results.filter((c) => c.season_id === seasonId);
    if (search) {
      const q = search.toLowerCase();
      results = results.filter(
        (c) => c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
      );
    }
    results = results.sort((a, b) => {
      const order = { monthly: 0, weekly: 1, daily: 2, standalone: 3 };
      if (order[a.kind] !== order[b.kind]) return order[a.kind] - order[b.kind];
      return (a.week_number ?? 0) - (b.week_number ?? 0);
    });
    return typeof limit === "number" ? results.slice(0, limit) : results;
  }

  const supabase = await createClient();
  let query = supabase
    .from("challenges")
    .select(`*, ${photoJoin}, ${seasonJoin}`)
    .order("kind", { ascending: true })
    .order("starts_at", { ascending: true });

  if (!includeUnpublished) query = query.eq("is_published", true);
  if (kind === "archived") {
    query = query.lt("ends_at", new Date().toISOString());
  } else if (kind !== "all") {
    query = query.eq("kind", kind);
  }
  if (seasonId) query = query.eq("season_id", seasonId);
  if (category) {
    const categories = await getCategories();
    const match = categories.find((c) => c.slug === category);
    if (!match) return [];
    query = query.eq("category_id", match.id);
  }
  if (search) {
    const safe = search.replace(/[%,()]/g, " ").trim();
    if (safe) query = query.or(`title.ilike.%${safe}%,description.ilike.%${safe}%`);
  }
  if (limit) query = query.limit(limit);

  const { data, error } = await query;
  if (error) fail("Could not load challenges", error.message);
  return (data ?? []) as unknown as Challenge[];
});

export const getChallengeBySlug = cache(async (slug: string): Promise<Challenge | null> => {
  if (!isSupabaseConfigured) {
    return demoChallenges.find((c) => c.slug === slug) ?? null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("challenges")
    .select(`*, ${photoJoin}, ${seasonJoin}`)
    .eq("slug", slug)
    .maybeSingle();
  if (error) fail("Could not load that challenge", error.message);
  return (data as unknown as Challenge) ?? null;
});

export const getSeasonMissions = cache(async (seasonId: string): Promise<Challenge[]> => {
  if (!isSupabaseConfigured) {
    return demoChallenges
      .filter((c) => c.season_id === seasonId && c.kind === "weekly")
      .sort((a, b) => (a.week_number ?? 0) - (b.week_number ?? 0));
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("challenges")
    .select(`*, ${photoJoin}, ${seasonJoin}`)
    .eq("season_id", seasonId)
    .eq("kind", "weekly")
    .eq("is_published", true)
    .order("week_number", { ascending: true });
  if (error) fail("Could not load weekly missions", error.message);
  return (data ?? []) as unknown as Challenge[];
});

export type CurrentWeek = {
  challenge: Challenge | null;
  week: number;
  totalWeeks: number;
  daysRemaining: number;
  isOpen: boolean;
  missions: Challenge[];
};

export const getCurrentWeek = cache(async (seasonId?: string | null): Promise<CurrentWeek> => {
  const season = seasonId ? null : await getActiveSeason();
  const id = seasonId ?? season?.id;
  const missions = id ? await getSeasonMissions(id) : [];
  const today = new Date();

  let week = 1;
  let challenge: Challenge | null = null;
  for (const mission of missions) {
    const starts = new Date(mission.starts_at);
    const ends = mission.ends_at ? new Date(mission.ends_at) : null;
    if (today >= starts && (!ends || today <= ends)) {
      challenge = mission;
      week = mission.week_number ?? 1;
      break;
    }
  }
  if (!challenge) {
    const next = missions.find((m) => new Date(m.starts_at) > today);
    const previous = [...missions].reverse().find((m) => m.ends_at && new Date(m.ends_at) < today);
    challenge = next ?? previous ?? missions[0] ?? null;
    week = challenge?.week_number ?? 1;
  }

  const daysRemaining = challenge?.ends_at
    ? Math.max(0, daysBetween(today, new Date(challenge.ends_at)))
    : season
      ? Math.max(0, daysBetween(today, new Date(season.end_date)))
      : 0;

  return {
    challenge,
    week,
    totalWeeks: missions.length || 4,
    daysRemaining,
    isOpen: Boolean(
      challenge && new Date(challenge.starts_at) <= today && (!challenge.ends_at || new Date(challenge.ends_at) >= today)
    ),
    missions,
  };
});

export const getViewerParticipations = cache(async (): Promise<Participation[]> => {
  if (!isSupabaseConfigured) {
    return demoParticipationsForViewer;
  }
  const viewer = await getViewer();
  if (!viewer) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("participations")
    .select("*")
    .eq("user_id", viewer.id);
  if (error) fail("Could not load your progress", error.message);
  return (data ?? []) as Participation[];
});

export const getParticipationMap = cache(async (): Promise<Record<string, Participation["status"]>> => {
  const participations = await getViewerParticipations();
  return Object.fromEntries(participations.map((p) => [p.challenge_id, p.status]));
});

export const getCheckIns = cache(async (challengeId: string): Promise<CheckIn[]> => {
  if (!isSupabaseConfigured) {
    return demoCheckIns.filter((c) => c.challenge_id === challengeId);
  }
  const viewer = await getViewer();
  if (!viewer) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("check_ins")
    .select("*")
    .eq("user_id", viewer.id)
    .eq("challenge_id", challengeId)
    .order("day", { ascending: true });
  // Missing table (migration not applied yet) — show an empty calendar instead of crashing.
  if (error) {
    if (/check_ins|schema cache|does not exist/i.test(error.message)) return [];
    fail("Could not load check-ins", error.message);
  }
  return ((data ?? []) as CheckIn[]).map((row) => ({
    ...row,
    day: String(row.day).slice(0, 10),
  }));
});

export const getDailyCheckIns = cache(async (seasonId: string): Promise<DailyCheckIn[]> => {
  if (!isSupabaseConfigured) {
    return demoDailyCheckIns.filter((row) => row.season_id === seasonId);
  }
  const viewer = await getViewer();
  if (!viewer) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("daily_checkins")
    .select("*")
    .eq("user_id", viewer.id)
    .eq("season_id", seasonId)
    .order("day_number", { ascending: true });
  // Schema may not be applied yet — show an empty tracker instead of crashing.
  if (error) {
    if (/daily_checkins|schema cache|does not exist/i.test(error.message)) return [];
    fail("Could not load daily check-ins", error.message);
  }
  return (data ?? []) as DailyCheckIn[];
});

export const getTimeBlocks = cache(async (dateKey: string): Promise<TimeBlock[]> => {
  if (!isSupabaseConfigured) {
    return demoTimeBlocks
      .filter((block) => block.block_date === dateKey)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }
  const viewer = await getViewer();
  if (!viewer) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("daily_time_blocks")
    .select("*")
    .eq("user_id", viewer.id)
    .eq("block_date", dateKey)
    .order("start_time", { ascending: true });
  // Schema may not be applied yet — show an empty planner instead of crashing.
  if (error) {
    if (/daily_time_blocks|schema cache|does not exist/i.test(error.message)) return [];
    fail("Could not load time blocks", error.message);
  }
  return ((data ?? []) as TimeBlock[]).map((block) => ({
    ...block,
    start_time: String(block.start_time).slice(0, 5),
    end_time: String(block.end_time).slice(0, 5),
  }));
});

export const getGoalVault = cache(async (): Promise<GoalVault | null> => {
  if (!isSupabaseConfigured) return null;
  const viewer = await getViewer();
  if (!viewer) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goal_vaults")
    .select("*")
    .eq("user_id", viewer.id)
    .maybeSingle<GoalVault>();
  if (error) {
    if (/goal_vaults|schema cache|does not exist/i.test(error.message)) return null;
    fail("Could not load your private vault", error.message);
  }
  return data ?? null;
});

export const getPrivateGoals = cache(async (): Promise<PrivateGoalRow[]> => {
  if (!isSupabaseConfigured) return [];
  const viewer = await getViewer();
  if (!viewer) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("private_goals")
    .select("*")
    .eq("user_id", viewer.id);
  if (error) {
    if (/private_goals|schema cache|does not exist/i.test(error.message)) return [];
    fail("Could not load your private goals", error.message);
  }
  return (data ?? []) as PrivateGoalRow[];
});

export const getVisionPhotos = cache(async (): Promise<VisionPhotoRow[]> => {
  if (!isSupabaseConfigured) return [];
  const viewer = await getViewer();
  if (!viewer) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vision_photos")
    .select("*")
    .eq("user_id", viewer.id)
    .order("created_at", { ascending: true });
  if (error) {
    if (/vision_photos|schema cache|does not exist/i.test(error.message)) return [];
    fail("Could not load your vision board", error.message);
  }
  return (data ?? []) as VisionPhotoRow[];
});

export const getParticipation = cache(async (challengeId: string): Promise<Participation | null> => {
  if (!isSupabaseConfigured) {
    return demoParticipations.find((p) => p.challenge_id === challengeId) ?? null;
  }
  const viewer = await getViewer();
  if (!viewer) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("participations")
    .select("*")
    .eq("user_id", viewer.id)
    .eq("challenge_id", challengeId)
    .maybeSingle<Participation>();
  return data ?? null;
});

async function hydratePosts(posts: Post[]): Promise<Post[]> {
  if (!posts.length) return posts;
  const viewer = await getViewer();
  const supabase = await createClient();
  const ids = posts.map((p) => p.id);

  const [{ data: reactionRows }, { data: commentRows }] = await Promise.all([
    supabase.from("reactions").select("post_id, user_id, kind").in("post_id", ids),
    supabase.from("comments").select("post_id").in("post_id", ids).eq("is_hidden", false),
  ]);

  const reactions: Record<string, Record<ReactionKind, number>> = {};
  const mine: Record<string, ReactionKind[]> = {};
  for (const row of (reactionRows ?? []) as { post_id: string; user_id: string; kind: ReactionKind }[]) {
    reactions[row.post_id] ??= { support: 0, helpful: 0, inspired: 0 };
    reactions[row.post_id][row.kind] = (reactions[row.post_id][row.kind] ?? 0) + 1;
    if (viewer && row.user_id === viewer.id) {
      mine[row.post_id] ??= [];
      mine[row.post_id].push(row.kind);
    }
  }
  const counts: Record<string, number> = {};
  for (const row of (commentRows ?? []) as { post_id: string }[]) {
    counts[row.post_id] = (counts[row.post_id] ?? 0) + 1;
  }

  return posts.map((post) => ({
    ...post,
    reactions: reactions[post.id] ?? { support: 0, helpful: 0, inspired: 0 },
    viewer_reactions: mine[post.id] ?? [],
    comment_count: counts[post.id] ?? 0,
  }));
}

export const getFeed = cache(async (filters: FeedFilters = {}): Promise<Post[]> => {
  const limit = filters.limit ?? 20;
  if (!isSupabaseConfigured) {
    let posts = [...demoPosts];
    if (filters.challengeId) posts = posts.filter((p) => p.challenge_id === filters.challengeId);
    return posts.slice(0, limit);
  }
  const supabase = await createClient();
  let query = supabase
    .from("posts")
    .select(
      `*, author:profiles!posts_user_id_fkey(id, username, display_name, avatar_url, role), challenge:challenges(id, title, slug)`
    )
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (filters.challengeId) query = query.eq("challenge_id", filters.challengeId);
  if (filters.cursor) query = query.lt("created_at", filters.cursor);

  const { data, error } = await query;
  if (error) fail("Could not load the community feed", error.message);
  return hydratePosts((data ?? []) as unknown as Post[]);
});

export const getPost = cache(async (id: string): Promise<Post | null> => {
  if (!isSupabaseConfigured) return demoPosts.find((p) => p.id === id) ?? null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select(
      `*, author:profiles!posts_user_id_fkey(id, username, display_name, avatar_url, role), challenge:challenges(id, title, slug)`
    )
    .eq("id", id)
    .maybeSingle();
  if (error) fail("Could not load that post", error.message);
  if (!data) return null;
  const [post] = await hydratePosts([data as unknown as Post]);
  return post ?? null;
});

export const getComments = cache(async (postId: string): Promise<Comment[]> => {
  if (!isSupabaseConfigured) {
    return demoComments.filter((c) => c.post_id === postId);
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comments")
    .select(`*, author:profiles!comments_user_id_fkey(id, username, display_name, avatar_url, role)`)
    .eq("post_id", postId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) fail("Could not load comments", error.message);
  return (data ?? []) as unknown as Comment[];
});

export const getLeaderboard = cache(async (kind: LeaderboardKind, limit = 20): Promise<LeaderboardEntry[]> => {
  if (!isSupabaseConfigured) return demoLeaderboard(kind).slice(0, limit);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_leaderboard", { p_kind: kind, p_limit: limit });
  if (error) fail("Could not load the leaderboard", error.message);
  return (data ?? []) as LeaderboardEntry[];
});

export const getProfileByUsername = cache(async (username: string): Promise<Profile | null> => {
  if (!isSupabaseConfigured) return demoProfiles.find((p) => p.username === username) ?? null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle<Profile>();
  if (error) return null;
  return data ?? null;
});

export const getProfileBundle = cache(async (profile: Profile): Promise<ProfileBundle> => {
  const viewer = await getViewer();
  const isSelf = viewer?.id === profile.id;
  const isStaff = viewer?.profile.role === "admin" || viewer?.profile.role === "moderator";
  const canSeeActivity = isSelf || isStaff || (profile.is_public && profile.show_activity);
  const canSeeReflections = isSelf || isStaff || (profile.is_public && profile.show_reflections);

  if (!isSupabaseConfigured) {
    const participations =
      demoParticipations.filter((p) => p.user_id === profile.id).map((p) => {
        const challenge = demoChallenges.find((c) => c.id === p.challenge_id)!;
        return { ...p, challenge };
      });
    const completed = canSeeActivity
      ? participations.filter((p) => p.status === "completed" && p.challenge)
      : [];
    const inProgress = canSeeActivity
      ? participations.filter((p) => p.status !== "completed" && p.challenge)
      : [];
    const reflections = canSeeReflections
      ? demoReflections.filter(
          (r) => r.user_id === profile.id && (isSelf || isStaff || r.is_public)
        )
      : [];
    return {
      profile,
      achievements: demoUserAchievements.filter((a) => a.user_id === profile.id),
      completed,
      inProgress,
      reflections,
      stats: {
        completed: completed.length,
        inProgress: inProgress.length,
        weeksActive: new Set(completed.map((p) => new Date(p.completed_at ?? p.created_at).toISOString().slice(0, 10))).size,
        experiences: completed.filter((p) => p.challenge?.category?.slug === "new-experiences").length,
      },
    };
  }

  const supabase = await createClient();
  const [{ data: achievementRows }, { data: participationRows }, { data: reflectionRows }] =
    await Promise.all([
      supabase
        .from("user_achievements")
        .select("*, achievement:achievements(*)")
        .eq("user_id", profile.id)
        .order("earned_at", { ascending: false }),
      supabase
        .from("participations")
        .select(`*, challenge:challenges(*, ${photoJoin}, ${seasonJoin})`)
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false }),
      canSeeReflections
        ? supabase
            .from("reflections")
            .select(`*, challenge:challenges(id, title, slug)`)
            .eq("user_id", profile.id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
    ]);

  const participations = ((participationRows ?? []) as unknown as (Participation & { challenge: Challenge })[]).filter(
    (p) => p.challenge
  );
  const completed = canSeeActivity ? participations.filter((p) => p.status === "completed") : [];
  const inProgress = canSeeActivity ? participations.filter((p) => p.status !== "completed") : [];
  const reflections = ((reflectionRows ?? []) as unknown as Reflection[]).filter(
    (r) => isSelf || isStaff || r.is_public
  );

  return {
    profile,
    achievements: (achievementRows ?? []) as unknown as UserAchievement[],
    completed,
    inProgress,
    reflections,
    stats: {
      completed: completed.length,
      inProgress: inProgress.length,
      weeksActive: new Set(
        completed.map((p) => new Date(p.completed_at ?? p.created_at).toISOString().slice(0, 10))
      ).size,
      experiences: completed.filter((p) => p.challenge?.category?.slug === "new-experiences").length,
    },
  };
});

export const getSavedChallenges = cache(async (): Promise<SavedChallenge[]> => {
  const viewer = await getViewer();
  if (!viewer) return [];
  if (!isSupabaseConfigured) {
    return demoChallenges
      .filter((c) => ["ch-extra-02", "ch-extra-04", "ch-daily-08"].includes(c.id))
      .map((challenge) => ({ challenge_id: challenge.id, created_at: new Date().toISOString(), challenge }));
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_challenges")
    .select(`challenge_id, created_at, challenge:challenges(*, ${photoJoin}, ${seasonJoin})`)
    .eq("user_id", viewer.id)
    .order("created_at", { ascending: false });
  if (error) fail("Could not load saved challenges", error.message);
  return (data ?? []) as unknown as SavedChallenge[];
});

export const getSavedIds = cache(async (): Promise<string[]> => {
  const saved = await getSavedChallenges();
  return saved.map((s) => s.challenge_id);
});

export const getAchievements = cache(async (): Promise<Achievement[]> => {
  if (!isSupabaseConfigured) return demoAchievements;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("achievements")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) fail("Could not load achievements", error.message);
  return (data ?? []) as Achievement[];
});

export const getViewerAchievements = cache(async (): Promise<UserAchievement[]> => {
  const viewer = await getViewer();
  if (!viewer) return [];
  if (!isSupabaseConfigured) {
    return demoUserAchievements.filter((a) => a.user_id === viewer.id);
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_achievements")
    .select("*, achievement:achievements(*)")
    .eq("user_id", viewer.id)
    .order("earned_at", { ascending: false });
  return (data ?? []) as unknown as UserAchievement[];
});

export const getReflections = cache(async (): Promise<Reflection[]> => {
  const viewer = await getViewer();
  if (!viewer) return [];
  if (!isSupabaseConfigured) {
    return demoReflections.filter((r) => r.user_id === viewer.id);
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("reflections")
    .select(`*, challenge:challenges(id, title, slug)`)
    .eq("user_id", viewer.id)
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as Reflection[];
});

/** Public reflections, optionally scoped to a challenge or season. */
export const getPublicReflections = cache(
  async (filters: { challengeId?: string; seasonId?: string; limit?: number } = {}): Promise<Reflection[]> => {
    if (!isSupabaseConfigured) {
      let results = demoReflections.filter((r) => r.is_public);
      if (filters.challengeId) results = results.filter((r) => r.challenge_id === filters.challengeId);
      if (filters.seasonId) results = results.filter((r) => r.season_id === filters.seasonId);
      return results.slice(0, filters.limit ?? 20);
    }
    const supabase = await createClient();
    let query = supabase
      .from("reflections")
      .select(`*, author:profiles!reflections_user_id_fkey(id, username, display_name, avatar_url), challenge:challenges(id, title, slug)`)
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .limit(filters.limit ?? 20);
    if (filters.challengeId) query = query.eq("challenge_id", filters.challengeId);
    if (filters.seasonId) query = query.eq("season_id", filters.seasonId);
    const { data } = await query;
    return (data ?? []) as unknown as Reflection[];
  }
);

export const getThemeProposals = cache(async (): Promise<ThemeProposal[]> => {
  if (!isSupabaseConfigured) return demoThemeProposals;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_theme_proposals");
  if (error) fail("Could not load theme proposals", error.message);

  return ((data ?? []) as {
    id: string;
    title: string;
    description: string;
    created_by: string | null;
    status: ThemeProposal["status"];
    created_at: string;
    vote_count: number;
    has_voted: boolean;
    proposer_username: string | null;
    proposer_display_name: string | null;
  }[]).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    created_by: row.created_by,
    status: row.status,
    created_at: row.created_at,
    vote_count: Number(row.vote_count ?? 0),
    has_voted: Boolean(row.has_voted),
    proposer: row.proposer_username
      ? { username: row.proposer_username, display_name: row.proposer_display_name ?? row.proposer_username }
      : null,
  }));
});

export const getNotifications = cache(async (): Promise<AppNotification[]> => {
  const viewer = await getViewer();
  if (!viewer) return [];
  if (!isSupabaseConfigured) return demoNotifications;
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", viewer.id)
    .order("created_at", { ascending: false })
    .limit(60);
  return (data ?? []) as AppNotification[];
});

export const getUnreadNotificationCount = cache(async (): Promise<number> => {
  const viewer = await getViewer();
  if (!viewer) return 0;
  if (!isSupabaseConfigured) return demoNotifications.filter((n) => !n.read_at).length;
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", viewer.id)
    .is("read_at", null);
  return count ?? 0;
});

export const getAnnouncements = cache(async (includeDrafts = false): Promise<Announcement[]> => {
  if (!isSupabaseConfigured) return demoAnnouncements.filter((a) => includeDrafts || a.is_published);
  const supabase = await createClient();
  let query = supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(20);
  if (!includeDrafts) query = query.eq("is_published", true);
  const { data } = await query;
  return (data ?? []) as Announcement[];
});

export const getDuoInvitations = cache(async (): Promise<DuoInvitation[]> => {
  const viewer = await getViewer();
  if (!viewer) return [];
  if (!isSupabaseConfigured) return demoDuoInvitations;
  const supabase = await createClient();
  const { data } = await supabase
    .from("duo_invitations")
    .select(
      `*, sender:profiles!duo_invitations_sender_id_fkey(username, display_name, avatar_url), challenge:challenges(id, title, slug)`
    )
    .or(`sender_id.eq.${viewer.id},recipient_id.eq.${viewer.id}`)
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as DuoInvitation[];
});

export const getReports = cache(async (): Promise<Report[]> => {
  if (!isSupabaseConfigured) return demoReports;
  const supabase = await createClient();
  const { data } = await supabase
    .from("reports")
    .select(`*, reporter:profiles!reports_reporter_id_fkey(username, display_name)`)
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []) as unknown as Report[];
});

export const getAllProfiles = cache(async (): Promise<Profile[]> => {
  if (!isSupabaseConfigured) return demoProfiles;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(250);
  return (data ?? []) as Profile[];
});

export const getSuggestions = cache(async (): Promise<ChallengeSuggestion[]> => {
  if (!isSupabaseConfigured) return demoSuggestions;
  const supabase = await createClient();
  const { data } = await supabase
    .from("challenge_suggestions")
    .select(`*, author:profiles!challenge_suggestions_user_id_fkey(username, display_name)`)
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []) as unknown as ChallengeSuggestion[];
});

export const getAdminStats = cache(async (): Promise<AdminStats> => {
  if (!isSupabaseConfigured) return demoAdminStats();
  const supabase = await createClient();
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const eightWeeksAgo = new Date(Date.now() - 56 * 24 * 60 * 60 * 1000).toISOString();

  const [members, activeSeasons, publishedChallenges, completions, openReports, posts7d, recentCompletions] =
    await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("seasons").select("id", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("challenges").select("id", { count: "exact", head: true }).eq("is_published", true),
      supabase.from("participations").select("id", { count: "exact", head: true }).eq("status", "completed"),
      supabase.from("reports").select("id", { count: "exact", head: true }).in("status", ["open", "reviewing"]),
      supabase.from("posts").select("id", { count: "exact", head: true }).gte("created_at", weekAgo),
      supabase.from("participations").select("completed_at").eq("status", "completed").gte("completed_at", eightWeeksAgo),
    ]);

  const buckets = Array.from({ length: 8 }, (_, index) => {
    const end = new Date(Date.now() - (7 - index - 1) * 7 * 24 * 60 * 60 * 1000);
    const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { start, end, label: `W${index + 1}`, value: 0 };
  });
  for (const row of (recentCompletions.data ?? []) as { completed_at: string | null }[]) {
    if (!row.completed_at) continue;
    const date = new Date(row.completed_at);
    const bucket = buckets.find((b) => date >= b.start && date <= b.end);
    if (bucket) bucket.value += 1;
  }

  return {
    members: members.count ?? 0,
    activeSeasons: activeSeasons.count ?? 0,
    publishedChallenges: publishedChallenges.count ?? 0,
    completions: completions.count ?? 0,
    openReports: openReports.count ?? 0,
    postsLast7Days: posts7d.count ?? 0,
    activity: buckets.map(({ label, value }) => ({ label, value })),
  };
});

export const getSeasonWeek = cache(async (seasonId: string): Promise<number> => {
  if (!isSupabaseConfigured) return currentDemoWeek();
  const current = await getCurrentWeek(seasonId);
  return current.week;
});

export const getDemoWeekChallenge = cache(async (): Promise<Challenge | null> => {
  return demoWeekChallenge();
});

export type PublicPulse = { members: number; completions: number; reflections: number };

export const getPublicPulse = cache(async (): Promise<PublicPulse> => {
  if (!isSupabaseConfigured) {
    return {
      members: demoProfiles.length,
      completions: demoParticipations.filter((p) => p.status === "completed").length,
      reflections: demoReflections.filter((r) => r.is_public).length,
    };
  }
  const supabase = await createClient();
  const [members, completions, reflections] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("is_public", true),
    supabase.from("participations").select("id", { count: "exact", head: true }).eq("status", "completed"),
    supabase.from("reflections").select("id", { count: "exact", head: true }).eq("is_public", true),
  ]);
  return {
    members: members.count ?? 0,
    completions: completions.count ?? 0,
    reflections: reflections.count ?? 0,
  };
});

export const isUsingDemoData = !isSupabaseConfigured;
