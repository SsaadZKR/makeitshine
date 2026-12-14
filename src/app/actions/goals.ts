"use server";

import { revalidatePath } from "next/cache";

import { fail, ok, errorMessage, type ActionResult } from "@/lib/action-result";
import { demoWriteGuard, uuidGuard } from "@/lib/action-guards";
import { requireViewer } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { Viewer } from "@/lib/types";

type Guard = { viewer: Viewer } | { result: ActionResult };

async function guardedWrite(key: string): Promise<Guard> {
  const demo = demoWriteGuard();
  if (demo) return { result: demo };
  const viewer = await requireViewer();
  const limited = checkRateLimit(viewer.id, key, 30, 60_000);
  if (!limited.ok) return { result: fail(limited.error) };
  return { viewer };
}

function isPayload(value: string, max = 6_000_000) {
  return typeof value === "string" && value.length > 0 && value.length <= max && /^[A-Za-z0-9+/=]+$/.test(value);
}

/** Store the encrypted verifier only. The passphrase never leaves the browser. */
export async function createVaultAction(salt: string, verifier: string, iv: string): Promise<ActionResult> {
  const guard = await guardedWrite("vault-write");
  if ("result" in guard) return guard.result;
  if (!isPayload(salt, 200) || !isPayload(verifier, 2000) || !isPayload(iv, 200)) {
    return fail("The vault data looks wrong.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("goal_vaults").upsert(
      { user_id: guard.viewer.id, salt, verifier, iv },
      { onConflict: "user_id" }
    );
    if (error) return fail(error.message);
    revalidatePath("/goals");
    return ok("Your private vault is ready.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function saveGoalsAction(
  scope: "month" | "year",
  period: string,
  iv: string,
  ciphertext: string
): Promise<ActionResult> {
  const guard = await guardedWrite("goal-write");
  if ("result" in guard) return guard.result;
  if (scope !== "month" && scope !== "year") return fail("Unknown goal period.");
  if (!/^\d{4}(-\d{2})?$/.test(period)) return fail("That period looks wrong.");
  if (!isPayload(iv, 200) || !isPayload(ciphertext)) return fail("The encrypted data looks wrong.");

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("private_goals").upsert(
      { user_id: guard.viewer.id, scope, period, iv, ciphertext },
      { onConflict: "user_id,scope,period" }
    );
    if (error) return fail(error.message);
    revalidatePath("/goals");
    return ok("Goals saved privately.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function saveVisionPhotoAction(
  monthKey: string,
  iv: string,
  ciphertext: string
): Promise<ActionResult<{ id: string }>> {
  const guard = await guardedWrite("vision-write");
  if ("result" in guard) return guard.result;
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return fail("Choose a month first.");
  if (!isPayload(iv, 200) || !isPayload(ciphertext)) return fail("The encrypted photo looks wrong.");

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("vision_photos")
      .insert({ user_id: guard.viewer.id, month_key: monthKey, iv, ciphertext })
      .select("id")
      .single<{ id: string }>();
    if (error) return fail(error.message);
    revalidatePath("/goals");
    return ok("Added to your vision board.", { id: data.id });
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function deleteVisionPhotoAction(id: string): Promise<ActionResult> {
  const guard = await guardedWrite("vision-write");
  if ("result" in guard) return guard.result;
  const invalid = uuidGuard(id);
  if (invalid) return invalid;

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("vision_photos")
      .delete()
      .eq("id", id)
      .eq("user_id", guard.viewer.id);
    if (error) return fail(error.message);
    revalidatePath("/goals");
    return ok("Photo removed.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}
