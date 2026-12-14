import { redirect } from "next/navigation";
import { CalendarDays } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { DailyCheckInTracker } from "@/components/tracker/daily-check-in";
import { getViewer } from "@/lib/auth";
import { getActiveSeason, getDailyCheckIns } from "@/lib/data";
import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { eachDayKey, formatDateRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TrackerPage() {
  const t = createT(await getLang());
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/tracker");

  const season = await getActiveSeason();
  if (!season) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={t("tracker.title")}
          title={t("tracker.emptyTitle")}
          description={t("tracker.emptyBody")}
        />
        <EmptyState icon={CalendarDays} title={t("tracker.between")} description={t("tracker.emptyBody")} />
      </div>
    );
  }

  const checkIns = await getDailyCheckIns(season.id);
  const days = eachDayKey(season.start_date, season.end_date);
  // Remount the client tracker when server data changes after router.refresh().
  const revision = checkIns.map((row) => `${row.day_number}:${row.completed}:${row.note ?? ""}`).join("|");

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={t("tracker.title")}
        title={t("tracker.headline")}
        description={
          <>
            {season.name} · {formatDateRange(season.start_date, season.end_date)}. A quiet record of
            showing up — no streak, no scoreboard.
          </>
        }
      />
      <DailyCheckInTracker key={revision} season={season} days={days} checkIns={checkIns} />
      {!isSupabaseConfigured ? (
        <p className="px-1 text-[11px] leading-5 text-muted-foreground">
          Demo data shown. Changes on this page are refused on purpose — nothing is saved.
        </p>
      ) : null}
    </div>
  );
}
