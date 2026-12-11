import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Dices,
  Lightbulb,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";

import { toggleThemeVoteAction } from "@/app/actions/explore";
import { ActionButton } from "@/components/action-button";
import { DailyPicker } from "@/components/explore/daily-picker";
import { SuggestionForm, ThemeProposalForm } from "@/components/explore/forms";
import { EmptyState } from "@/components/empty-state";
import { PageHeader, SectionHeading } from "@/components/page-header";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";
import {
  getActiveSeason,
  getCategories,
  getChallenges,
  getLeaderboard,
  getPublicPulse,
  getSuggestions,
  getThemeProposals,
} from "@/lib/data";
import { cn, formatDate } from "@/lib/utils";
import type { LeaderboardKind } from "@/lib/types";

export const dynamic = "force-dynamic";

const boards: { kind: LeaderboardKind; label: string; description: string }[] = [
  { kind: "consistent", label: "Consistent", description: "Weeks active" },
  { kind: "completed", label: "Completed", description: "Challenges finished" },
  { kind: "helpful", label: "Helpful", description: "Helpful reactions received" },
  { kind: "creative", label: "Creative", description: "Works made from scratch" },
];

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ board?: string }>;
}) {
  const params = await searchParams;
  const board = boards.some((b) => b.kind === params.board) ? (params.board as LeaderboardKind) : "consistent";

  const [viewer, dailies, proposals, suggestions, categories, leaderboard, season, pulse] = await Promise.all([
    getViewer(),
    getChallenges({ kind: "daily", limit: 12 }),
    getThemeProposals(),
    getSuggestions(),
    getCategories(),
    getLeaderboard(board, 10),
    getActiveSeason(),
    getPublicPulse(),
  ]);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Explore"
        title="Find a different way in"
        description="A random daily prompt, a leaderboard for effort, and a say in what we practise next month."
        actions={
          season ? (
            <Badge variant="outline" className="gap-1.5 font-mono text-[10px] tracking-wide">
              <span className="size-1.5 rounded-full bg-brand" /> {season.name}
            </Badge>
          ) : null
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <section className="space-y-4">
          <SectionHeading
            title="Random daily challenge"
            description="Small enough to do today. Different every time you ask."
            action={
              <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                <Dices className="size-3.5" /> {dailies.length} prompts
              </span>
            }
          />
          <DailyPicker challenges={dailies} />
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-muted-foreground" />
            <p className="eyebrow">The pulse</p>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {[
              { label: "Members", value: pulse.members },
              { label: "Completions", value: pulse.completions },
              { label: "Shared reflections", value: pulse.reflections },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-border bg-background/60 p-3">
                <p className="font-heading text-[24px] leading-none font-medium tracking-[-0.04em]">{item.value}</p>
                <p className="mt-1.5 font-mono text-[9px] uppercase tracking-wide text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[12px] leading-5 text-muted-foreground">
            Numbers are context, not a scoreboard. The point is what you try.
          </p>
          <Button asChild variant="ghost" size="sm" className="mt-3 w-full justify-between">
            <Link href="/community">See what people are doing <ArrowUpRight className="size-3.5" /></Link>
          </Button>
        </section>
      </div>

      {/* Theme voting */}
      <section>
        <SectionHeading
          title="Vote for next month's theme"
          description="Members propose it, members choose it. One vote per person, changeable any time."
          action={
            <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
              {proposals.length} proposals
            </span>
          }
        />
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {proposals.map((proposal) => (
            <article key={proposal.id} className="flex flex-col rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-heading text-[17px] leading-tight font-medium tracking-[-0.03em]">
                  {proposal.title}
                </h3>
                <Badge variant="outline" className={cn("shrink-0 font-mono text-[9px] uppercase", proposal.status === "open" && "border-brand-line bg-brand-soft")}>
                  {proposal.status}
                </Badge>
              </div>
              <p className="mt-2 flex-1 text-[12.5px] leading-6 text-muted-foreground">{proposal.description}</p>
              <p className="mt-4 font-mono text-[10px] text-muted-foreground">
                Proposed by {proposal.proposer?.display_name ?? "a member"} · {formatDate(proposal.created_at)}
              </p>
              <div className="mt-4 flex items-center gap-2 border-t border-border pt-4">
                <ActionButton
                  action={toggleThemeVoteAction}
                  args={[proposal.id]}
                  variant={proposal.has_voted ? "brand" : "outline"}
                  size="sm"
                  className="gap-1.5"
                >
                  {proposal.has_voted ? <Check className="size-3.5" /> : <Sparkles className="size-3.5" />}
                  {proposal.has_voted ? "Voted" : "Vote"}
                </ActionButton>
                <span className="font-mono text-[11px] text-muted-foreground">{proposal.vote_count} votes</span>
              </div>
            </article>
          ))}
          {!proposals.length ? (
            <div className="lg:col-span-3">
              <EmptyState icon={Sparkles} title="No proposals open" description="Propose the theme for the next season." />
            </div>
          ) : null}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="eyebrow">Suggest a theme</p>
            <h3 className="mt-1.5 font-heading text-[17px] font-medium">What should we work on next?</h3>
            <div className="mt-4">
              {viewer ? <ThemeProposalForm /> : <SignInNote href="/login?next=/explore" />}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="eyebrow">Suggest a challenge</p>
            <h3 className="mt-1.5 font-heading text-[17px] font-medium">One small mission you&apos;d actually do</h3>
            <div className="mt-4">
              {viewer ? <SuggestionForm categories={categories} /> : <SignInNote href="/login?next=/explore" />}
            </div>
          </div>
        </div>
      </section>

      {/* Leaderboard */}
      <section>
        <SectionHeading
          title="Leaderboards"
          description="Recognition for showing up, being useful and making things — not for being best."
        />
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-3">
              {boards.map((item) => (
                <Link
                  key={item.kind}
                  href={`/explore?board=${item.kind}`}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center rounded-full border px-3.5 text-[12px] font-medium transition-colors",
                    board === item.kind
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
              {boards.find((b) => b.kind === board)?.description}
            </p>
            <ol className="mt-3 space-y-1.5">
              {leaderboard.map((entry, index) => (
                <li key={entry.user_id} className="flex items-center gap-3 rounded-lg border border-border/70 px-3 py-2">
                  <span className={cn("w-5 font-mono text-[11px]", index < 3 ? "text-foreground" : "text-muted-foreground")}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <UserAvatar name={entry.display_name} src={entry.avatar_url} size="sm" />
                  <Link href={`/profile/${entry.username}`} className="min-w-0 flex-1 truncate text-[12.5px] font-medium hover:underline">
                    {entry.display_name}
                  </Link>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {entry.value} <span className="hidden sm:inline">{entry.unit}</span>
                  </span>
                </li>
              ))}
              {!leaderboard.length ? <EmptyState icon={Trophy} title="No rankings yet" /> : null}
            </ol>
            <Button asChild variant="ghost" size="sm" className="mt-4 w-full justify-between">
              <Link href="/leaderboard">Full leaderboard <ArrowUpRight className="size-3.5" /></Link>
            </Button>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <Lightbulb className="size-4 text-muted-foreground" />
                <p className="eyebrow">Ideas from members</p>
              </div>
              <ul className="mt-4 space-y-3">
                {suggestions.map((suggestion) => (
                  <li key={suggestion.id} className="border-l-2 border-brand-line pl-3">
                    <p className="text-[12.5px] font-medium">{suggestion.title}</p>
                    <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-muted-foreground">{suggestion.description}</p>
                    <p className="mt-1 font-mono text-[9.5px] uppercase tracking-wide text-muted-foreground">
                      @{suggestion.author?.username ?? "member"} · {suggestion.status}
                    </p>
                  </li>
                ))}
                {!suggestions.length ? (
                  <li className="text-[12px] text-muted-foreground">No ideas submitted yet.</li>
                ) : null}
              </ul>
            </div>
            <div className="rounded-xl border border-dashed border-border p-4">
              <p className="eyebrow">Categories</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/challenges?category=${category.slug}`}
                    className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function SignInNote({ href }: { href: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border p-4">
      <p className="text-[12px] text-muted-foreground">Sign in to send your idea to the team.</p>
      <Button asChild size="sm" variant="outline">
        <Link href={href}>Sign in</Link>
      </Button>
    </div>
  );
}
