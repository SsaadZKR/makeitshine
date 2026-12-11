import Link from "next/link";
import { ArrowUpRight, Check, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { categoryAccent, difficultyLabel, kindLabel } from "@/lib/site";
import type { Challenge, ParticipationStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ChallengeCard({
  challenge,
  status,
  className,
  compact = false,
}: {
  challenge: Challenge;
  status?: ParticipationStatus;
  className?: string;
  compact?: boolean;
}) {
  const completed = status === "completed";
  const active = status === "in_progress";

  return (
    <Link
      href={`/challenges/${challenge.slug}`}
      className={cn(
        "group relative flex flex-col rounded-xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-[0_12px_30px_-18px_rgba(23,24,23,0.25)]",
        completed && "bg-card/60",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Badge className={cn("border-0", categoryAccent(challenge.category?.slug))}>
            {challenge.category?.name ?? "Challenge"}
          </Badge>
          {challenge.kind === "weekly" && challenge.week_number ? (
            <span className="font-mono text-[10px] tracking-[0.1em] text-muted-foreground">
              W{challenge.week_number}
            </span>
          ) : null}
        </div>
        {completed ? (
          <span className="flex items-center gap-1 font-mono text-[9.5px] tracking-wide uppercase text-success">
            <Check className="size-3" /> Done
          </span>
        ) : active ? (
          <span className="flex items-center gap-1.5 font-mono text-[9.5px] tracking-wide uppercase text-foreground">
            <span className="size-1.5 rounded-full bg-brand" /> In progress
          </span>
        ) : (
          <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        )}
      </div>

      <h3
        className={cn(
          "mt-3.5 font-heading font-medium tracking-[-0.025em]",
          compact ? "text-[17px] leading-snug" : "text-[20px] leading-tight"
        )}
      >
        {challenge.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-[12.5px] leading-5 text-muted-foreground">
        {challenge.description}
      </p>

      <div className="mt-auto flex items-center gap-3 pt-4 font-mono text-[9.5px] tracking-wide uppercase text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="size-3" /> {challenge.duration_minutes} min
        </span>
        <span>{difficultyLabel[challenge.difficulty]}</span>
        <span className="ml-auto hidden truncate sm:block">{kindLabel[challenge.kind]}</span>
      </div>
    </Link>
  );
}
