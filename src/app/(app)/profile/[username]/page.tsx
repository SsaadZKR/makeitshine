import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Award,
  CalendarDays,
  Check,
  Compass,
  Lock,
  PenLine,
  Settings,
  Sparkles,
} from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { SectionHeading } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";
import { getProfileBundle, getProfileByUsername } from "@/lib/data";
import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import { categoryAccent } from "@/lib/site";
import { cn, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  return { title: profile ? profile.display_name : "Profile" };
}

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const t = createT(await getLang());
  const profile = await getProfileByUsername(username);
  if (!profile) notFound();

  const [viewer, bundle] = await Promise.all([getViewer(), getProfileBundle(profile)]);
  const isSelf = viewer?.id === profile.id;
  const { achievements, completed, inProgress, reflections, stats } = bundle;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <UserAvatar name={profile.display_name} src={profile.avatar_url} size="lg" className="size-16 text-lg sm:size-20" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-heading text-[26px] leading-tight font-medium tracking-[-0.04em] sm:text-[32px]">
                    {profile.display_name}
                  </h1>
                  {profile.role !== "user" ? (
                    <Badge variant="outline" className="font-mono text-[9px] uppercase tracking-wide">
                      {profile.role}
                    </Badge>
                  ) : null}
                  {!profile.is_public ? (
                    <Badge variant="outline" className="gap-1 font-mono text-[9px] uppercase tracking-wide">
                      <Lock className="size-2.5" /> Private
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">@{profile.username}</p>
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  Here since {formatDate(profile.created_at, { month: "long", year: "numeric" })}
                </p>
              </div>
            </div>
            {isSelf ? (
              <Button asChild variant="outline" size="sm" className="gap-1.5">
                <Link href="/settings">
                  <Settings className="size-3.5" /> {t("profile.edit")}
                </Link>
              </Button>
            ) : null}
          </div>
          {profile.bio ? (
            <p className="mt-5 max-w-2xl text-[14px] leading-7 text-foreground/85">{profile.bio}</p>
          ) : isSelf ? (
            <p className="mt-5 text-[13px] text-muted-foreground">
              No bio yet. <Link href="/settings" className="underline underline-offset-4">Add one</Link>.
            </p>
          ) : null}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Completed" value={stats.completed} hint="Missions finished" icon={<Check className="size-4" />} />
        <StatCard label={t("profile.weeksActive")} value={stats.weeksActive} hint="Different days with a finish" icon={<CalendarDays className="size-4" />} />
        <StatCard label={t("profile.experiences")} value={stats.experiences} hint="New things tried" icon={<Compass className="size-4" />} />
        <StatCard label={t("profile.inProgress")} value={stats.inProgress} hint="Open loops" icon={<Sparkles className="size-4" />} />
      </section>

      {!isSelf && (!profile.is_public || !profile.show_activity) ? (
        <div className="rounded-xl border border-dashed border-border p-5 text-[12.5px] leading-6 text-muted-foreground">
          This member keeps their activity private. The bio and achievements above are all you can see —
          which is a perfectly reasonable choice.
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section>
            <SectionHeading
              title={t("profile.completed")}
              description={isSelf ? "Everything you've finished so far." : "What this member has finished."}
            />
            <div className="mt-3 space-y-2">
              {completed.map((participation) => (
                <Link
                  key={participation.id}
                  href={`/challenges/${participation.challenge.slug}`}
                  className="flex items-center gap-3 rounded-lg border border-border bg-card p-3.5 transition-colors hover:border-foreground/25"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-success/10 text-success">
                    <Check className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-medium">{participation.challenge.title}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {participation.challenge.category?.name ?? "Challenge"} · {participation.completed_at ? formatDate(participation.completed_at) : ""}
                    </span>
                  </span>
                  <ArrowLink />
                </Link>
              ))}
              {!completed.length ? (
                <EmptyState icon={Check} title="Nothing completed yet" description="Everyone starts with one small thing." />
              ) : null}
            </div>
          </section>

          {inProgress.length ? (
            <section>
              <SectionHeading title={t("profile.doing")} description="Open loops, gently held." />
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {inProgress.map((participation) => (
                  <Link
                    key={participation.id}
                    href={`/challenges/${participation.challenge.slug}`}
                    className={cn(
                      "rounded-lg border border-border bg-card p-3.5 transition-colors hover:border-foreground/25"
                    )}
                  >
                    <span className={cn("inline-block rounded-full px-2 py-0.5 text-[10px] font-medium", categoryAccent(participation.challenge.category?.slug))}>
                      {participation.challenge.category?.name ?? "Challenge"}
                    </span>
                    <p className="mt-2 truncate text-[12.5px] font-medium">{participation.challenge.title}</p>
                    <p className="font-mono text-[9.5px] uppercase tracking-wide text-muted-foreground">{t("profile.inProgress")}</p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <section>
            <SectionHeading
              title={t("profile.reflections")}
              description={isSelf ? t("profile.reflections") : t("common.shared")}
            />
            <div className="mt-3 space-y-3">
              {reflections.map((reflection) => (
                <article key={reflection.id} className="surface p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13px] font-medium">{reflection.challenge?.title ?? "Weekly reflection"}</p>
                    {!reflection.is_public ? (
                      <Badge variant="outline" className="gap-1 font-mono text-[9px] uppercase">
                        <Lock className="size-2.5" /> Private
                      </Badge>
                    ) : null}
                    <span className="ml-auto font-mono text-[9.5px] text-muted-foreground">
                      {formatDate(reflection.created_at)}
                    </span>
                  </div>
                  <p className="mt-3 text-[13px] leading-6 text-foreground/90">{reflection.experience}</p>
                  {reflection.learned ? (
                    <p className="mt-3 border-l-2 border-brand-line pl-3 text-[12px] leading-5 text-muted-foreground">
                      {reflection.learned}
                    </p>
                  ) : null}
                </article>
              ))}
              {!reflections.length ? (
                <EmptyState icon={PenLine} title="No reflections to show" description="Reflection is private by default, so this may be completely normal." />
              ) : null}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="surface p-5">
            <div className="flex items-center gap-2">
              <Award className="size-4 text-muted-foreground" />
              <p className="eyebrow">{t("profile.achievements")}</p>
            </div>
            <div className="mt-4 space-y-2.5">
              {achievements.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-foreground">
                    <Award className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium">{item.achievement.name}</p>
                    <p className="text-[11px] leading-5 text-muted-foreground">{item.achievement.description}</p>
                    <p className="font-mono text-[9px] text-muted-foreground">Earned {formatDate(item.earned_at)}</p>
                  </div>
                </div>
              ))}
              {!achievements.length ? (
                <p className="text-[12px] leading-5 text-muted-foreground">No achievements yet. The first one comes after the first completed mission.</p>
              ) : null}
            </div>
          </section>

          {isSelf ? (
            <section className="rounded-xl border border-dashed border-border p-5">
              <p className="eyebrow">{t("profile.settings")}</p>
              <p className="mt-2 text-[12.5px] leading-6 text-muted-foreground">
                Change your name, bio, photo and who can see your activity.
              </p>
              <Button asChild variant="brand" size="sm" className="mt-4 w-full">
                <Link href="/settings">{t("profile.openSettings")}</Link>
              </Button>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ArrowLink() {
  return <span className="font-mono text-[11px] text-muted-foreground">↗</span>;
}
