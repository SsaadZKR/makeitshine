import { Clock } from "lucide-react";

import { DayPlanner } from "@/components/time/day-planner";
import { PageHeader } from "@/components/page-header";
import { getViewer } from "@/lib/auth";
import { getTimeBlocks } from "@/lib/data";
import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isDateKey, todayKey } from "@/lib/utils";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TimePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const t = createT(await getLang());
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/time");

  const dateKey = params.date && isDateKey(params.date) ? params.date : todayKey();
  const blocks = await getTimeBlocks(dateKey);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Daily time"
        title={t("time.title")}
        description={t("time.subtitle")}
        actions={
          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            <Clock className="size-3.5" /> {blocks.length} blocks
          </span>
        }
      />

      {!isSupabaseConfigured ? (
        <div className="rounded-xl border border-amber-300/60 bg-amber-50/80 p-4 text-[12.5px] leading-6 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          Demo mode — you can try the form, but nothing is saved. Add Supabase keys to keep your plans.
        </div>
      ) : null}

      <DayPlanner dateKey={dateKey} blocks={blocks} demo={!isSupabaseConfigured} />
    </div>
  );
}
