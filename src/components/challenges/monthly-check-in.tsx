"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { toggleCheckInAction } from "@/app/actions/challenges";
import { Button } from "@/components/ui/button";
import type { Challenge } from "@/lib/types";
import { cn, eachDayKey, formatDate, parseDateKey, toDateKey, todayKey } from "@/lib/utils";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"] as const;

type MonthBlock = {
  key: string;
  label: string;
  /** Leading blanks so the 1st lands on the right weekday (Mon-start). */
  pad: number;
  days: string[];
};

function buildMonths(start: string, end: string): MonthBlock[] {
  const days = eachDayKey(start, end);
  const groups = new Map<string, string[]>();

  for (const day of days) {
    const date = parseDateKey(day);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const list = groups.get(key) ?? [];
    list.push(day);
    groups.set(key, list);
  }

  return [...groups.entries()].map(([key, monthDays]) => {
    const first = parseDateKey(monthDays[0]);
    // Monday = 0 … Sunday = 6
    const weekday = (first.getDay() + 6) % 7;
    return {
      key,
      label: new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(first),
      pad: weekday,
      days: monthDays,
    };
  });
}

export function MonthlyCheckIn({
  challenge,
  checkedDays,
  compact = false,
}: {
  challenge: Pick<Challenge, "id" | "slug" | "title" | "description" | "starts_at" | "ends_at">;
  checkedDays: string[];
  compact?: boolean;
}) {
  const router = useRouter();
  const [pendingDay, setPendingDay] = React.useState<string | null>(null);
  const [optimistic, setOptimistic] = React.useState<Set<string>>(() => new Set(checkedDays));
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => {
    queueMicrotask(() => setOptimistic(new Set(checkedDays)));
  }, [checkedDays]);

  const start = toDateKey(challenge.starts_at);
  const end = toDateKey(challenge.ends_at ?? challenge.starts_at);
  const today = todayKey();
  const months = React.useMemo(() => buildMonths(start, end), [start, end]);
  const totalDays = eachDayKey(start, end).length;
  const doneCount = [...optimistic].filter((day) => day >= start && day <= end).length;
  const progress = totalDays ? Math.round((doneCount / totalDays) * 100) : 0;
  const todayChecked = optimistic.has(today);
  const todayInRange = today >= start && today <= end;

  const toggle = (day: string) => {
    if (day > today) {
      toast.error("You can only check days that have already happened.");
      return;
    }
    if (day < start || day > end) {
      toast.error("That day is outside this challenge.");
      return;
    }

    const nextChecked = !optimistic.has(day);
    setPendingDay(day);
    setOptimistic((prev) => {
      const copy = new Set(prev);
      if (nextChecked) copy.add(day);
      else copy.delete(day);
      return copy;
    });

    startTransition(async () => {
      const result = await toggleCheckInAction(challenge.id, day, challenge.slug);
      setPendingDay(null);
      if (result.ok) {
        if (result.message) toast.success(result.message);
        router.refresh();
      } else {
        setOptimistic((prev) => {
          const copy = new Set(prev);
          if (nextChecked) copy.delete(day);
          else copy.add(day);
          return copy;
        });
        toast.error(result.error);
      }
    });
  };

  return (
    <section className={cn("rounded-xl border border-border bg-card", compact ? "p-5 sm:p-6" : "p-5 sm:p-7")}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">Monthly check-in</p>
          <h2 className="mt-1.5 font-heading text-[19px] font-medium tracking-[-0.025em]">{challenge.title}</h2>
          {!compact ? (
            <p className="mt-1.5 max-w-xl text-[12.5px] leading-5 text-muted-foreground">{challenge.description}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {todayInRange ? (
            <Button
              type="button"
              size="sm"
              variant={todayChecked ? "outline" : "brand"}
              disabled={pending}
              onClick={() => toggle(today)}
            >
              {pending && pendingDay === today ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              {todayChecked ? "Undo today" : "Check in today"}
            </Button>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <Link href={`/challenges/${challenge.slug}`}>
              Open <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <p className="font-heading text-[28px] leading-none font-medium tracking-[-0.04em]">
            {doneCount}
            <span className="text-[16px] text-muted-foreground"> / {totalDays}</span>
          </p>
          <p className="mt-1.5 font-mono text-[10px] tracking-[0.1em] uppercase text-muted-foreground">
            Days marked · {formatDate(start)} – {formatDate(end)}
          </p>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">{progress}%</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${progress}%` }} />
      </div>

      <div className={cn("mt-6 space-y-6", months.length > 1 && "sm:grid sm:grid-cols-2 sm:gap-6 sm:space-y-0")}>
        {months.map((month) => (
          <div key={month.key}>
            <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-muted-foreground">{month.label}</p>
            <div className="mt-2.5 grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((label, index) => (
                <span
                  key={`${month.key}-${label}-${index}`}
                  className="grid place-items-center font-mono text-[9px] tracking-wide text-muted-foreground"
                >
                  {label}
                </span>
              ))}
              {Array.from({ length: month.pad }).map((_, index) => (
                <span key={`${month.key}-pad-${index}`} aria-hidden />
              ))}
              {month.days.map((day) => {
                const checked = optimistic.has(day);
                const isToday = day === today;
                const future = day > today;
                const dayNumber = Number(day.slice(8, 10));
                const busy = pending && pendingDay === day;

                return (
                  <button
                    key={day}
                    type="button"
                    disabled={future || pending}
                    onClick={() => toggle(day)}
                    title={
                      future
                        ? `${formatDate(day, { weekday: "short", day: "numeric", month: "short" })} — not yet`
                        : checked
                          ? `${formatDate(day, { weekday: "short", day: "numeric", month: "short" })} — done, click to undo`
                          : `${formatDate(day, { weekday: "short", day: "numeric", month: "short" })} — mark as done`
                    }
                    aria-pressed={checked}
                    aria-label={`${formatDate(day, { weekday: "long", day: "numeric", month: "long" })}${checked ? ", checked" : ""}`}
                    className={cn(
                      "relative grid aspect-square min-h-11 place-items-center rounded-md border text-[11px] font-medium transition-colors",
                      future && "cursor-default border-transparent bg-transparent text-muted-foreground/35",
                      !future && !checked && "border-border bg-background text-foreground hover:border-foreground/30 hover:bg-muted",
                      !future && checked && "border-transparent bg-brand text-brand-foreground",
                      isToday && !checked && "ring-2 ring-brand/40 ring-offset-1 ring-offset-card",
                      isToday && checked && "ring-2 ring-brand ring-offset-1 ring-offset-card",
                      busy && "opacity-70"
                    )}
                  >
                    {busy ? <Loader2 className="size-3 animate-spin" /> : checked ? <Check className="size-3.5" /> : dayNumber}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 text-[11px] leading-5 text-muted-foreground">
        Tap a day when you did it. Missed days stay empty — nothing to protect, just a record of showing up.
      </p>
    </section>
  );
}
