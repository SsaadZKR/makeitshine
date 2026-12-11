"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Dices } from "lucide-react";

import { Button } from "@/components/ui/button";
import { categoryAccent, difficultyLabel } from "@/lib/site";
import type { Challenge } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A small daily-challenge roulette — no server state, just a different prompt. */
export function DailyPicker({ challenges }: { challenges: Challenge[] }) {
  const [index, setIndex] = React.useState(0);
  const challenge = challenges[index % Math.max(1, challenges.length)];

  const shuffle = () => {
    if (challenges.length < 2) return;
    setIndex((current) => {
      let next = current;
      while (next === current) next = Math.floor(Math.random() * challenges.length);
      return next;
    });
  };

  if (!challenge) return null;

  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <p className="eyebrow">Daily mini · pick one</p>
        <span className="font-mono text-[10px] text-muted-foreground">
          {index + 1} / {challenges.length}
        </span>
      </div>
      <h3 className="mt-4 font-heading text-[24px] leading-tight font-medium tracking-[-0.03em]">
        {challenge.title}
      </h3>
      <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{challenge.description}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full px-2.5 py-1 text-[10.5px] font-medium", categoryAccent(challenge.category?.slug))}>
          {challenge.category?.name ?? "Challenge"}
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">
          {challenge.duration_minutes} min · {difficultyLabel[challenge.difficulty]}
        </span>
      </div>
      <div className="mt-5 flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={shuffle}>
          <Dices className="size-3.5" /> Another one
        </Button>
        <Button asChild size="sm" variant="brand">
          <Link href={`/challenges/${challenge.slug}`}>
            Open it <ArrowUpRight className="size-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
