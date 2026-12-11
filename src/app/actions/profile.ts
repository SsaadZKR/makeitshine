"use server";

import { revalidatePath } from "next/cache";

import { fail, ok, errorMessage, type ActionResult } from "@/lib/action-result";
import { requireViewer } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { DEMO_WRITE_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";
import { uploadImage } from "@/lib/storage";
import { firstError, profileSchema } from "@/lib/validation";

export type ProfileState = { error?: string; message?: string } | null;

function revalidateProfile(username?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  revalidatePath("/community");
  if (username) revalidatePath(`/profile/${username}`);
}

export async function updateProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const parsed = profileSchema.safeParse({
    display_name: formData.get("display_name"),
    username: String(formData.get("username") ?? "").trim().toLowerCase(),
    bio: formData.get("bio"),
    is_public: formData.get("is_public") === "on",
    show_activity: formData.get("show_activity") === "on",
    show_reflections: formData.get("show_reflections") === "on",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "profile-update", 8, 60_000);
    if (!limited.ok) return { error: limited.error };

    const supabase = await createClient();

    if (parsed.data.username !== viewer.profile.username) {
      const { data: taken } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", parsed.data.username)
        .neq("id", viewer.id)
        .maybeSingle();
      if (taken) return { error: "That username is already taken." };
    }

    const upload = await uploadImage(
      supabase,
      "avatars",
      viewer.id,
      formData.get("avatar") instanceof File ? (formData.get("avatar") as File) : null
    );
    if (upload.error) return { error: upload.error };

    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: parsed.data.display_name,
        username: parsed.data.username,
        bio: parsed.data.bio || null,
        is_public: parsed.data.is_public,
        show_activity: parsed.data.show_activity,
        show_reflections: parsed.data.show_reflections || (parsed.data.is_public && parsed.data.show_reflections),
        ...(upload.url ? { avatar_url: upload.url } : {}),
      })
      .eq("id", viewer.id);

    if (error) {
      return { error: error.message.includes("duplicate") ? "That username is already taken." : error.message };
    }

    const previous = viewer.profile.username;
    revalidateProfile(previous);
    revalidateProfile(parsed.data.username);
    return { message: "Profile saved." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function removeAvatarAction(): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ avatar_url: null })
      .eq("id", viewer.id);
    if (error) return fail(error.message);
    revalidateProfile(viewer.profile.username);
    return ok("Avatar removed.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}
