"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowLeft, ArrowRight, Clock, Pencil, Plus, Trash2, X } from "lucide-react";

import {
  createTimeBlockAction,
  deleteTimeBlockAction,
  updateTimeBlockAction,
  type TimeFormState,
} from "@/app/actions/time";
import { ActionButton } from "@/components/action-button";
import { EmptyState } from "@/components/empty-state";
import { useLanguage } from "@/components/language-provider";
import { SubmitButton } from "@/components/submit-button";
import { FormMessage } from "@/components/status-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TimeBlock } from "@/lib/types";
import { formatDate, parseDateKey, toDateKey, todayKey } from "@/lib/utils";

const field =
  "h-10 w-full rounded-lg border border-border bg-card px-3 text-[13px] outline-none placeholder:text-muted-foreground focus:border-foreground/30";

function shiftDate(key: string, days: number) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function minutesBetween(start: string, end: string) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
}

function formatMinutes(value: number) {
  if (value < 60) return `${value}m`;
  const hours = Math.floor(value / 60);
  const mins = value % 60;
  return mins ? `${hours}h ${mins}m` : `${hours}h`;
}

function BlockForm({
  action,
  dateKey,
  block,
  onDone,
}: {
  action: (_prev: TimeFormState, formData: FormData) => Promise<TimeFormState>;
  dateKey: string;
  block?: TimeBlock;
  onDone?: () => void;
}) {
  const [state, formAction] = useActionState<TimeFormState, FormData>(action, null);
  const { t } = useLanguage();

  return (
    <form action={formAction} className="space-y-3">
      {block ? <input type="hidden" name="id" value={block.id} /> : null}
      <input type="hidden" name="block_date" value={dateKey} />
      <div className="space-y-1.5">
        <Label className="text-[12px]">{t("time.what")}</Label>
        <Input name="title" required minLength={2} maxLength={120} defaultValue={block?.title ?? ""} placeholder="e.g. Fajr, deep work, walk" className={field} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`start-${block?.id ?? "new"}`} className="text-[12px]">{t("time.from")}</Label>
          <Input id={`start-${block?.id ?? "new"}`} type="time" name="start_time" required defaultValue={block?.start_time ?? "09:00"} className={field} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`end-${block?.id ?? "new"}`} className="text-[12px]">{t("time.to")}</Label>
          <Input id={`end-${block?.id ?? "new"}`} type="time" name="end_time" required defaultValue={block?.end_time ?? "10:00"} className={field} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label className="text-[12px]">{t("time.note")}</Label>
        <Textarea name="note" rows={2} maxLength={280} defaultValue={block?.note ?? ""} placeholder="One line to help your future self." className="min-h-16 text-[13px]" />
      </div>
      <FormMessage state={state} />
      <div className="flex items-center gap-2">
        <SubmitButton size="sm" variant="brand" pendingLabel="Saving…">
          {block ? t("time.saveChanges") : t("common.add")}
        </SubmitButton>
        {onDone ? (
          <Button type="button" size="sm" variant="ghost" onClick={onDone} className="gap-1.5">
            <X className="size-3.5" /> Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function BlockRow({ block, dateKey, demo }: { block: TimeBlock; dateKey: string; demo: boolean }) {
  const { t } = useLanguage();
  const [editing, setEditing] = React.useState(false);
  const minutes = minutesBetween(block.start_time, block.end_time);

  if (editing) {
    return (
      <li className="surface p-4">
        <BlockForm action={updateTimeBlockAction} dateKey={dateKey} block={block} onDone={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className="surface flex flex-wrap items-center gap-3 p-4">
      <span className="w-[104px] shrink-0 font-mono text-[12px] text-muted-foreground">
        {block.start_time}–{block.end_time}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">{block.title}</p>
        {block.note ? <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{block.note}</p> : null}
      </div>
      <Badge variant="outline" className="font-mono text-[10px]">{formatMinutes(minutes)}</Badge>
      <div className="flex items-center gap-1">
        <Button type="button" variant="ghost" size="icon-xs" aria-label={t("time.edit")} onClick={() => setEditing(true)}>
          <Pencil className="size-3.5" />
        </Button>
        <ActionButton
          action={deleteTimeBlockAction}
          args={[block.id]}
          confirm={`Remove "${block.title}" from this day?`}
          variant="ghost"
          size="icon-xs"
          aria-label={t("time.delete")}
        >
          <Trash2 className="size-3.5" />
        </ActionButton>
      </div>
      {demo ? <span className="w-full font-mono text-[9.5px] text-muted-foreground">Demo — changes are not saved</span> : null}
    </li>
  );
}

export function DayPlanner({
  dateKey,
  blocks,
  demo,
}: {
  dateKey: string;
  blocks: TimeBlock[];
  demo: boolean;
}) {
  const { t } = useLanguage();
  const total = blocks.reduce((sum, block) => sum + minutesBetween(block.start_time, block.end_time), 0);
  const isToday = dateKey === todayKey();

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="icon-sm">
            <Link href={`/time?date=${shiftDate(dateKey, -1)}`} aria-label="Previous day">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div className="min-w-[150px] text-center">
            <p className="text-[13.5px] font-medium">
              {formatDate(parseDateKey(dateKey), { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <p className="font-mono text-[9.5px] uppercase tracking-wide text-muted-foreground">
              {isToday ? t("common.today") : dateKey}
            </p>
          </div>
          <Button asChild variant="outline" size="icon-sm">
            <Link href={`/time?date=${shiftDate(dateKey, 1)}`} aria-label="Next day">
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          {!isToday ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/time">{t("common.today")}</Link>
            </Button>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <Clock className="size-4 text-muted-foreground" />
          <span className="font-mono text-[11px] text-muted-foreground">
            {formatMinutes(total)} {t("time.planned")}
          </span>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section>
          <p className="eyebrow">{t("time.plan")}</p>
          <ul className="mt-3 space-y-2">
            {blocks.map((block) => (
              <BlockRow key={block.id} block={block} dateKey={dateKey} demo={demo} />
            ))}
          </ul>
          {!blocks.length ? (
            <EmptyState
              icon={Clock}
              title={`${t("time.blank")} ${dateKey}`}
              description="Add one block — even a small one. A day with one anchor is easier to steer."
            />
          ) : null}
        </section>

        <section className="surface h-fit p-5">
          <div className="flex items-center gap-2">
            <Plus className="size-4 text-muted-foreground" />
            <p className="eyebrow">{t("time.add")}</p>
          </div>
          <h2 className="mt-1.5 font-heading text-[18px] font-medium tracking-[-0.025em]">{t("time.makeRoom")}</h2>
          <p className="mt-1 text-[12px] leading-5 text-muted-foreground">{t("time.body")}</p>
          <div className="mt-5">
            <BlockForm action={createTimeBlockAction} dateKey={dateKey} />
          </div>
        </section>
      </div>
    </div>
  );
}
