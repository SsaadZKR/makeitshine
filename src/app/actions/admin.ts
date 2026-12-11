"use server";

import { revalidatePath } from "next/cache";

import { fail, ok, errorMessage, type ActionResult } from "@/lib/action-result";
import { uuidGuard } from "@/lib/action-guards";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DEMO_WRITE_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { slugify } from "@/lib/utils";
import {
  announcementSchema,
  categorySchema,
  challengeSchema,
  firstError,
  seasonSchema,
} from "@/lib/validation";

export type AdminFormState = { error?: string; message?: string } | null;

function revalidateAdmin() {
  revalidatePath("/admin");
  revalidatePath("/challenges");
  revalidatePath("/explore");
  revalidatePath("/dashboard");
  revalidatePath("/");
}

export async function saveSeasonAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const id = String(formData.get("id") ?? "") || undefined;
  const invalid = uuidGuard(id);
  if (invalid) return { error: invalid.error };

  const parsed = seasonSchema.safeParse({
    id,
    name: formData.get("name"),
    description: formData.get("description"),
    objective: formData.get("objective"),
    start_date: formData.get("start_date"),
    end_date: formData.get("end_date"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const { id: _id, ...values } = parsed.data;
  void _id;

  try {
    const viewer = await requireAdmin();
    const supabase = await createClient();
    const payload = {
      ...values,
      name: values.name.toUpperCase(),
      slug: slugify(values.name),
      start_date: new Date(values.start_date).toISOString(),
      end_date: new Date(values.end_date).toISOString(),
      created_by: viewer.id,
    };

    if (new Date(payload.end_date) <= new Date(payload.start_date)) {
      return { error: "The end date must be after the start date." };
    }

    const { error } = id
      ? await supabase.from("seasons").update(payload).eq("id", id)
      : await supabase.from("seasons").insert(payload);
    if (error) return { error: error.message };

    revalidateAdmin();
    return { message: id ? "Season updated." : "Season created." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function deleteSeasonAction(id: string): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(id);
  if (invalid) return invalid;

  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("seasons").delete().eq("id", id);
    if (error) return fail(error.message);
    revalidateAdmin();
    return ok("Season deleted.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function saveChallengeAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const id = String(formData.get("id") ?? "") || undefined;
  const seasonId = String(formData.get("season_id") ?? "") || null;
  const invalid = uuidGuard(id, seasonId);
  if (invalid) return { error: invalid.error };

  const parsed = challengeSchema.safeParse({
    id,
    season_id: seasonId,
    category_id: formData.get("category_id"),
    title: formData.get("title"),
    description: formData.get("description"),
    instructions: formData.get("instructions"),
    kind: formData.get("kind"),
    difficulty: formData.get("difficulty"),
    duration_minutes: formData.get("duration_minutes"),
    week_number: formData.get("week_number") ? Number(formData.get("week_number")) : null,
    starts_at: formData.get("starts_at"),
    ends_at: String(formData.get("ends_at") ?? "") || null,
    is_published: formData.get("is_published") === "on",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const categoryInvalid = uuidGuard(parsed.data.category_id);
  if (categoryInvalid) return { error: categoryInvalid.error };

  const { id: _id, ...values } = parsed.data;
  void _id;

  try {
    const viewer = await requireStaff();
    const supabase = await createClient();
    const payload = {
      ...values,
      season_id: values.season_id ?? null,
      ends_at: values.ends_at ? new Date(values.ends_at).toISOString() : null,
      starts_at: new Date(values.starts_at).toISOString(),
      slug: slugify(values.title),
      created_by: viewer.id,
    };

    if (payload.ends_at && new Date(payload.ends_at) <= new Date(payload.starts_at)) {
      return { error: "The end time must be after the start time." };
    }

    const { error } = id
      ? await supabase.from("challenges").update(payload).eq("id", id)
      : await supabase.from("challenges").insert(payload);
    if (error) {
      if (error.code === "23505") return { error: "Another challenge already uses that title. Adjust it slightly." };
      return { error: error.message };
    }

    revalidateAdmin();
    return { message: id ? "Challenge updated." : "Challenge created." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function setChallengePublishedAction(id: string, published: boolean): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(id);
  if (invalid) return invalid;

  try {
    await requireStaff();
    const supabase = await createClient();
    const { error } = await supabase.from("challenges").update({ is_published: published }).eq("id", id);
    if (error) return fail(error.message);
    revalidateAdmin();
    return ok(published ? "Challenge published." : "Challenge moved to drafts.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function deleteChallengeAction(id: string): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(id);
  if (invalid) return invalid;

  try {
    await requireStaff();
    const supabase = await createClient();
    const { error } = await supabase.from("challenges").delete().eq("id", id);
    if (error) return fail(error.message);
    revalidateAdmin();
    return ok("Challenge deleted.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function saveCategoryAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("categories").insert({
      name: parsed.data.name,
      slug: slugify(parsed.data.name),
      description: parsed.data.description || null,
      sort_order: 99,
    });
    if (error) return { error: error.message.includes("duplicate") ? "That category already exists." : error.message };
    revalidateAdmin();
    return { message: "Category added." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function saveAnnouncementAction(
  _prev: AdminFormState,
  formData: FormData
): Promise<AdminFormState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const id = String(formData.get("id") ?? "") || undefined;
  const invalid = uuidGuard(id);
  if (invalid) return { error: invalid.error };

  const parsed = announcementSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    kind: formData.get("kind"),
    is_published: formData.get("is_published") === "on",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const viewer = await requireAdmin();
    const supabase = await createClient();
    const payload = {
      ...parsed.data,
      published_at: parsed.data.is_published ? new Date().toISOString() : null,
      created_by: viewer.id,
    };
    const { error } = id
      ? await supabase.from("announcements").update(payload).eq("id", id)
      : await supabase.from("announcements").insert(payload);
    if (error) return { error: error.message };
    revalidateAdmin();
    revalidatePath("/notifications");
    return { message: id ? "Announcement updated." : "Announcement created." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function deleteAnnouncementAction(id: string): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(id);
  if (invalid) return invalid;

  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) return fail(error.message);
    revalidateAdmin();
    return ok("Announcement deleted.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function updateMemberRoleAction(userId: string, role: "user" | "moderator" | "admin"): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(userId);
  if (invalid) return invalid;
  if (!["user", "moderator", "admin"].includes(role)) return fail("Unknown role.");

  try {
    const viewer = await requireAdmin();
    if (viewer.id === userId) return fail("You cannot change your own role. Ask another administrator.");
    const supabase = await createClient();
    const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
    if (error) return fail(error.message);
    revalidatePath("/admin");
    revalidatePath("/leaderboard");
    return ok(`Member role set to ${role}.`);
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function updateReportStatusAction(
  reportId: string,
  status: "open" | "reviewing" | "resolved" | "dismissed"
): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(reportId);
  if (invalid) return invalid;

  try {
    await requireStaff();
    const supabase = await createClient();
    const { error } = await supabase.from("reports").update({ status }).eq("id", reportId);
    if (error) return fail(error.message);
    revalidatePath("/admin");
    return ok(`Report marked ${status}.`);
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function setContentHiddenAction(
  target: "post" | "comment",
  id: string,
  hidden: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(id);
  if (invalid) return invalid;

  try {
    await requireStaff();
    const supabase = await createClient();
    const { error } = await supabase
      .from(target === "post" ? "posts" : "comments")
      .update({ is_hidden: hidden })
      .eq("id", id);
    if (error) return fail(error.message);
    revalidateAdmin();
    revalidatePath("/community");
    return ok(hidden ? "Hidden from the community." : "Visible again.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function updateThemeStatusAction(
  id: string,
  status: "open" | "shortlisted" | "selected" | "archived"
): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(id);
  if (invalid) return invalid;

  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("theme_proposals").update({ status }).eq("id", id);
    if (error) return fail(error.message);
    revalidatePath("/admin");
    revalidatePath("/explore");
    return ok(`Theme marked ${status}.`);
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function updateSuggestionStatusAction(
  id: string,
  status: "new" | "reviewing" | "accepted" | "declined"
): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(id);
  if (invalid) return invalid;

  try {
    await requireStaff();
    const supabase = await createClient();
    const { error } = await supabase.from("challenge_suggestions").update({ status }).eq("id", id);
    if (error) return fail(error.message);
    revalidatePath("/admin");
    return ok(`Idea marked ${status}.`);
  } catch (error) {
    return fail(errorMessage(error));
  }
}
