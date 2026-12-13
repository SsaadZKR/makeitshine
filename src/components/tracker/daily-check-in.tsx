"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BookOpen, Check, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { setDailyCheckInAction } from "@/app/actions/check-ins";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { DailyCheckIn, Season } from "@/lib/types";
import { cn, formatDate, todayKey } from "@/lib/utils";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"] as const;

type Row = Pick<DailyCheckIn, "day_number" | "check_date" | "completed" | "note">;

export function DailyCheckInTracker({
  season,
  days,
  checkIns,
}: {
  season: Pick<Season, "id" | "name" | "objective" | "start_date" | "end_date">;
  days: string[];
  checkIns: DailyCheckIn[];
}) {
  const router = useRouter();
  const today = todayKey();
  const todayIndex = days.indexOf(today);
  const todayNumber = todayIndex >= 0 ? todayIndex + 1 : null;
  const [rows, setRows] = React.useState<Record<number, Row>>(() =>
    Object.fromEntries(
      checkIns.map((row) => [
        row.day_number,
        {
          day_number: row.day_number,
          check_date: row.check_date,
          completed: row.completed,
          note: row.note,
        },
      ])
    )
  );
  const [pendingDay, setPendingDay] = React.useState<number | null>(null);
  const [noteDraft, setNoteDraft] = React.useState(() => (todayNumber ? rows[todayNumber]?.note ?? "" : ""));
  const [savingNote, setSavingNote] = React.useState(false);
  const [pending, startTransition] = React.useTransition();

  const completedCount = Object.values(rows).filter((row) => row.completed).length;
  const progress = days.length ? Math.round((completedCount / days.length) * 100) : 0;
  const todayRow = todayNumber ? rows[todayNumber] : undefined;
  const todayChecked = Boolean(todayRow?.completed);
  const todayInSeason = todayNumber !== null;

  function toggle(dayNumber: number) {
    const checkDate = days[dayNumber - 1];
    if (!checkDate) return;
    if (dayNumber > (todayNumber ?? 0)) {
      toast.error("You can only check days that have already happened.");
      return;
    }

    const previous = rows[dayNumber];
    const completed = !previous?.completed;
    const optimistic: Row = {
      day_number: dayNumber,
      check_date: checkDate,
      completed,
      note: completed ? previous?.note ?? null : null,
    };
    setPendingDay(dayNumber);
    setRows((current) => ({ ...current, [dayNumber]: optimistic }));

    startTransition(async () => {
      const result = await setDailyCheckInAction({
        seasonId: season.id,
        dayNumber,
        checkDate,
        completed,
        note: optimistic.note,
      });
      setPendingDay(null);
      if (result.ok) {
        if (result.message) toast.success(result.message);
        router.refresh();
      } else {
        setRows((current) => {
          const next = { ...current };
          if (previous) next[dayNumber] = previous;
          else delete next[dayNumber];
          return next;
        });
        toast.error(result.error);
      }
    });
  }

  function saveNote() {
    if (!todayNumber || !today) return;
    const previous = rows[todayNumber];
    setSavingNote(true);
    startTransition(async () => {
      const result = await setDailyCheckInAction({
        seasonId: season.id,
        dayNumber: todayNumber,
        checkDate: days[todayNumber - 1],
        completed: true,
        note: noteDraft,
      });
      setSavingNote(false);
      if (result.ok) {
        setRows((current) => ({
          ...current,
          [todayNumber]: {
            day_number: todayNumber,
            check_date: days[todayNumber - 1],
            completed: true,
            note: noteDraft.trim() || null,
          },
        }));
        toast.success("Today's note saved.");
        router.refresh();
      } else {
        toast.error(result.error);
        if (previous) setNoteDraft(previous.note ?? "");
      }
    });
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <div className="grid gap-0 lg:grid-cols-[1.3fr_1fr]">
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 font-mono text-[9.5px] font-semibold tracking-[0.14em] uppercase text-brand-foreground">
                <Sparkles className="size-3" /> {todayInSeason ? `Day ${todayNumber}` : "Between seasons"}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {todayInSeason ? formatDate(today, { weekday: "long", day: "numeric", month: "long" }) : formatDate(season.end_date)}
              </span>
            </div>

            <h2 className="mt-5 font-heading text-[28px] leading-[1.1] font-medium tracking-[-0.04em] sm:text-[34px]">
              {todayChecked ? "Today is on the map." : "One day at a time."}
            </h2>
            <p className="mt-3 max-w-lg text-[14px] leading-6 text-muted-foreground">
              {season.objective}
            </p>

            {todayInSeason ? (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button
                  size="lg"
                  variant={todayChecked ? "outline" : "brand"}
                  disabled={pending}
                  onClick={() => toggle(todayNumber as number)}
                >
                  {pendingDay === todayNumber ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Check className="size-4" />
                  )}
                  {todayChecked ? "Undo today" : "Check in today"}
                </Button>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                  {completedCount} of {days.length} days marked
                </span>
              </div>
            ) : (
              <p className="mt-6 text-[13px] leading-6 text-muted-foreground">
                This tracker belongs to <span className="font-medium text-foreground">{season.name}</span>.
                Your marks from this season are below.
              </p>
            )}
          </div>

          <div className="border-t border-border bg-brand-soft/50 p-6 sm:p-8 lg:border-t-0 lg:border-l">
            <div className="flex items-end justify-between gap-4">
              <p className="font-heading text-[34px] leading-none font-medium tracking-[-0.045em]">
                {progress}
                <span className="text-[16px] text-muted-foreground">%</span>
              </p>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {formatDate(season.start_date)} – {formatDate(season.end_date)}
              </span>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-background/80">
              <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-5 border-t border-border/70 pt-4 text-[12px] leading-5 text-muted-foreground">
              No streak to protect. A gap is just a day you didn&apos;t mark — come back whenever you can.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="surface p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Season map</p>
              <h3 className="mt-1.5 font-heading text-[19px] font-medium tracking-[-0.025em]">{season.name}</h3>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {days.length} days
            </span>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-1.5 sm:gap-2">
            {WEEKDAYS.map((label, index) => (
              <span
                key={`${label}-${index}`}
                className="grid place-items-center font-mono text-[9px] tracking-wide text-muted-foreground"
              >
                {label}
              </span>
            ))}
            {days.map((dateKey, index) => {
              const dayNumber = index + 1;
              const row = rows[dayNumber];
              const checked = Boolean(row?.completed);
              const isToday = dayNumber === todayNumber;
              const future = todayNumber === null || dayNumber > todayNumber;
              const busy = pending && pendingDay === dayNumber;

              return (
                <button
                  key={dateKey}
                  type="button"
                  disabled={future || pending}
                  onClick={() => toggle(dayNumber)}
                  title={
                    future
                      ? `${formatDate(dateKey, { weekday: "short", day: "numeric", month: "short" })} — not yet`
                      : checked
                        ? `${formatDate(dateKey, { weekday: "short", day: "numeric", month: "short" })} — done, click to undo`
                        : `${formatDate(dateKey, { weekday: "short", day: "numeric", month: "short" })} — mark as done`
                  }
                  aria-label={`Day ${dayNumber}${checked ? ", checked" : ""}`}
                  aria-pressed={checked}
                  className={cn(
                    "pressable relative grid aspect-square min-h-11 place-items-center rounded-md border text-[11px] font-medium transition-[transform,background-color,border-color,color,opacity] duration-150",
                    future && "cursor-default border-transparent bg-transparent text-muted-foreground/35",
                    !future && !checked && "border-border bg-background hover:border-foreground/30 hover:bg-muted",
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

          <p className="mt-5 text-[11px] leading-5 text-muted-foreground">
            Tap a day when you did it. Missed days stay empty — there is nothing to catch up on.
          </p>
        </section>

        <div className="space-y-4">
          {todayInSeason ? (
            <section className="surface p-5">
              <div className="flex items-center gap-2">
                <BookOpen className="size-3.5 text-muted-foreground" />
                <p className="eyebrow">A note for today</p>
              </div>
              <Textarea
                value={noteDraft}
                onChange={(event) => setNoteDraft(event.target.value)}
                maxLength={280}
                rows={4}
                placeholder="What did you notice? Private unless you share it elsewhere."
                className="mt-3 resize-none"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] text-muted-foreground">{noteDraft.length}/280</span>
                <Button size="sm" variant="outline" disabled={pending} onClick={saveNote}>
                  {savingNote ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                  Save note
                </Button>
              </div>
              <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
                Saving a note also marks today as done.
              </p>
            </section>
          ) : null}

          <section className="rounded-xl border border-dashed border-border bg-card/60 p-5">
            <p className="eyebrow">New around here?</p>
            <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
              The three-minute story explains the whole practice — one theme, four missions, no streak.
            </p>
            <Button asChild variant="ghost" size="sm" className="mt-3 w-full justify-between">
              <Link href="/story">
                Read the quiet minute <ArrowUpRight className="size-3.5" />
              </Link>
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
