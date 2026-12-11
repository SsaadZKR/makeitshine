"use server";

import { revalidatePath } from "next/cache";

import { fail, ok, errorMessage, type ActionResult } from "@/lib/action-result";
import { uuidGuard } from "@/lib/action-guards";
import { requireViewer } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { DEMO_WRITE_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { firstError, suggestionSchema, themeProposalSchema } from "@/lib/validation";

export type ExploreFormState = { error?: string; message?: string } | null;

export async function toggleThemeVoteAction(proposalId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(proposalId);
  if (invalid) return invalid;

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "theme-vote", 20, 60_000);
    if (!limited.ok) return fail(limited.error);

    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("votes")
      .select("id")
      .eq("proposal_id", proposalId)
      .eq("user_id", viewer.id)
      .maybeSingle<{ id: string }>();

    if (existing) {
      const { error } = await supabase.from("votes").delete().eq("id", existing.id);
      if (error) return fail(error.message);
      revalidatePath("/explore");
      return ok("Vote removed.");
    }

    const { error } = await supabase.from("votes").insert({
      proposal_id: proposalId,
      user_id: viewer.id,
    });
    if (error) return fail(error.message);
    revalidatePath("/explore");
    return ok("Vote counted.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function createThemeProposalAction(
  _prev: ExploreFormState,
  formData: FormData
): Promise<ExploreFormState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const parsed = themeProposalSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "theme-proposal", 4, 600_000);
    if (!limited.ok) return { error: limited.error };

    const supabase = await createClient();
    const { error } = await supabase.from("theme_proposals").insert({
      title: parsed.data.title.toUpperCase(),
      description: parsed.data.description,
      created_by: viewer.id,
    });
    if (error) return { error: error.message };

    revalidatePath("/explore");
    return { message: "Proposal submitted. Voting is open to everyone." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function suggestChallengeAction(
  _prev: ExploreFormState,
  formData: FormData
): Promise<ExploreFormState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const categoryId = String(formData.get("category_id") ?? "");
  const invalid = uuidGuard(categoryId);
  if (invalid) return { error: invalid.error };

  const parsed = suggestionSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    category_id: categoryId,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "suggestion", 4, 600_000);
    if (!limited.ok) return { error: limited.error };

    const supabase = await createClient();
    const { error } = await supabase.from("challenge_suggestions").insert({
      user_id: viewer.id,
      title: parsed.data.title,
      description: parsed.data.description,
      category_id: parsed.data.category_id,
    });
    if (error) return { error: error.message };

    return { message: "Idea sent to the team. Thank you." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}
