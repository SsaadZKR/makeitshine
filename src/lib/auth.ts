import "server-only";

import { cache } from "react";

import { demoViewer } from "@/lib/demo-data";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Profile, Role, Viewer } from "@/lib/types";

export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!isSupabaseConfigured) return demoViewer;

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();

  if (profile) {
    return { id: user.id, email: user.email ?? null, profile, isDemo: false };
  }

  // The database trigger normally creates the profile at signup. This fallback
  // keeps the app usable if a user was created before the trigger was installed.
  const emailName = (user.email ?? "member").split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "");
  const username = `${emailName || "member"}${Math.floor(Math.random() * 900 + 100)}`;
  const { data: created } = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      username,
      display_name: user.user_metadata?.display_name ?? emailName ?? "Member",
    })
    .select("*")
    .single<Profile>();

  if (!created) return null;
  return { id: user.id, email: user.email ?? null, profile: created, isDemo: false };
});

export function isStaff(role: Role | undefined | null) {
  return role === "admin" || role === "moderator";
}

export function isAdminRole(role: Role | undefined | null) {
  return role === "admin";
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) {
    throw new AuthError("Please sign in to continue.");
  }
  return viewer;
}

export async function requireFreshViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw new AuthError("Please sign in to continue.");
  return viewer;
}

export async function requireStaff(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (!isStaff(viewer.profile.role)) {
    throw new AuthError("You do not have permission to do that.");
  }
  return viewer;
}

export async function requireAdmin(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (!isAdminRole(viewer.profile.role)) {
    throw new AuthError("Only administrators can do that.");
  }
  return viewer;
}

export function canManageContent(viewer: Viewer | null) {
  return Boolean(viewer && isStaff(viewer.profile.role));
}

export function canAdminister(viewer: Viewer | null) {
  return Boolean(viewer && isAdminRole(viewer.profile.role));
}
