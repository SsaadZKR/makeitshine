import { z } from "zod";

export const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters.")
  .max(24, "Username must be 24 characters or fewer.")
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Use lowercase letters, numbers, hyphens or underscores.");

export const signUpSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters.").max(72),
  username: usernameSchema,
  displayName: z.string().min(2, "Tell us what to call you.").max(60),
});

export const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const profileSchema = z.object({
  display_name: z.string().min(2, "Display name is too short.").max(60),
  username: usernameSchema,
  bio: z.string().max(280, "Keep your bio under 280 characters.").optional().or(z.literal("")),
  is_public: z.boolean(),
  show_activity: z.boolean(),
  show_reflections: z.boolean(),
});

export const postSchema = z.object({
  body: z.string().min(3, "Write a little more.").max(4000, "Posts are limited to 4,000 characters."),
  challenge_id: z.string().uuid().nullable().optional(),
});

export const commentSchema = z.object({
  body: z.string().min(1, "Write a comment first.").max(1000, "Comments are limited to 1,000 characters."),
  post_id: z.string().uuid(),
});

export const reflectionSchema = z.object({
  challenge_id: z.string().uuid().nullable().optional(),
  season_id: z.string().uuid().nullable().optional(),
  week_number: z.coerce.number().min(1).max(5).nullable().optional(),
  experience: z.string().min(3, "Say what happened.").max(3000),
  difficulty: z.string().min(1, "Name the hard part.").max(2000),
  learned: z.string().min(1, "What did you learn?").max(2000),
  would_repeat: z.boolean(),
  is_public: z.boolean(),
});

export const reportSchema = z.object({
  target_type: z.enum(["post", "comment", "user"]),
  target_id: z.string().uuid(),
  reason: z.string().min(3, "Choose a reason.").max(120),
  details: z.string().max(1000).optional().or(z.literal("")),
});

export const seasonSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(3, "Give the season a name.").max(80),
  description: z.string().min(10, "Add a short description.").max(1200),
  objective: z.string().min(5, "Add a main objective.").max(400),
  start_date: z.string().min(1, "Choose a start date."),
  end_date: z.string().min(1, "Choose an end date."),
  status: z.enum(["upcoming", "active", "completed"]),
});

export const challengeSchema = z.object({
  id: z.string().uuid().optional(),
  season_id: z.string().uuid().nullable().optional(),
  category_id: z.string().min(1, "Choose a category."),
  title: z.string().min(3, "Give the challenge a title.").max(120),
  description: z.string().min(10, "Add a short description.").max(1200),
  instructions: z.string().min(10, "Add instructions.").max(8000),
  kind: z.enum(["monthly", "weekly", "daily", "standalone"]),
  difficulty: z.enum(["gentle", "balanced", "stretch"]),
  duration_minutes: z.coerce.number().min(1).max(10080),
  week_number: z.coerce.number().min(1).max(5).nullable().optional(),
  starts_at: z.string().min(1),
  ends_at: z.string().nullable().optional(),
  is_published: z.boolean(),
});

export const announcementSchema = z.object({
  title: z.string().min(3, "Add a title.").max(120),
  body: z.string().min(3, "Add a message.").max(2000),
  kind: z.enum(["update", "event", "note"]),
  is_published: z.boolean(),
});

export const themeProposalSchema = z.object({
  title: z.string().min(3, "Give the theme a name.").max(80),
  description: z.string().min(10, "Describe the theme.").max(1200),
});

export const suggestionSchema = z.object({
  title: z.string().min(3, "Give your idea a title.").max(120),
  description: z.string().min(10, "Describe the challenge.").max(1200),
  category_id: z.string().min(1, "Pick a category."),
});

export const duoInviteSchema = z.object({
  username: z.string().min(1, "Enter a username."),
  challenge_id: z.string().uuid(),
  message: z.string().max(300).optional().or(z.literal("")),
});

export const categorySchema = z.object({
  name: z.string().min(2, "Name the category.").max(50),
  description: z.string().max(200).optional().or(z.literal("")),
});

const timeKey = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a 24-hour time like 09:30.");

export const timeBlockSchema = z
  .object({
    id: z.string().uuid().optional(),
    block_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date."),
    start_time: timeKey,
    end_time: timeKey,
    title: z.string().min(2, "Name the block.").max(120),
    note: z.string().max(280, "Keep the note under 280 characters.").optional().or(z.literal("")),
  })
  .refine((data) => data.end_time > data.start_time, {
    message: "The end time must be after the start time.",
    path: ["end_time"],
  });

export function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Please check the form and try again.";
}
