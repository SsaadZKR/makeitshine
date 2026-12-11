import Link from "next/link";
import { ArrowRight, CalendarX, Compass, Sparkles } from "lucide-react";

import { ChallengeCard } from "@/components/challenge-card";
import { ChallengeFilterBar } from "@/components/challenge-filter-bar";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  getActiveSeason,
  getCategories,
  getChallenges,
  getParticipationMap,
  getSeasonMissions,
} from "@/lib/data";
import { formatDateRange, pluralize } from "@/lib/utils";
import type { ChallengeKind } from "@/lib/types";

export const dynamic = "force-dynamic";

const tabs = [
  { value: "all", label: "Everything" },
  { value: "monthly", label: "Monthly" },
  { value: "weekly", label: "Weekly" },
  { value: "daily", label: "Dailies" },
  { value: "standalone", label: "Standalone" },
  { value: "archived", label: "Archive" },
] as const;

type Kind = "all" | "monthly" | "weekly" | "daily" | "standalone" | "archived";

const groups: { kind: ChallengeKind; title: string; description: string }[] = [
  { kind: "monthly", title: "The monthly challenge", description: "One larger arc to hold the month together." },
  { kind: "weekly", title: "Weekly missions", description: "One specific mission for each week of the season." },
  { kind: "daily", title: "Daily minis", description: "Short prompts. Fifteen minutes is a real amount of time." },
  { kind: "standalone", title: "Standalone challenges", description: "No season required. Pick one whenever you like." },
];

export default async function ChallengesPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const kind = (tabs.some((tab) => tab.value === params.kind) ? params.kind : "all") as Kind;
  const category = params.category;
  const search = params.q?.trim() || undefined;

  const [categories, season, challenges, participationMap, missions] = await Promise.all([
    getCategories(),
    getActiveSeason(),
    getChallenges({
      kind: kind === "archived" ? "archived" : kind === "all" ? "all" : (kind as ChallengeKind),
      category,
      search,
      includeUnpublished: false,
    }),
    getParticipationMap(),
    getActiveSeason().then((s) => (s ? getSeasonMissions(s.id) : [])),
  ]);

  const currentMission = missions.find(
    (mission) => new Date(mission.starts_at) <= new Date() && (!mission.ends_at || new Date(mission.ends_at) >= new Date())
  );
  const weeklyDone = missions.filter((mission) => participationMap[mission.id] === "completed").length;

  const filtered = challenges.filter((challenge) => challenge.is_published);
  const grouped = groups
    .map((group) => ({ ...group, items: filtered.filter((challenge) => challenge.kind === group.kind) }))
    .filter((group) => group.items.length > 0);

  const hrefFor = (value: Kind) => {
    const query = new URLSearchParams();
    if (value !== "all") query.set("kind", value);
    if (params.category) query.set("category", params.category);
    if (params.q) query.set("q", params.q);
    const qs = query.toString();
    return `/challenges${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="The library"
        title="Challenges"
        description="Monthly arcs, weekly missions, daily minis and a shelf of standalone experiments. Do them in any order — or just the one that feels possible today."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/explore">
              <Sparkles className="size-4" /> Explore & vote
            </Link>
          </Button>
        }
      />

      {season ? (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="grid gap-0 sm:grid-cols-[1.4fr_1fr]">
            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-brand" />
                <p className="eyebrow">Now running</p>
              </div>
              <h2 className="mt-2 font-heading text-[22px] font-medium tracking-[-0.03em]">{season.name}</h2>
              <p className="mt-1.5 max-w-xl text-[12.5px] leading-6 text-muted-foreground">{season.objective}</p>
            </div>
            <div className="border-t border-border bg-brand-soft/50 p-5 sm:border-t-0 sm:border-l sm:p-6">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Your weekly missions</p>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {weeklyDone}/{missions.length}
                </span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-background/80">
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${missions.length ? (weeklyDone / missions.length) * 100 : 0}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-[11px] text-muted-foreground">
                  {formatDateRange(season.start_date, season.end_date)}
                </p>
                {currentMission ? (
                  <Link href={`/challenges/${currentMission.slug}`} className="flex items-center gap-1 text-[11px] font-medium">
                    Week {currentMission.week_number} <ArrowRight className="size-3" />
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <div className="space-y-4">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {tabs.map((tab) => {
            const active = tab.value === kind;
            return (
              <Link
                key={tab.value}
                href={hrefFor(tab.value)}
                className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3.5 text-[12px] font-medium transition-colors ${
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <ChallengeFilterBar categories={categories} defaultQuery={params.q ?? ""} />

        <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-muted-foreground">
          {pluralize(filtered.length, "challenge")}
          {category ? ` in ${categories.find((c) => c.slug === category)?.name ?? category}` : ""}
          {search ? ` matching “${search}”` : ""}
        </p>
      </div>

      {kind === "all" ? (
        <div className="space-y-10">
          {grouped.map((group) => (
            <section key={group.kind}>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-heading text-[19px] font-medium tracking-[-0.025em]">{group.title}</h2>
                  <p className="mt-1 text-[12px] text-muted-foreground">{group.description}</p>
                </div>
                <span className="font-mono text-[10px] text-muted-foreground">{group.items.length}</span>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {group.items.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    status={participationMap[challenge.id]}
                  />
                ))}
              </div>
            </section>
          ))}
          {!grouped.length ? (
            <EmptyState
              icon={Compass}
              title="Nothing matches those filters"
              description="Try a different category, or clear the search and start again."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href="/challenges">Clear filters</Link>
                </Button>
              }
            />
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((challenge) => (
            <ChallengeCard key={challenge.id} challenge={challenge} status={participationMap[challenge.id]} />
          ))}
          {!filtered.length ? (
            <div className="sm:col-span-2 xl:col-span-3">
              <EmptyState
                icon={kind === "archived" ? CalendarX : Compass}
                title={kind === "archived" ? "The archive is empty" : "No challenges here yet"}
                description={
                  kind === "archived"
                    ? "Completed seasons will collect here once they end."
                    : "Try another tab, or clear the filters to see everything."
                }
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link href="/challenges">See everything</Link>
                  </Button>
                }
              />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
