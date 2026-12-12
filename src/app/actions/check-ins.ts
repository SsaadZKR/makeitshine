"use server";

import { revalidatePath } from "next/cache";

import { errorMessage, fail, ok, type ActionResult } from "@/lib/action-result";
import { demoWriteGuard, uuidGuard } from "@/lib/action-guards";
import { requireViewer } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { isDateKey, toDateKey, todayKey } from "@/lib/utils";

export type DailyCheckInInput = {
  seasonId: string;
  dayNumber: number;
  checkDate: string;
  completed: boolean;
  note?: string | null;
};

/** One row per season day; unchecking keeps the row with completed = false. */
export async function setDailyCheckInAction(
  input: DailyCheckInInput
): Promise<ActionResult<{ dayNumber: number; completed: boolean }>> {
  const demo = demoWriteGuard();
  if (demo) return demo;

  const invalid = uuidGuard(input.seasonId);
  if (invalid) return invalid;
  if (!Number.isInteger(input.dayNumber) || input.dayNumber < 1 || input.dayNumber > 31) {
    return fail("That day looks wrong.");
  }
  if (!isDateKey(input.checkDate)) return fail("That date looks wrong.");
  const rawNote = typeof input.note === "string" ? input.note.trim() : null;
  if (rawNote && rawNote.length > 280) return fail("Keep the note under 280 characters.");
  const note = rawNote ? rawNote.slice(0, 280) : null;

  try {
    const viewer = await requireViewer();
    const limited = checkRateLimit(viewer.id, "daily-check-in", 40, 60_000);
    if (!limited.ok) return fail(limited.error);

    const supabase = await createClient();
    const { data: season, error: seasonError } = await supabase
      .from("seasons")
      .select("start_date, end_date")
      .eq("id", input.seasonId)
      .maybeSingle<{ start_date: string; end_date: string }>();
    if (seasonError) return fail(seasonError.message);
    if (!season) return fail("That season is no longer available.");

    const start = toDateKey(season.start_date);
    const end = toDateKey(season.end_date);
    if (input.checkDate < start || input.checkDate > end) {
      return fail("That day is outside this season.");
    }
    if (input.completed && input.checkDate > todayKey()) {
      return fail("You can only check days that have happened.");
    }

    const { error } = await supabase.from("daily_checkins").upsert(
      {
        user_id: viewer.id,
        season_id: input.seasonId,
        day_number: input.dayNumber,
        check_date: input.checkDate,
        completed: input.completed,
        note: input.completed ? note : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,season_id,day_number" }
    );
    if (error) {
      return fail(
        error.message.includes("row-level security")
          ? "You can't change that check-in."
          : error.message
      );
    }

    revalidatePath("/tracker");
    revalidatePath("/dashboard");
    return ok(
      input.completed ? "Checked in. That counts." : "Marked as not done.",
      { dayNumber: input.dayNumber, completed: input.completed }
    );
  } catch (error) {
    return fail(errorMessage(error));
  }
}
