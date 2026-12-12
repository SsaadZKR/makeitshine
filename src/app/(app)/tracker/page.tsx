import { redirect } from "next/navigation";
import { CalendarDays } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { DailyCheckInTracker } from "@/components/tracker/daily-check-in";
import { getViewer } from "@/lib/auth";
import { getActiveSeason, getDailyCheckIns } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { eachDayKey, formatDateRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TrackerPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/tracker");

  const season = await getActiveSeason();
  if (!season) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Daily check-in"
          title="Nothing to mark yet."
          description="A new season is being written. Your daily tracker will appear here when it starts."
        />
        <EmptyState icon={CalendarDays} title="Between seasons" description="Come back when the next one opens." />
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
        eyebrow="Daily check-in"
        title="Fajr, on time. One day at a time."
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
