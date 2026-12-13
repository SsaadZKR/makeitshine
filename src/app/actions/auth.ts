"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { fail, type ActionResult, errorMessage } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { DEMO_WRITE_MESSAGE, isSupabaseConfigured, siteUrl } from "@/lib/supabase/config";
import { firstError, signInSchema, signUpSchema } from "@/lib/validation";

export type AuthState = { error?: string; message?: string } | null;

export async function signInAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: error.message === "Invalid login credentials" ? "That email and password don't match." : error.message };
  }

  const next = String(formData.get("next") ?? "/dashboard");
  redirect(next.startsWith("/") ? next : "/dashboard");
}

export async function signUpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured) return { error: DEMO_WRITE_MESSAGE };

  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    username: String(formData.get("username") ?? "").toLowerCase(),
    displayName: formData.get("displayName"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("profiles")
    .select("username")
    .eq("username", parsed.data.username)
    .maybeSingle();
  if (existing) return { error: "That username is already taken. Try another." };

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback?next=/dashboard`,
      data: {
        username: parsed.data.username,
        display_name: parsed.data.displayName,
      },
    },
  });

  if (error) {
    return { error: error.message.includes("already registered") ? "An account with that email already exists." : error.message };
  }

  // With email confirmation disabled, signUp returns a session immediately.
  // If a session is still missing, fall back to a normal sign-in.
  if (!data.session) {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (signInError) {
      return { error: "Your account was created. Sign in with your email and password to continue." };
    }
  }

  redirect("/dashboard");
}

export async function signOutAction(): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    revalidatePath("/", "layout");
    redirect("/");
  } catch (error) {
    if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
    return fail(errorMessage(error));
  }
}
