"use server";

import { revalidatePath } from "next/cache";

import { fail, ok, errorMessage, type ActionResult } from "@/lib/action-result";
import { uuidGuard } from "@/lib/action-guards";
import { requireViewer } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { firstError, reflectionSchema, duoInviteSchema } from "@/lib/validation";
import { DEMO_WRITE_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { isDateKey, toDateKey, todayKey } from "@/lib/utils";

function revalidateChallenge(slug?: string | null) {
  revalidatePath("/dashboard");
  revalidatePath("/challenges");
  revalidatePath("/explore");
  if (slug) revalidatePath(`/challenges/${slug}`);
}

export async function toggleCheckInAction(
  challengeId: string,
  day: string,
  slug?: string | null
): Promise<ActionResult<{ checked: boolean; day: string }>> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(challengeId);
  if (invalid) return invalid;
  if (!isDateKey(day)) return fail("That day looks wrong.");

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "check-in", 40, 60_000);
    if (!limited.ok) return fail(limited.error);

    const supabase = await createClient();
    const { data: challenge, error: challengeError } = await supabase
      .from("challenges")
      .select("id, starts_at, ends_at, is_published")
      .eq("id", challengeId)
      .maybeSingle<{
        id: string;
        starts_at: string;
        ends_at: string | null;
        is_published: boolean;
      }>();

    if (challengeError) return fail(challengeError.message);
    if (!challenge?.is_published) return fail("This challenge is not open yet.");

    const startDay = toDateKey(challenge.starts_at);
    const endDay = challenge.ends_at ? toDateKey(challenge.ends_at) : null;
    const today = todayKey();

    if (day < startDay || (endDay && day > endDay)) {
      return fail("That day is outside this challenge.");
    }
    if (day > today) return fail("You can only check days that have already happened.");

    const { data: existing } = await supabase
      .from("check_ins")
      .select("id")
      .eq("user_id", viewer.id)
      .eq("challenge_id", challengeId)
      .eq("day", day)
      .maybeSingle<{ id: string }>();

    if (existing) {
      const { error } = await supabase.from("check_ins").delete().eq("id", existing.id);
      if (error) return fail(error.message);
      revalidateChallenge(slug);
      return ok("Unchecked.", { checked: false, day });
    }

    const { error } = await supabase.from("check_ins").insert({
      user_id: viewer.id,
      challenge_id: challengeId,
      day,
    });
    if (error) {
      return fail(
        error.message.includes("row-level security")
          ? "You can't mark that day on this challenge."
          : error.message
      );
    }

    // Soft-join the challenge if they haven't started it yet.
    await supabase.from("participations").upsert(
      {
        user_id: viewer.id,
        challenge_id: challengeId,
        status: "in_progress",
        started_at: new Date().toISOString(),
      },
      { onConflict: "user_id,challenge_id", ignoreDuplicates: true }
    );

    revalidateChallenge(slug);
    return ok("Checked in.", { checked: true, day });
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function setChallengeStatusAction(
  challengeId: string,
  status: "in_progress" | "completed" | "not_started",
  slug?: string | null
): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(challengeId);
  if (invalid) return invalid;

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "participation", 20, 60_000);
    if (!limited.ok) return fail(limited.error);

    const supabase = await createClient();

    if (status === "not_started") {
      const { error } = await supabase
        .from("participations")
        .delete()
        .eq("user_id", viewer.id)
        .eq("challenge_id", challengeId);
      if (error) return fail(error.message);
      revalidateChallenge(slug);
      return ok("Removed from your activity.");
    }

    const { error } = await supabase.from("participations").upsert(
      {
        user_id: viewer.id,
        challenge_id: challengeId,
        status,
        ...(status === "completed" ? { completed_at: new Date().toISOString() } : {}),
      },
      { onConflict: "user_id,challenge_id" }
    );

    if (error) {
      return fail(
        error.message.includes("row-level security")
          ? "This challenge is not open yet. You can join when it starts."
          : error.message
      );
    }

    revalidateChallenge(slug);
    return ok(
      status === "completed"
        ? "Marked complete. That counts."
        : "Added to your current missions."
    );
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function toggleSavedChallengeAction(
  challengeId: string,
  save: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(challengeId);
  if (invalid) return invalid;

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();

    if (save) {
      const { error } = await supabase
        .from("saved_challenges")
        .upsert(
          { user_id: viewer.id, challenge_id: challengeId },
          { onConflict: "user_id,challenge_id", ignoreDuplicates: true }
        );
      if (error) return fail(error.message);
    } else {
      const { error } = await supabase
        .from("saved_challenges")
        .delete()
        .eq("user_id", viewer.id)
        .eq("challenge_id", challengeId);
      if (error) return fail(error.message);
    }

    revalidatePath("/explore");
    revalidatePath("/challenges");
    return ok(save ? "Saved for later." : "Removed from saved.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function saveReflectionAction(
  _prev: { error?: string; message?: string } | null,
  formData: FormData
): Promise<{ error?: string; message?: string } | null> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const challengeId = String(formData.get("challenge_id") ?? "") || null;
  const seasonId = String(formData.get("season_id") ?? "") || null;
  const weekValue = String(formData.get("week_number") ?? "");
  const invalid = uuidGuard(challengeId, seasonId);
  if (invalid) return { error: invalid.error };

  const parsed = reflectionSchema.safeParse({
    challenge_id: challengeId,
    season_id: seasonId,
    week_number: weekValue ? Number(weekValue) : null,
    experience: formData.get("experience"),
    difficulty: formData.get("difficulty"),
    learned: formData.get("learned"),
    would_repeat: formData.get("would_repeat") === "on",
    is_public: formData.get("is_public") === "on",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "reflection", 8, 60_000);
    if (!limited.ok) return { error: limited.error };

    const supabase = await createClient();
    const { error } = await supabase.from("reflections").insert({
      user_id: viewer.id,
      ...parsed.data,
      challenge_id: parsed.data.challenge_id ?? null,
      season_id: parsed.data.season_id ?? null,
      week_number: parsed.data.week_number ?? null,
    });
    if (error) return { error: error.message };

    revalidatePath("/dashboard");
    revalidatePath("/notifications");
    if (challengeId) revalidatePath("/challenges");
    return {
      message: parsed.data.is_public
        ? "Reflection saved and shared with the community."
        : "Reflection saved privately.",
    };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function deleteReflectionAction(reflectionId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(reflectionId);
  if (invalid) return invalid;

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();
    const { error } = await supabase
      .from("reflections")
      .delete()
      .eq("id", reflectionId)
      .eq("user_id", viewer.id);
    if (error) return fail(error.message);
    revalidatePath("/dashboard");
    revalidatePath("/notifications");
    return ok("Reflection deleted.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function inviteDuoAction(
  _prev: { error?: string; message?: string } | null,
  formData: FormData
): Promise<{ error?: string; message?: string } | null> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const parsed = duoInviteSchema.safeParse({
    username: String(formData.get("username") ?? "").trim().toLowerCase().replace(/^@/, ""),
    challenge_id: formData.get("challenge_id"),
    message: formData.get("message"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const invalid = uuidGuard(parsed.data.challenge_id);
  if (invalid) return { error: invalid.error };

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "duo-invite", 6, 60_000);
    if (!limited.ok) return { error: limited.error };

    const supabase = await createClient();
    const { data: recipient } = await supabase
      .from("profiles")
      .select("id, username")
      .eq("username", parsed.data.username)
      .maybeSingle<{ id: string; username: string }>();

    if (!recipient) return { error: "We couldn't find that username." };
    if (recipient.id === viewer.id) return { error: "You can't invite yourself — pick a friend." };

    const { error } = await supabase.from("duo_invitations").insert({
      sender_id: viewer.id,
      recipient_id: recipient.id,
      challenge_id: parsed.data.challenge_id,
      message: parsed.data.message || null,
    });

    if (error) {
      return {
        error: error.code === "23505" ? "You already have a pending invitation for this challenge." : error.message,
      };
    }

    revalidatePath("/notifications");
    return { message: `Invitation sent to ${recipient.username}.` };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function respondDuoAction(
  invitationId: string,
  accept: boolean
): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(invitationId);
  if (invalid) return invalid;

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();
    const { error } = await supabase
      .from("duo_invitations")
      .update({ status: accept ? "accepted" : "declined" })
      .eq("id", invitationId)
      .eq("recipient_id", viewer.id);
    if (error) return fail(error.message);
    revalidatePath("/notifications");
    return ok(accept ? "Accepted — go do it together." : "Invitation declined.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}
