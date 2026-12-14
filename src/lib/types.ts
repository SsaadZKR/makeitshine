export type Role = "user" | "moderator" | "admin";
export type SeasonStatus = "upcoming" | "active" | "completed";
export type ChallengeKind = "monthly" | "weekly" | "daily" | "standalone";
export type Difficulty = "gentle" | "balanced" | "stretch";
export type ParticipationStatus = "not_started" | "in_progress" | "completed";
export type ReactionKind = "support" | "helpful" | "inspired";
export type ReportTarget = "post" | "comment" | "user";
export type ReportStatus = "open" | "reviewing" | "resolved" | "dismissed";
export type DuoStatus = "pending" | "accepted" | "declined";
export type NotificationType =
  | "mission"
  | "comment"
  | "reaction"
  | "announcement"
  | "duo"
  | "achievement"
  | "system";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  role: Role;
  is_public: boolean;
  show_activity: boolean;
  show_reflections: boolean;
  created_at: string;
}

export interface Viewer {
  id: string;
  email: string | null;
  profile: Profile;
  isDemo: boolean;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface Season {
  id: string;
  name: string;
  slug: string;
  description: string;
  objective: string;
  start_date: string;
  end_date: string;
  status: SeasonStatus;
  created_at: string;
}

export interface Challenge {
  id: string;
  season_id: string | null;
  category_id: string;
  title: string;
  slug: string;
  description: string;
  instructions: string;
  kind: ChallengeKind;
  difficulty: Difficulty;
  duration_minutes: number;
  week_number: number | null;
  starts_at: string;
  ends_at: string | null;
  is_published: boolean;
  created_at: string;
  category: Category | null;
  season: Pick<Season, "id" | "name" | "slug" | "status"> | null;
}

export interface Participation {
  id: string;
  user_id: string;
  challenge_id: string;
  status: ParticipationStatus;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface CheckIn {
  id: string;
  user_id: string;
  challenge_id: string;
  /** Local calendar day as YYYY-MM-DD */
  day: string;
  note: string | null;
  created_at: string;
}

/** A day marked in the active season's daily check-in tracker. */
export interface DailyCheckIn {
  id: string;
  user_id: string;
  season_id: string;
  day_number: number;
  check_date: string;
  completed: boolean;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface TimeBlock {
  id: string;
  user_id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  title: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface GoalVault {
  user_id: string;
  salt: string;
  verifier: string;
  iv: string;
  created_at: string;
}

export interface PrivateGoalRow {
  id: string;
  user_id: string;
  scope: "month" | "year";
  period: string;
  iv: string;
  ciphertext: string;
  created_at: string;
  updated_at: string;
}

export interface VisionPhotoRow {
  id: string;
  user_id: string;
  month_key: string;
  iv: string;
  ciphertext: string;
  created_at: string;
}

export interface Reflection {
  id: string;
  user_id: string;
  challenge_id: string | null;
  season_id: string | null;
  week_number: number | null;
  experience: string;
  difficulty: string;
  learned: string;
  would_repeat: boolean;
  is_public: boolean;
  created_at: string;
  author?: Pick<Profile, "id" | "username" | "display_name" | "avatar_url"> | null;
  challenge?: Pick<Challenge, "id" | "title" | "slug"> | null;
}

export interface Post {
  id: string;
  user_id: string;
  challenge_id: string | null;
  body: string;
  image_url: string | null;
  is_hidden: boolean;
  created_at: string;
  updated_at: string;
  author: Pick<Profile, "id" | "username" | "display_name" | "avatar_url" | "role">;
  challenge: Pick<Challenge, "id" | "title" | "slug"> | null;
  comment_count: number;
  reactions: Record<ReactionKind, number>;
  viewer_reactions: ReactionKind[];
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  body: string;
  is_hidden: boolean;
  created_at: string;
  author: Pick<Profile, "id" | "username" | "display_name" | "avatar_url" | "role">;
}

export interface Achievement {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  earned_at: string;
  achievement: Achievement;
}

export interface SavedChallenge {
  challenge_id: string;
  created_at: string;
  challenge: Challenge;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  kind: "update" | "event" | "note";
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface ThemeProposal {
  id: string;
  title: string;
  description: string;
  created_by: string | null;
  status: "open" | "shortlisted" | "selected" | "archived";
  created_at: string;
  vote_count: number;
  has_voted: boolean;
  proposer?: Pick<Profile, "username" | "display_name"> | null;
}

export interface ChallengeSuggestion {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category_id: string | null;
  status: "new" | "reviewing" | "accepted" | "declined";
  created_at: string;
  author?: Pick<Profile, "username" | "display_name"> | null;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_type: ReportTarget;
  target_id: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  created_at: string;
  resolved_at: string | null;
  reporter?: Pick<Profile, "username" | "display_name"> | null;
  target_preview?: string | null;
}

export interface DuoInvitation {
  id: string;
  sender_id: string;
  recipient_id: string;
  challenge_id: string | null;
  message: string | null;
  status: DuoStatus;
  created_at: string;
  sender?: Pick<Profile, "username" | "display_name" | "avatar_url"> | null;
  challenge?: Pick<Challenge, "id" | "title" | "slug"> | null;
}

export type LeaderboardKind = "consistent" | "completed" | "helpful" | "creative";

export interface LeaderboardEntry {
  user_id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  value: number;
  unit: string;
}

export interface AdminStats {
  members: number;
  activeSeasons: number;
  publishedChallenges: number;
  completions: number;
  openReports: number;
  postsLast7Days: number;
  activity: { label: string; value: number }[];
}

export interface ProfileBundle {
  profile: Profile;
  achievements: UserAchievement[];
  completed: (Participation & { challenge: Challenge })[];
  inProgress: (Participation & { challenge: Challenge })[];
  reflections: Reflection[];
  stats: {
    completed: number;
    inProgress: number;
    weeksActive: number;
    experiences: number;
  };
}

export interface ChallengeFilters {
  kind?: ChallengeKind | "archived" | "all";
  category?: string;
  search?: string;
  seasonId?: string;
  limit?: number;
  includeUnpublished?: boolean;
}

export interface FeedFilters {
  challengeId?: string;
  limit?: number;
  cursor?: string;
}
