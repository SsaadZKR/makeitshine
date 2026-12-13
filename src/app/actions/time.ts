"use server";

import { revalidatePath } from "next/cache";

import { fail, ok, errorMessage, type ActionResult } from "@/lib/action-result";
import { demoWriteGuard, uuidGuard } from "@/lib/action-guards";
import { requireViewer } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { firstError, timeBlockSchema } from "@/lib/validation";

export type TimeFormState = { error?: string; message?: string } | null;

function fields(formData: FormData) {
  return {
    id: String(formData.get("id") ?? "") || undefined,
    block_date: String(formData.get("block_date") ?? ""),
    start_time: String(formData.get("start_time") ?? ""),
    end_time: String(formData.get("end_time") ?? ""),
    title: String(formData.get("title") ?? ""),
    note: String(formData.get("note") ?? ""),
  };
}

export async function createTimeBlockAction(
  _prev: TimeFormState,
  formData: FormData
): Promise<TimeFormState> {
  const demo = demoWriteGuard();
  if (demo) return { error: demo.error };

  const parsed = timeBlockSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "time-block-write", 40, 60_000);
    if (!limited.ok) return { error: limited.error };

    const supabase = await createClient();
    const { error } = await supabase.from("daily_time_blocks").insert({
      user_id: viewer.id,
      block_date: parsed.data.block_date,
      start_time: parsed.data.start_time,
      end_time: parsed.data.end_time,
      title: parsed.data.title,
      note: parsed.data.note || null,
    });
    if (error) return { error: error.message };

    revalidatePath("/time");
    return { message: "Block added to your day." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function updateTimeBlockAction(
  _prev: TimeFormState,
  formData: FormData
): Promise<TimeFormState> {
  const demo = demoWriteGuard();
  if (demo) return { error: demo.error };

  const parsed = timeBlockSchema.safeParse(fields(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const invalid = uuidGuard(parsed.data.id);
  if (invalid) return { error: invalid.error };

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();
    const { error } = await supabase
      .from("daily_time_blocks")
      .update({
        block_date: parsed.data.block_date,
        start_time: parsed.data.start_time,
        end_time: parsed.data.end_time,
        title: parsed.data.title,
        note: parsed.data.note || null,
      })
      .eq("id", parsed.data.id)
      .eq("user_id", viewer.id);
    if (error) return { error: error.message };

    revalidatePath("/time");
    return { message: "Block updated." };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function deleteTimeBlockAction(id: string): Promise<ActionResult> {
  const demo = demoWriteGuard();
  if (demo) return demo;
  const invalid = uuidGuard(id);
  if (invalid) return invalid;

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();
    const { error } = await supabase
      .from("daily_time_blocks")
      .delete()
      .eq("id", id)
      .eq("user_id", viewer.id);
    if (error) return fail(error.message);

    revalidatePath("/time");
    return ok("Block removed.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}
