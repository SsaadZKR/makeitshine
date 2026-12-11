"use server";

import { revalidatePath } from "next/cache";

import { fail, ok, errorMessage, type ActionResult } from "@/lib/action-result";
import { uuidGuard } from "@/lib/action-guards";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DEMO_WRITE_MESSAGE, isSupabaseConfigured } from "@/lib/supabase/config";

export async function markNotificationReadAction(notificationId: string): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);
  const invalid = uuidGuard(notificationId);
  if (invalid) return invalid;

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", notificationId)
      .eq("user_id", viewer.id);
    if (error) return fail(error.message);
    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    return ok();
  } catch (error) {
    return fail(errorMessage(error));
  }
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  if (!isSupabaseConfigured) return fail(DEMO_WRITE_MESSAGE);

  try {
    const viewer = await requireViewer();
    const supabase = await createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", viewer.id)
      .is("read_at", null);
    if (error) return fail(error.message);
    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    return ok("All caught up.");
  } catch (error) {
    return fail(errorMessage(error));
  }
}
