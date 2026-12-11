import Link from "next/link";
import { ArrowRight, MessagesSquare, Sparkles } from "lucide-react";

import { Composer } from "@/components/community/composer";
import { PostCard } from "@/components/community/post-card";
import { EmptyState } from "@/components/empty-state";
import { PageHeader, SectionHeading } from "@/components/page-header";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";
import { getAnnouncements, getChallenges, getCurrentWeek, getFeed, getLeaderboard } from "@/lib/data";
import { cn, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ challenge?: string }>;
}) {
  const params = await searchParams;
  const [viewer, posts, challenges, announcements, helpful, current] = await Promise.all([
    getViewer(),
    getFeed({ limit: 30, challengeId: params.challenge || undefined }),
    getChallenges({ limit: 40 }),
    getAnnouncements(),
    getLeaderboard("helpful", 5),
    getCurrentWeek(),
  ]);

  const activeChallenge = challenges.find((c) => c.id === params.challenge);
  const hrefFor = (id?: string) => (id ? `/community?challenge=${id}` : "/community");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="The community"
        title="Work in progress"
        description="The feed is for what you actually did, what was hard, and what you'd do differently. Not a highlight reel."
        actions={
          current.challenge ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/challenges/${current.challenge.slug}`}>
                <Sparkles className="size-3.5" /> This week&apos;s mission
              </Link>
            </Button>
          ) : null
        }
      />

      {viewer ? (
        <Composer
          viewer={viewer}
          challenges={challenges.map((c) => ({ id: c.id, title: c.title }))}
          challengeId={params.challenge ?? ""}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border p-5">
          <p className="text-[13px] text-muted-foreground">Sign in to share your progress and react to others.</p>
          <Button asChild size="sm" variant="brand">
            <Link href="/login?next=/community">Sign in</Link>
          </Button>
        </div>
      )}

      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
        <Link
          href={hrefFor()}
          className={cn(
            "inline-flex h-8 shrink-0 items-center rounded-full border px-3.5 text-[12px] font-medium transition-colors",
            !params.challenge
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
          )}
        >
          Everything
        </Link>
        {current.missions.map((mission) => (
          <Link
            key={mission.id}
            href={hrefFor(mission.id)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center rounded-full border px-3.5 text-[12px] font-medium transition-colors",
              params.challenge === mission.id
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
            )}
          >
            W{mission.week_number} · {mission.title}
          </Link>
        ))}
        {activeChallenge && !current.missions.some((m) => m.id === activeChallenge.id) ? (
          <Link
            href={hrefFor(activeChallenge.id)}
            className="inline-flex h-8 shrink-0 items-center rounded-full border border-foreground bg-foreground px-3.5 text-[12px] font-medium text-background"
          >
            {activeChallenge.title}
          </Link>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-muted-foreground">
              {posts.length} {posts.length === 1 ? "update" : "updates"}
              {activeChallenge ? ` for ${activeChallenge.title}` : ""}
            </p>
          </div>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} viewer={viewer} />
          ))}
          {!posts.length ? (
            <EmptyState
              icon={MessagesSquare}
              title="It's quiet here"
              description="No updates match this filter yet. Try another mission, or post the first one."
            />
          ) : null}
        </div>

        <div className="space-y-5">
          <section className="rounded-xl border border-border bg-card p-5">
            <SectionHeading title="Most helpful" description="People whose specifics helped someone else." />
            <ul className="mt-4 space-y-3">
              {helpful.map((entry, index) => (
                <li key={entry.user_id} className="flex items-center gap-3">
                  <span className="w-4 font-mono text-[10px] text-muted-foreground">{index + 1}</span>
                  <Link href={`/profile/${entry.username}`} className="flex min-w-0 flex-1 items-center gap-2.5">
                    <UserAvatar name={entry.display_name} src={entry.avatar_url} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] font-medium">{entry.display_name}</span>
                      <span className="block font-mono text-[10px] text-muted-foreground">{entry.value} {entry.unit}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Button asChild variant="ghost" size="sm" className="mt-4 w-full justify-between">
              <Link href="/leaderboard">
                Full leaderboard <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </section>

          {announcements.length ? (
            <section className="rounded-xl border border-border bg-card p-5">
              <p className="eyebrow">Notes from the team</p>
              <div className="mt-4 space-y-4">
                {announcements.slice(0, 3).map((announcement) => (
                  <div key={announcement.id} className="border-l-2 border-brand-line pl-3">
                    <p className="text-[12.5px] font-medium">{announcement.title}</p>
                    <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">{announcement.body}</p>
                    <p className="mt-1 font-mono text-[9.5px] text-muted-foreground">
                      {formatDate(announcement.published_at ?? announcement.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="rounded-xl border border-dashed border-border p-5">
            <p className="eyebrow">How to share well</p>
            <ul className="mt-3 space-y-2 text-[12px] leading-5 text-muted-foreground">
              <li>· Specifics beat summaries. Name the place, the person, the moment.</li>
              <li>· Difficulties are welcome. They help the next person start.</li>
              <li>· Reactions are for encouragement, not scores.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
