"use server";

import { revalidatePath } from "next/cache";

import { fail, ok, errorMessage, type ActionResult } from "@/lib/action-result";
import { uuidGuard } from "@/lib/action-guards";
import { requireViewer } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { DEMO_WRITE_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { uploadImage } from "@/lib/storage";
import { commentSchema, firstError, postSchema, reportSchema } from "@/lib/validation";
import type { ReactionKind } from "@/lib/types";

export type ComposerState = { error?: string; message?: string } | null;

export async function createPostAction(_prev: ComposerState, formData: FormData): Promise<ComposerState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const challengeId = String(formData.get("challenge_id") ?? "") || null;
  const invalid = uuidGuard(challengeId);
  if (invalid) return { error: invalid.error };

  const parsed = postSchema.safeParse({
    body: formData.get("body"),
    challenge_id: challengeId,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "post", 6, 60_000);
    if (!limited.ok) return { error: limited.error };

    const supabase = await createClient();
    const upload = await uploadImage(
      supabase,
      "post-images",
      viewer.id,
      formData.get("image") instanceof File ? (formData.get("image") as File) : null
    );
    if (upload.error) return { error: upload.error };

    const { error } = await supabase.from("posts").insert({
      user_id: viewer.id,
      body: parsed.data.body,
      challenge_id: parsed.data.challenge_id ?? null,
      image_url: upload.url ?? null,
    });
    if (error) return { error: error.message };

    revalidatePath("/community");
    revalidatePath("/dashboard");
    return { message: "Posted to the community." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function deletePostAction(postId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(postId);
  if (invalid) return invalid;

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();
    const { error } = await supabase.from("posts").delete().eq("id", postId).eq("user_id", viewer.id);
    if (error) return fail(error.message);
    revalidatePath("/community");
    revalidatePath("/dashboard");
    return ok("Post deleted.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function toggleReactionAction(postId: string, kind: ReactionKind): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(postId);
  if (invalid) return invalid;
  if (!["support", "helpful", "inspired"].includes(kind)) return fail("Unknown reaction.");

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "reaction", 40, 60_000);
    if (!limited.ok) return fail(limited.error);

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("reactions")
      .select("id")
      .eq("post_id", postId)
      .eq("user_id", viewer.id)
      .eq("kind", kind)
      .maybeSingle<{ id: string }>();

    if (existing) {
      const { error } = await supabase.from("reactions").delete().eq("id", existing.id);
      if (error) return fail(error.message);
    } else {
      const { error } = await supabase
        .from("reactions")
        .insert({ post_id: postId, user_id: viewer.id, kind });
      if (error) return fail(error.message);
    }

    revalidatePath("/community");
    revalidatePath("/dashboard");
    return ok();
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function addCommentAction(_prev: ComposerState, formData: FormData): Promise<ComposerState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const parsed = commentSchema.safeParse({
    body: formData.get("body"),
    post_id: formData.get("post_id"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const invalid = uuidGuard(parsed.data.post_id);
  if (invalid) return { error: invalid.error };

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "comment", 12, 60_000);
    if (!limited.ok) return { error: limited.error };

    const supabase = await createClient();
    const { error } = await supabase.from("comments").insert({
      post_id: parsed.data.post_id,
      user_id: viewer.id,
      body: parsed.data.body,
    });
    if (error) return { error: error.message };

    revalidatePath("/community");
    revalidatePath(`/community/${parsed.data.post_id}`);
    return { message: "Comment added." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function deleteCommentAction(commentId: string, postId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(commentId, postId);
  if (invalid) return invalid;

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();
    const { error } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId)
      .eq("user_id", viewer.id);
    if (error) return fail(error.message);
    revalidatePath("/community");
    revalidatePath(`/community/${postId}`);
    return ok("Comment deleted.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function reportContentAction(_prev: ComposerState, formData: FormData): Promise<ComposerState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const parsed = reportSchema.safeParse({
    target_type: formData.get("target_type"),
    target_id: formData.get("target_id"),
    reason: formData.get("reason"),
    details: formData.get("details"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const invalid = uuidGuard(parsed.data.target_id);
  if (invalid) return { error: invalid.error };

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "report", 5, 300_000);
    if (!limited.ok) return { error: limited.error };

    const supabase = await createClient();
    const { error } = await supabase.from("reports").insert({
      reporter_id: viewer.id,
      target_type: parsed.data.target_type,
      target_id: parsed.data.target_id,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
    });
    if (error) return { error: error.message };

    return { message: "Thanks — the moderation team will review this." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
