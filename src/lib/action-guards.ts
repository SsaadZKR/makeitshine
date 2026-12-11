import "server-only";

import { fail, isUuid, type ActionResult } from "@/lib/action-result";
import { isSupabaseConfigured, DEMO_WRITE_MESSAGE } from "@/lib/supabase/config";

/**
 * Every mutation is refused in demo mode. The app must never pretend that a
 * write succeeded when there is no database behind it.
 */
export function demoWriteGuard(): { ok: false; error: string } | null {
  return isSupabaseConfigured ? null : fail(DEMO_WRITE_MESSAGE);
}

export function uuidGuard(...values: (string | null | undefined)[]): { ok: false; error: string } | null {
  for (const value of values) {
    if (!value) continue;
    if (!isUuid(value)) return fail("That item could not be found. Refresh the page and try again.");
  }
  return null;
}

export function isNextRedirect(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

export function asActionResult<T>(result: ActionResult<T>): ActionResult<T> {
  return result;
}
