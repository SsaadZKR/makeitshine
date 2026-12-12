import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bookmark,
  CalendarDays,
  Check,
  Clock,
  Compass,
  Flame,
  Lock,
  MessagesSquare,
  PenLine,
  Sparkles,
} from "lucide-react";

import { ChallengeActions } from "@/components/challenge-actions";
import { ChallengeCard } from "@/components/challenge-card";
import { MonthlyCheckIn } from "@/components/challenges/monthly-check-in";
import { EmptyState } from "@/components/empty-state";
import { PageHeader, SectionHeading } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  getActiveSeason,
  getChallenges,
  getCheckIns,
  getCurrentWeek,
  getFeed,
  getParticipationMap,
  getReflections,
  getSavedChallenges,
  getViewerAchievements,
} from "@/lib/data";
import { getViewer } from "@/lib/auth";
import { categoryAccent, difficultyLabel } from "@/lib/site";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn, formatDate, pluralize } from "@/lib/utils";

export const dynamic = "force-dynamic";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/dashboard");

  const [season, current, participationMap, feed, reflections, achievements, saved, dailies, monthly] =
    await Promise.all([
      getActiveSeason(),
      getCurrentWeek(),
      getParticipationMap(),
      getFeed({ limit: 2 }),
      getReflections(),
      getViewerAchievements(),
      getSavedChallenges(),
      getChallenges({ kind: "daily", limit: 6 }),
      getChallenges({ kind: "monthly", limit: 1 }),
    ]);

  const monthlyChallenge = monthly[0];
  const monthlyCheckIns = monthlyChallenge ? await getCheckIns(monthlyChallenge.id) : [];

  const completedCount = Object.values(participationMap).filter((s) => s === "completed").length;
  const inProgressCount = Object.values(participationMap).filter((s) => s === "in_progress").length;
  const weeklyDone = current.missions.filter((m) => participationMap[m.id] === "completed").length;
  const seasonProgress = current.missions.length
    ? Math.round((weeklyDone / current.missions.length) * 100)
    : 0;

  const nextDailies = dailies
    .filter((c) => participationMap[c.id] !== "completed")
    .slice(0, 3);
  const latestReflection = reflections[0];
  const openMission = current.challenge;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={formatDate(new Date(), { weekday: "long", day: "numeric", month: "long" })}
        title={`${greeting()}, ${viewer.profile.display_name.split(" ")[0]}.`}
        description={
          season
            ? `${season.name} · week ${current.week} of ${current.totalWeeks}. Pick one thing. The rest can wait.`
            : "A new season is being written. In the meantime, pick something from the library."
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/challenges">
                Browse challenges <Compass className="size-4" />
              </Link>
            </Button>
            {openMission ? (
              <Button asChild size="sm" variant="brand">
                <Link href={`/challenges/${openMission.slug}`}>
                  Open this week <ArrowRight className="size-4" />
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      {/* Current mission */}
      {openMission ? (
        <section className="relative overflow-hidden rounded-2xl border border-border bg-card">
          <div className="grid lg:grid-cols-[1.5fr_1fr]">
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 font-mono text-[9.5px] font-semibold tracking-[0.14em] uppercase text-brand-foreground">
                  <Sparkles className="size-3" /> This week
                </span>
                <Badge className={cn("border-0", categoryAccent(openMission.category?.slug))}>
                  {openMission.category?.name}
                </Badge>
                <span className="font-mono text-[10px] tracking-[0.1em] uppercase text-muted-foreground">
                  Week {current.week} / {current.totalWeeks}
                </span>
              </div>

              <h2 className="mt-5 font-heading text-[30px] leading-[1.05] font-medium tracking-[-0.045em] sm:text-[38px]">
                {openMission.title}
              </h2>
              <p className="mt-3 max-w-xl text-[14px] leading-6 text-muted-foreground">
                {openMission.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] tracking-[0.1em] uppercase text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3.5" /> {openMission.duration_minutes} min
                </span>
                <span className="flex items-center gap-1.5">
                  <Compass className="size-3.5" /> {difficultyLabel[openMission.difficulty]}
                </span>
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" />{" "}
                  {current.daysRemaining > 0 ? `${current.daysRemaining} days left` : "Closing today"}
                </span>
              </div>

              <div className="mt-6">
                <ChallengeActions
                  challengeId={openMission.id}
                  slug={openMission.slug}
                  status={participationMap[openMission.id] ?? "not_started"}
                  reflectionHref={`/challenges/${openMission.slug}#reflection`}
                />
              </div>
            </div>

            <div className="relative border-t border-border bg-brand-soft/60 p-6 sm:p-8 lg:border-t-0 lg:border-l">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Season map</p>
                <span className="font-mono text-[10px] text-muted-foreground">{seasonProgress}%</span>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-background/80">
                <div className="h-full rounded-full bg-brand" style={{ width: `${seasonProgress}%` }} />
              </div>
              <ol className="mt-5 space-y-2.5">
                {current.missions.map((mission) => {
                  const status = participationMap[mission.id];
                  const isNow = mission.id === openMission.id;
                  return (
                    <li key={mission.id}>
                      <Link
                        href={`/challenges/${mission.slug}`}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-background/60",
                          isNow && "bg-background/70"
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[9px]",
                            status === "completed"
                              ? "border-success/30 bg-success/10 text-success"
                              : isNow
                                ? "border-transparent bg-brand text-brand-foreground"
                                : "border-border bg-card text-muted-foreground"
                          )}
                        >
                          {status === "completed" ? <Check className="size-3" /> : mission.week_number}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-medium">{mission.title}</span>
                          <span className="block font-mono text-[9px] tracking-[0.1em] uppercase text-muted-foreground">
                            {status === "completed" ? "Completed" : isNow ? "In focus" : "Weekly mission"}
                          </span>
                        </span>
                        <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  );
                })}
              </ol>
              {season ? (
                <p className="mt-5 border-t border-border/70 pt-4 text-[11px] leading-5 text-muted-foreground">
                  <span className="font-medium text-foreground">{season.objective}</span>
                </p>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Completed"
          value={completedCount}
          hint="Missions finished"
          icon={<Check className="size-4" />}
        />
        <StatCard
          label="In progress"
          value={inProgressCount}
          hint="Open loops, gently"
          icon={<Flame className="size-4" />}
        />
        <StatCard
          label="Reflections"
          value={reflections.length}
          hint={latestReflection ? `Last ${formatDate(latestReflection.created_at)}` : "None yet"}
          icon={<PenLine className="size-4" />}
        />
        <StatCard
          label="Achievements"
          value={achievements.length}
          hint={`${Math.max(0, 6 - achievements.length)} still to find`}
          icon={<Award className="size-4" />}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {/* Daily minis */}
          <section>
            <SectionHeading
              title="Daily minis"
              description="Optional, short, and genuinely doable on a Tuesday."
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/challenges?kind=daily">
                    All dailies <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              }
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {nextDailies.map((challenge) => (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                  status={participationMap[challenge.id]}
                  compact
                />
              ))}
              {!nextDailies.length ? (
                <EmptyState
                  icon={Check}
                  title="All dailies done"
                  description="Every daily mini this month is complete. That's a quiet kind of impressive."
                  className="sm:col-span-3"
                />
              ) : null}
            </div>
          </section>

          {/* Monthly challenge check-in calendar */}
          {monthlyChallenge ? (
            <MonthlyCheckIn
              challenge={monthlyChallenge}
              checkedDays={monthlyCheckIns.map((c) => c.day)}
              compact
            />
          ) : null}

          {/* Community */}
          <section>
            <SectionHeading
              title="From the community"
              description="Work in progress, not highlights."
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/community">
                    The feed <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              }
            />
            <div className="mt-4 space-y-3">
              {feed.map((post) => (
                <article key={post.id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar name={post.author.display_name} src={post.author.avatar_url} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium">{post.author.display_name}</p>
                      <p className="truncate font-mono text-[9.5px] text-muted-foreground">
                        @{post.author.username}
                        {post.challenge ? ` · ${post.challenge.title}` : ""}
                      </p>
                    </div>
                    <Link
                      href={`/community/${post.id}`}
                      className="ml-auto font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground hover:text-foreground"
                    >
                      Read
                    </Link>
                  </div>
                  <p className="mt-3 line-clamp-3 text-[13px] leading-6 text-foreground/85">{post.body}</p>
                  <p className="mt-2 flex items-center gap-3 font-mono text-[9.5px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MessagesSquare className="size-3" /> {post.comment_count}
                    </span>
                    <span>
                      {post.reactions.support + post.reactions.helpful + post.reactions.inspired} reactions
                    </span>
                  </p>
                </article>
              ))}
              {!feed.length ? (
                <EmptyState icon={MessagesSquare} title="The feed is quiet" description="Start it with something small." />
              ) : null}
            </div>
          </section>
        </div>

        <div className="space-y-4">
          {/* Reflection */}
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Reflection</p>
              {latestReflection ? (
                <Badge variant="outline" className="gap-1 font-mono text-[9px] uppercase tracking-wide">
                  {latestReflection.is_public ? <Sparkles className="size-2.5" /> : <Lock className="size-2.5" />}
                  {latestReflection.is_public ? "Shared" : "Private"}
                </Badge>
              ) : null}
            </div>
            {latestReflection ? (
              <>
                <p className="mt-3 font-heading text-[16px] leading-snug font-medium tracking-[-0.02em]">
                  {latestReflection.challenge?.title ?? "Weekly reflection"}
                </p>
                <p className="mt-2 line-clamp-4 text-[12.5px] leading-6 text-muted-foreground">
                  {latestReflection.learned}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-mono text-[9.5px] text-muted-foreground">
                    {formatDate(latestReflection.created_at)}
                  </span>
                  {openMission ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/challenges/${openMission.slug}#reflection`}>Write another</Link>
                    </Button>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <p className="mt-3 text-[13px] leading-6 text-muted-foreground">
                  Nothing written yet. Four prompts, twenty minutes, no audience unless you choose one.
                </p>
                {openMission ? (
                  <Button asChild variant="brand" size="sm" className="mt-4 w-full">
                    <Link href={`/challenges/${openMission.slug}#reflection`}>Write this week&apos;s reflection</Link>
                  </Button>
                ) : null}
              </>
            )}
          </section>

          {/* Achievements */}
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Achievements</p>
              <span className="font-mono text-[9.5px] text-muted-foreground">{achievements.length} earned</span>
            </div>
            {achievements.length ? (
              <ul className="mt-3 space-y-2.5">
                {achievements.slice(0, 3).map((item) => (
                  <li key={item.id} className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-brand-soft text-foreground">
                      <Award className="size-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium">{item.achievement.name}</p>
                      <p className="truncate text-[10.5px] text-muted-foreground">{item.achievement.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[12.5px] leading-6 text-muted-foreground">
                Your first one appears after your first completed mission.
              </p>
            )}
            <Button asChild variant="ghost" size="sm" className="mt-3 w-full justify-between">
              <Link href={`/profile/${viewer.profile.username}`}>
                See all progress <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </section>

          {/* Saved */}
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Saved for later</p>
              <Bookmark className="size-3.5 text-muted-foreground" />
            </div>
            {saved.length ? (
              <ul className="mt-3 space-y-2.5">
                {saved.slice(0, 3).map((item) => (
                  <li key={item.challenge_id}>
                    <Link
                      href={`/challenges/${item.challenge.slug}`}
                      className="group flex items-center justify-between gap-2"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-medium group-hover:underline">
                          {item.challenge.title}
                        </span>
                        <span className="block font-mono text-[9.5px] uppercase tracking-wide text-muted-foreground">
                          {item.challenge.duration_minutes} min · {item.challenge.category?.name}
                        </span>
                      </span>
                      <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[12.5px] leading-6 text-muted-foreground">
                Nothing saved. Use the bookmark on any challenge to keep it close.
              </p>
            )}
          </section>

          <p className="px-1 text-[11px] leading-5 text-muted-foreground">
            {pluralize(completedCount, "mission")} completed. No streak to protect — come back
            whenever you can.
            {!isSupabaseConfigured ? " Demo data shown." : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
