import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CalendarDays,
  Check,
  Clock,
  Compass,
  Lock,
  MessagesSquare,
  PenLine,
  Sparkles,
  Users,
} from "lucide-react";

import { toggleSavedChallengeAction } from "@/app/actions/challenges";
import { ActionButton } from "@/components/action-button";
import { ChallengeActions } from "@/components/challenge-actions";
import { Composer } from "@/components/community/composer";
import { PostCard } from "@/components/community/post-card";
import { DuoInviteForm } from "@/components/challenges/duo-invite-form";
import { MonthlyCheckIn } from "@/components/challenges/monthly-check-in";
import { EmptyState } from "@/components/empty-state";
import { ReflectionForm } from "@/components/reflection-form";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";
import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import {
  getActiveSeason,
  getChallengeBySlug,
  getCheckIns,
  getFeed,
  getParticipation,
  getPublicReflections,
  getSavedIds,
  getSeasonMissions,
} from "@/lib/data";
import { categoryAccent, difficultyLabel, kindLabel } from "@/lib/site";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn, formatDate, formatDateRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const challenge = await getChallengeBySlug(slug);
  return { title: challenge?.title ?? "Challenge", description: challenge?.description };
}

export default async function ChallengeDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = createT(await getLang());
  const challenge = await getChallengeBySlug(slug);
  if (!challenge) notFound();

  const [viewer, participation, savedIds, publicReflections, posts, activeSeason, missions, checkIns] =
    await Promise.all([
      getViewer(),
      getParticipation(challenge.id),
      getSavedIds(),
      getPublicReflections({ challengeId: challenge.id, limit: 6 }),
      getFeed({ challengeId: challenge.id, limit: 3 }),
      getActiveSeason(),
      challenge.season ? getSeasonMissions(challenge.season.id) : Promise.resolve([]),
      challenge.kind === "monthly" ? getCheckIns(challenge.id) : Promise.resolve([]),
    ]);

  const saved = savedIds.includes(challenge.id);
  const status = participation?.status ?? "not_started";
  const isOpen =
    new Date(challenge.starts_at) <= new Date() &&
    (!challenge.ends_at || new Date(challenge.ends_at) >= new Date());
  const paragraphs = challenge.instructions.split(/\n\s*\n/).filter(Boolean);
  const season = activeSeason?.id === challenge.season_id ? activeSeason : null;
  const seasonInfo = challenge.season ?? season;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="gap-1.5 pl-0">
          <Link href="/challenges">
            <ArrowLeft className="size-3.5" /> {t("challenge.all")}
          </Link>
        </Button>
        <ActionButton
          action={toggleSavedChallengeAction}
          args={[challenge.id, !saved]}
          variant={saved ? "secondary" : "outline"}
          size="sm"
          className="gap-1.5"
        >
          <Bookmark className={cn("size-3.5", saved && "fill-current")} />
          {saved ? t("challenge.saved") : t("challenge.save")}
        </ActionButton>
      </div>

      <section className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={cn("border-0", categoryAccent(challenge.category?.slug))}>
              {challenge.category?.name ?? "Challenge"}
            </Badge>
            <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wide">
              {kindLabel[challenge.kind]}
            </Badge>
            {challenge.week_number ? (
              <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                Week {challenge.week_number}
              </span>
            ) : null}
            {!challenge.is_published ? <Badge variant="destructive">Draft</Badge> : null}
          </div>

          <h1 className="mt-5 max-w-3xl font-heading text-[34px] leading-[1.05] font-medium tracking-[-0.045em] sm:text-[48px]">
            {challenge.title}
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">{challenge.description}</p>

          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-border pt-5">
            {[
              { icon: Clock, label: "Time", value: `${challenge.duration_minutes} min` },
              { icon: Compass, label: "Pace", value: difficultyLabel[challenge.difficulty] },
              {
                icon: CalendarDays,
                label: "Window",
                value: challenge.ends_at ? formatDateRange(challenge.starts_at, challenge.ends_at) : `From ${formatDate(challenge.starts_at)}`,
              },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-2">
                <Icon className="size-4 text-muted-foreground" />
                <span>
                  <span className="mr-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">{label}</span>
                  <span className="text-[12.5px] font-medium">{value}</span>
                </span>
              </div>
            ))}
            <span className="ml-auto flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
              <span className={cn("size-1.5 rounded-full", isOpen ? "bg-success" : "bg-muted-foreground")} />
              {isOpen ? t("challenge.open") : t("challenge.closed")}
            </span>
          </div>

          {seasonInfo ? (
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background/60 p-3">
              <Sparkles className="size-4 text-muted-foreground" />
              <p className="min-w-0 flex-1 text-[12px] leading-5 text-muted-foreground">
                <span className="font-medium text-foreground">{seasonInfo.name}</span>
                {season?.objective ? ` · ${season.objective}` : null}
              </p>
              {challenge.kind === "weekly" ? (
                <span className="font-mono text-[10px] text-muted-foreground">
                  Week {challenge.week_number} of {missions.length || 4}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.65fr_1fr]">
        <div className="space-y-6">
          <section className="surface p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">{t("challenge.mission")}</p>
                <h2 className="mt-1.5 font-heading text-[19px] font-medium tracking-[-0.025em]">{t("challenge.how")}</h2>
              </div>
              {status === "completed" ? (
                <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-success/25 bg-success/5 px-3 text-[12.5px] font-medium text-success">
                  <Check className="size-4" /> Completed
                </span>
              ) : null}
            </div>
            <div className="prose-editorial mt-5 text-[14px] leading-7">
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="prose-user whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
            <div className="mt-7 border-t border-border pt-6">
              <p className="eyebrow">{t("challenge.yourProgress")}</p>
              <div className="mt-3">
                <ChallengeActions
                  challengeId={challenge.id}
                  slug={challenge.slug}
                  status={status}
                  reflectionHref={viewer ? `#reflection` : "/login?next=" + encodeURIComponent(`/challenges/${challenge.slug}`)}
                />
              </div>
              {!isSupabaseConfigured ? (
                <p className="mt-3 text-[11px] text-muted-foreground">
                  Demo mode — progress buttons show a note instead of saving.
                </p>
              ) : null}
            </div>
          </section>

          {challenge.kind === "monthly" && viewer ? (
            <MonthlyCheckIn
              challenge={challenge}
              checkedDays={checkIns.map((c) => c.day)}
            />
          ) : null}

          {challenge.kind === "weekly" && missions.length ? (
            <section className="surface p-5 sm:p-6">
              <p className="eyebrow">{t("challenge.seasonMap")}</p>
              <h2 className="mt-1.5 font-heading text-[18px] font-medium">Four weeks, one direction</h2>
              <ol className="mt-4 grid gap-2 sm:grid-cols-2">
                {missions.map((mission) => (
                  <li key={mission.id}>
                    <Link
                      href={`/challenges/${mission.slug}`}
                      className={cn(
                        "flex h-full items-center gap-3 rounded-lg border p-3 transition-colors hover:border-foreground/25",
                        mission.id === challenge.id ? "border-brand-line bg-brand-soft" : "border-border"
                      )}
                    >
                      <span className="grid size-7 shrink-0 place-items-center rounded-md border border-border font-mono text-[10px]">
                        {mission.week_number}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium">{mission.title}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">{mission.description}</span>
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <section id="reflection" className="scroll-mt-20 surface p-6 sm:p-7">
            <div className="flex items-center gap-2">
              <PenLine className="size-4 text-muted-foreground" />
              <p className="eyebrow">{t("challenge.reflection")}</p>
            </div>
            <h2 className="mt-1.5 font-heading text-[19px] font-medium tracking-[-0.025em]">{t("challenge.whatHappened")}</h2>
            <p className="mt-1.5 text-[12.5px] leading-5 text-muted-foreground">
              Four prompts, twenty minutes. Private by default — you decide what to share.
            </p>
            <div className="mt-5">
              {viewer ? (
                <ReflectionForm
                  challengeId={challenge.id}
                  seasonId={seasonInfo?.id ?? null}
                  weekNumber={challenge.week_number}
                  challengeTitle={challenge.title}
                  demo={!isSupabaseConfigured}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border p-5">
                  <p className="text-[13px] text-muted-foreground">Sign in to keep a private reflection.</p>
                  <Button asChild size="sm" variant="brand">
                    <Link href={`/login?next=${encodeURIComponent(`/challenges/${challenge.slug}`)}`}>Sign in</Link>
                  </Button>
                </div>
              )}
            </div>
          </section>

          {publicReflections.length ? (
            <section>
              <p className="eyebrow">{t("challenge.shared")}</p>
              <div className="mt-3 space-y-3">
                {publicReflections.map((reflection) => (
                  <article key={reflection.id} className="surface p-5">
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        name={reflection.author?.display_name ?? "Member"}
                        src={reflection.author?.avatar_url ?? null}
                        size="sm"
                      />
                      <div>
                        <p className="text-[12.5px] font-medium">{reflection.author?.display_name ?? "Member"}</p>
                        <p className="font-mono text-[9.5px] text-muted-foreground">
                          @{reflection.author?.username ?? "member"} · {formatDate(reflection.created_at)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-[13px] leading-6 text-foreground/90">{reflection.experience}</p>
                    {reflection.learned ? (
                      <p className="mt-2 border-l-2 border-brand-line pl-3 text-[12px] leading-5 text-muted-foreground">
                        {reflection.learned}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <div className="space-y-5">
          {viewer ? (
            <section className="surface p-5">
              <Composer
                viewer={viewer}
                challengeId={challenge.id}
                placeholder="Tell us how it went — or how it didn't. Both are useful."
                submitLabel="Share progress"
              />
            </section>
          ) : null}

          {posts.length ? (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <p className="eyebrow">{t("challenge.reports")}</p>
                <Link href="/community" className="link-quiet text-[11px]">
                  Open feed
                </Link>
              </div>
              <div className="space-y-3">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} viewer={viewer} />
                ))}
              </div>
            </section>
          ) : (
            <EmptyState
              icon={MessagesSquare}
              title={t("challenge.noReports")}
              description="Be the first to share what this mission actually felt like."
            />
          )}

          <section className="surface p-5">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-muted-foreground" />
              <p className="eyebrow">{t("challenge.duo")}</p>
            </div>
            <h2 className="mt-1.5 font-heading text-[17px] font-medium">{t("challenge.invite")}</h2>
            <p className="mt-1.5 text-[12px] leading-5 text-muted-foreground">
              Same mission, another human. Accountability without the performance.
            </p>
            <div className="mt-4">
              {viewer ? (
                <DuoInviteForm challengeId={challenge.id} />
              ) : (
                <Button asChild size="sm" variant="outline">
                  <Link href="/login?next=/challenges">Sign in to invite someone</Link>
                </Button>
              )}
            </div>
          </section>

          <div className="rounded-xl border border-dashed border-border p-4 text-[11.5px] leading-5 text-muted-foreground">
            <p className="flex items-center gap-1.5 font-medium text-foreground">
              <Lock className="size-3.5" /> No grades, no streak
            </p>
            <p className="mt-1.5">
              Reflections stay private unless you explicitly share them. Doing this badly still counts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
