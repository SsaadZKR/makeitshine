import Link from "next/link";
import { ArrowUpRight, Trophy } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { getLeaderboard } from "@/lib/data";
import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import { cn } from "@/lib/utils";
import type { LeaderboardKind } from "@/lib/types";
import { filterChipClass } from "@/components/filter-chip";

export const dynamic = "force-dynamic";

const boards: { kind: LeaderboardKind; label: string }[] = [
  { kind: "consistent", label: "leaderboard.consistent" },
  { kind: "completed", label: "leaderboard.completed" },
  { kind: "helpful", label: "leaderboard.helpful" },
  { kind: "creative", label: "leaderboard.creative" },
];

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ board?: string }>;
}) {
  const params = await searchParams;
  const t = createT(await getLang());
  const board = boards.some((b) => b.kind === params.board) ? (params.board as LeaderboardKind) : "consistent";
  const entries = await getLeaderboard(board, 20);
  const active = boards.find((b) => b.kind === board)!;
  const podium = entries.slice(0, 3);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Leaderboard"
        title={t("leaderboard.title")}
        description={t("leaderboard.subtitle")}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/explore?board=${board}`}>
              {t("nav.explore")} <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
        }
      />

      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
        {boards.map((item) => (
          <Link
            key={item.kind}
            href={`/leaderboard?board=${item.kind}`}
            className={filterChipClass(board === item.kind)}
          >
            {t(item.label)}
          </Link>
        ))}
      </div>

      {podium.length ? (
        <section className="grid gap-3 sm:grid-cols-3">
          {podium.map((entry, index) => (
            <div
              key={entry.user_id}
              className={cn(
                "relative overflow-hidden rounded-xl border bg-card p-5",
                index === 0 ? "border-brand-line bg-brand-soft/60 sm:-translate-y-2" : "border-border"
              )}
            >
              <span className="font-mono text-[48px] leading-none font-semibold tracking-[-0.06em] text-foreground/10">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="-mt-9 flex items-center gap-3">
                <UserAvatar name={entry.display_name} src={entry.avatar_url} size="lg" />
                <div className="min-w-0">
                  <Link href={`/profile/${entry.username}`} className="block truncate text-[13.5px] font-medium hover:underline">
                    {entry.display_name}
                  </Link>
                  <p className="font-mono text-[10px] text-muted-foreground">@{entry.username}</p>
                </div>
              </div>
              <p className="mt-4 flex items-baseline gap-1.5">
                <span className="font-heading text-[24px] font-medium tracking-[-0.04em]">{entry.value}</span>
                <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{entry.unit}</span>
              </p>
              {index === 0 ? (
                <Trophy className="absolute top-4 right-4 size-4 text-muted-foreground" />
              ) : null}
            </div>
          ))}
        </section>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="font-heading text-[17px] font-medium">{t(active.label)}</h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{entries.length} members</span>
        </div>
        {entries.length ? (
          <ol className="divide-y divide-border">
            {entries.map((entry, index) => (
              <li key={entry.user_id} className="flex items-center gap-3 px-5 py-3">
                <span className="w-6 font-mono text-[11px] text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                <UserAvatar name={entry.display_name} src={entry.avatar_url} size="sm" />
                <Link href={`/profile/${entry.username}`} className="min-w-0 flex-1 truncate text-[13px] font-medium hover:underline">
                  {entry.display_name}
                </Link>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {entry.value} <span className="hidden sm:inline">{entry.unit}</span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <div className="p-5">
            <EmptyState icon={Trophy} title="This board is empty" description="Rankings appear as members complete missions." />
          </div>
        )}
      </section>
    </div>
  );
}
