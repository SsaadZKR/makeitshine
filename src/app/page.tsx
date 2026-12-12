import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Compass,
  HeartHandshake,
  MessagesSquare,
  Sparkles,
  Trophy,
} from "lucide-react";

import { MarketingFooter } from "@/components/marketing/footer";
import { MarketingHeader } from "@/components/marketing/header";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getActiveSeason,
  getAnnouncements,
  getCategories,
  getCurrentWeek,
  getFeed,
  getPublicPulse,
} from "@/lib/data";
import { categoryAccent, difficultyLabel } from "@/lib/site";
import { formatDateRange, pluralize } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [season, current, feed, pulse, categories, announcements] = await Promise.all([
    getActiveSeason(),
    getCurrentWeek(),
    getFeed({ limit: 3 }),
    getPublicPulse(),
    getCategories(),
    getAnnouncements(),
  ]);

  const missions = current.missions;
  const announcement = announcements[0];

  return (
    <div className="flex min-h-dvh flex-col">
      <MarketingHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="pointer-events-none absolute inset-0 grid-lines opacity-40 dark:opacity-20" />
          <div className="container-page relative grid gap-14 pb-16 pt-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-10 lg:pb-24 lg:pt-20">
            <div className="animate-fade-up">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1">
                  <span className="size-1.5 rounded-full bg-brand" />
                  <span className="font-mono text-[10px] font-medium tracking-[0.16em] uppercase">
                    {season ? season.name : "A new season is forming"}
                  </span>
                </span>
                {season ? (
                  <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-muted-foreground">
                    {formatDateRange(season.start_date, season.end_date)}
                  </span>
                ) : null}
              </div>

              <h1 className="display-title mt-7 text-[clamp(3.2rem,8.6vw,7.4rem)]">
                Do one thing
                <br />
                your autopilot
                <br />
                <span className="relative inline-block">
                  would never choose.
                  <span className="absolute -bottom-2 left-0 h-[6px] w-[94%] rounded-full bg-brand sm:h-2" />
                </span>
              </h1>

              <p className="mt-8 max-w-[34rem] text-[16px] leading-7 text-muted-foreground sm:text-[17px]">
                A monthly practice for deliberate growth. One challenge, four weekly missions,
                small daily experiments — and people doing them alongside you. No streak to protect.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" variant="brand">
                  <Link href="/register">
                    Start this month <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href={current.challenge ? `/challenges/${current.challenge.slug}` : "/challenges"}>
                    See this week&apos;s mission
                  </Link>
                </Button>
              </div>

              <Link
                href="/story"
                className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                Or try the three-minute story <ArrowRight className="size-3.5" />
              </Link>

              <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
                {[
                  { label: "Members", value: pulse.members },
                  { label: "Missions completed", value: pulse.completions },
                  { label: "Reflections shared", value: pulse.reflections },
                ].map((item) => (
                  <div key={item.label}>
                    <dt className="eyebrow">{item.label}</dt>
                    <dd className="mt-1 font-heading text-2xl font-medium tracking-tight">
                      {item.value.toLocaleString("en-GB")}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Current week card */}
            <div className="relative animate-fade-up lg:pb-2" style={{ animationDelay: "120ms" }}>
              <div className="absolute -top-5 -right-2 hidden rotate-3 rounded-lg border border-border bg-card px-3 py-2 shadow-sm sm:block">
                <p className="font-mono text-[9px] tracking-[0.14em] uppercase text-muted-foreground">
                  Week {current.week} of {current.totalWeeks}
                </p>
                <p className="mt-0.5 text-[12px] font-medium">
                  {current.daysRemaining > 0 ? `${current.daysRemaining} days left` : "Final stretch"}
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_-32px_rgba(23,24,23,0.28)]">
                <div className="flex items-center justify-between border-b border-border bg-brand-soft px-5 py-3">
                  <span className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase">
                    This week&apos;s mission
                  </span>
                  <span className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                    <CalendarDays className="size-3.5" />
                    {current.challenge?.ends_at ? `Closes ${formatDateRange(current.challenge.starts_at, current.challenge.ends_at)}` : "Open now"}
                  </span>
                </div>

                {current.challenge ? (
                  <div className="p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-mono text-[52px] leading-none font-semibold tracking-[-0.06em] text-foreground/90">
                          {String(current.week).padStart(2, "0")}
                        </p>
                        <h2 className="mt-2 font-heading text-[30px] leading-none font-medium tracking-[-0.04em]">
                          {current.challenge.title}
                        </h2>
                      </div>
                      <Badge className={`${categoryAccent(current.challenge.category?.slug)} border-0`}>
                        {current.challenge.category?.name ?? "Mission"}
                      </Badge>
                    </div>

                    <p className="mt-4 text-[14px] leading-6 text-muted-foreground">
                      {current.challenge.description}
                    </p>

                    <div className="mt-6 grid grid-cols-3 divide-x divide-border rounded-lg border border-border bg-background/60">
                      {[
                        { icon: Clock, label: "Time", value: `${current.challenge.duration_minutes} min` },
                        { icon: Compass, label: "Pace", value: difficultyLabel[current.challenge.difficulty] },
                        { icon: Sparkles, label: "Type", value: "Weekly" },
                      ].map((meta) => (
                        <div key={meta.label} className="px-3 py-3 text-center">
                          <meta.icon className="mx-auto size-3.5 text-muted-foreground" />
                          <p className="mt-1.5 font-mono text-[9px] tracking-[0.12em] uppercase text-muted-foreground">
                            {meta.label}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium">{meta.value}</p>
                        </div>
                      ))}
                    </div>

                    <Button asChild className="mt-6 w-full" size="lg">
                      <Link href={`/challenges/${current.challenge.slug}`}>
                        Open the mission <ArrowUpRight className="size-4" />
                      </Link>
                    </Button>

                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {missions.length} weekly missions this season
                      </span>
                      <div className="flex items-center gap-1.5">
                        {Array.from({ length: 4 }).map((_, index) => (
                          <span
                            key={index}
                            className={`h-1 w-5 rounded-full ${
                              index + 1 < current.week
                                ? "bg-foreground/30"
                                : index + 1 === current.week
                                  ? "bg-brand"
                                  : "bg-muted"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-7">
                    <p className="text-muted-foreground">
                      The next season is being written. Join now and you&apos;ll be first to see it.
                    </p>
                    <Button asChild className="mt-5" variant="brand">
                      <Link href="/register">Join Make it shine</Link>
                    </Button>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-border px-4 py-3">
                <div className="flex -space-x-2">
                  {feed.slice(0, 3).map((post) => (
                    <UserAvatar
                      key={post.id}
                      name={post.author.display_name}
                      src={post.author.avatar_url}
                      size="sm"
                      className="ring-2 ring-background"
                    />
                  ))}
                </div>
                <p className="text-[11.5px] leading-5 text-muted-foreground">
                  <span className="font-medium text-foreground">{pluralize(feed.length, "member")}</span> shared work
                  from this week&apos;s mission.
                </p>
              </div>
            </div>
          </div>
        </section>

        {announcement ? (
          <div className="border-b border-border bg-brand-soft/70">
            <div className="container-page flex flex-col gap-2 py-3 text-[12.5px] sm:flex-row sm:items-center">
              <span className="font-mono text-[9px] font-semibold tracking-[0.16em] uppercase text-foreground/60">
                {announcement.kind}
              </span>
              <span className="h-3 w-px bg-foreground/20 max-sm:hidden" />
              <p className="font-medium">{announcement.title}</p>
              <p className="truncate text-muted-foreground sm:ml-1">{announcement.body}</p>
              <Link href="/notifications" className="ml-auto hidden shrink-0 font-medium underline underline-offset-4 sm:block">
                Read
              </Link>
            </div>
          </div>
        ) : null}

        {/* The idea */}
        <section id="how" className="border-b border-border">
          <div className="container-page py-16 lg:py-24">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <p className="eyebrow">The idea</p>
                <h2 className="section-title mt-3 max-w-sm">
                  Not a productivity system. A practice.
                </h2>
              </div>
              <div className="grid gap-8 sm:grid-cols-3">
                {[
                  {
                    n: "01",
                    title: "One theme a month",
                    body: "A single direction — not twenty goals. The theme sets the tone; you choose the size of the step.",
                  },
                  {
                    n: "02",
                    title: "A mission each week",
                    body: "Specific, finite and doable. Fajr, on time, presence, reflection. Twenty minutes counts.",
                  },
                  {
                    n: "03",
                    title: "Honest reflection",
                    body: "Private by default. Share if it helps someone else. Keep what worked, drop what didn't.",
                  },
                ].map((item) => (
                  <div key={item.n} className="border-t border-border pt-4">
                    <p className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground">{item.n}</p>
                    <h3 className="mt-3 font-heading text-[17px] font-medium">{item.title}</h3>
                    <p className="mt-2 text-[13.5px] leading-6 text-muted-foreground">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Season missions */}
        <section className="border-b border-border">
          <div className="container-page py-16 lg:py-20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">This season</p>
                <h2 className="section-title mt-2">
                  {season ? season.name : "Your next month"}
                </h2>
                {season ? (
                  <p className="mt-2 max-w-xl text-[14px] leading-6 text-muted-foreground">
                    {season.objective}
                  </p>
                ) : null}
              </div>
              <Button asChild variant="outline">
                <Link href="/challenges">
                  All challenges <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              {missions.map((mission, index) => {
                const isCurrent = mission.id === current.challenge?.id;
                const isPast = index + 1 < current.week;
                return (
                  <Link
                    key={mission.id}
                    href={`/challenges/${mission.slug}`}
                    className={`group relative flex flex-col rounded-xl border p-5 transition-all hover:-translate-y-0.5 hover:shadow-md ${
                      isCurrent
                        ? "border-foreground/25 bg-card shadow-sm"
                        : "border-border bg-card/60 hover:bg-card"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground">
                        Week {mission.week_number}
                      </span>
                      {isCurrent ? (
                        <Badge className="border-0 bg-brand text-brand-foreground">Now</Badge>
                      ) : isPast ? (
                        <Check className="size-3.5 text-muted-foreground" />
                      ) : (
                        <span className="font-mono text-[10px] text-muted-foreground">Up next</span>
                      )}
                    </div>
                    <h3 className="mt-4 font-heading text-[22px] leading-tight font-medium tracking-[-0.03em]">
                      {mission.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-[13px] leading-6 text-muted-foreground">
                      {mission.description}
                    </p>
                    <div className="mt-auto flex items-center gap-3 pt-5 font-mono text-[10px] tracking-wide uppercase text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="size-3" /> {mission.duration_minutes}m
                      </span>
                      <span className="flex items-center gap-1">
                        <Compass className="size-3" /> {difficultyLabel[mission.difficulty]}
                      </span>
                      <ArrowUpRight className="ml-auto size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                );
              })}
            </div>

            {!missions.length ? (
              <p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                Weekly missions appear as soon as the season is published.
              </p>
            ) : null}
          </div>
        </section>

        {/* Daily minis */}
        <section className="border-b border-border bg-card/50">
          <div className="container-page py-16 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
              <div>
                <p className="eyebrow">Daily minis</p>
                <h2 className="section-title mt-2">Small enough to actually do.</h2>
                <p className="mt-3 max-w-md text-[14px] leading-6 text-muted-foreground">
                  Twelve optional prompts sit alongside the weekly missions. Fifteen minutes on a
                  Tuesday still counts as a month well spent.
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {categories.slice(0, 6).map((category) => (
                    <span
                      key={category.id}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-medium ${categoryAccent(category.slug)}`}
                    >
                      {category.name}
                    </span>
                  ))}
                </div>
                <Button asChild variant="outline" className="mt-7">
                  <Link href="/challenges?kind=daily">
                    Browse the dailies <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ["Morning without a screen", "Personal growth", "30 min"],
                  ["Ask a stranger one question", "Social skills", "15 min"],
                  ["Learn ten words", "Learning", "15 min"],
                  ["Watch the sky", "New experiences", "30 min"],
                ].map(([title, category, time], index) => (
                  <div
                    key={title}
                    className="group flex items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/20"
                  >
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-muted font-mono text-[10px] text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium leading-snug">{title}</p>
                      <p className="mt-1 font-mono text-[9.5px] tracking-[0.1em] uppercase text-muted-foreground">
                        {category} · {time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Community */}
        <section className="border-b border-border">
          <div className="container-page py-16 lg:py-20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">From the community</p>
                <h2 className="section-title mt-2">People doing the thing.</h2>
              </div>
              <Button asChild variant="ghost">
                <Link href="/community">
                  Open the feed <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>

            <div className="mt-8 grid gap-4 lg:grid-cols-3">
              {feed.map((post) => (
                <article key={post.id} className="flex flex-col rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar name={post.author.display_name} src={post.author.avatar_url} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium">{post.author.display_name}</p>
                      <p className="truncate font-mono text-[9.5px] text-muted-foreground">
                        @{post.author.username}
                        {post.challenge ? ` · ${post.challenge.title}` : ""}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 line-clamp-5 whitespace-pre-line text-[13px] leading-6 text-foreground/85">
                    {post.body}
                  </p>
                  <div className="mt-auto flex items-center gap-4 pt-5 font-mono text-[10px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <HeartHandshake className="size-3.5" /> {post.reactions.support + post.reactions.helpful + post.reactions.inspired}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessagesSquare className="size-3.5" /> {post.comment_count}
                    </span>
                    <Link href={`/community/${post.id}`} className="ml-auto flex items-center gap-1 hover:text-foreground">
                      Read <ArrowUpRight className="size-3" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-b border-border">
          <div className="container-page py-16 lg:py-20">
            <div className="relative overflow-hidden rounded-2xl bg-brand px-6 py-12 text-brand-foreground sm:px-12 sm:py-16">
              <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full border-[32px] border-brand-foreground/10" />
              <div className="pointer-events-none absolute -bottom-24 right-24 size-52 rounded-full border-[24px] border-brand-foreground/10" />
              <div className="relative max-w-2xl">
                <p className="font-mono text-[10px] font-semibold tracking-[0.18em] uppercase opacity-70">
                  Next season starts soon
                </p>
                <h2 className="display-title mt-4 text-[clamp(2.4rem,6vw,4.4rem)]">
                  Your next month doesn&apos;t have to look like this one.
                </h2>
                <p className="mt-5 max-w-lg text-[15px] leading-6 opacity-80">
                  Join free, pick one mission, and see what happens. You can be private, quiet and
                  still very much part of it.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button asChild size="lg" className="bg-brand-foreground text-brand hover:bg-brand-foreground/90">
                    <Link href="/register">Create your account</Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-brand-foreground/25 bg-transparent text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground"
                  >
                    <Link href="/challenges">Look around first</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tiny feature strip */}
        <section>
          <div className="container-page grid gap-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BookOpen, title: "A real practice", body: "Monthly themes, weekly missions, daily minis." },
              { icon: Trophy, title: "Quiet progress", body: "Private reflections and a leaderboard for effort." },
              { icon: MessagesSquare, title: "Honest company", body: "A feed for work in progress, not highlights." },
              { icon: HeartHandshake, title: "Human moderation", body: "Clear rules, real people, no engagement traps." },
            ].map((feature) => (
              <div key={feature.title} className="flex gap-3">
                <feature.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-[13px] font-medium">{feature.title}</p>
                  <p className="mt-1 text-[12px] leading-5 text-muted-foreground">{feature.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
