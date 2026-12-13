"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";

import {
  saveAnnouncementAction,
  saveCategoryAction,
  saveChallengeAction,
  saveSeasonAction,
  type AdminFormState,
} from "@/app/actions/admin";
import { SubmitButton } from "@/components/submit-button";
import { FormMessage } from "@/components/status-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Announcement, Category, Challenge, Season } from "@/lib/types";

const field =
  "h-10 w-full rounded-lg border border-border bg-card px-3 text-[13px] outline-none placeholder:text-muted-foreground focus:border-foreground/30";
const textarea = "min-h-20 w-full rounded-lg border border-border bg-card px-3 py-2.5 text-[13px] leading-6 outline-none placeholder:text-muted-foreground focus:border-foreground/30";

function localInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function dateInput(value: string | null | undefined) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

function DialogForm({
  title,
  description,
  trigger,
  children,
}: {
  title: string;
  description: string;
  trigger: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus className="size-3.5" /> {trigger}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-[12px]">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function SeasonDialog({ season }: { season?: Season }) {
  const [state, action] = useActionState<AdminFormState, FormData>(saveSeasonAction, null);
  return (
    <DialogForm
      title={season ? "Edit season" : "New season"}
      description="One theme for the month, with a clear objective."
      trigger={season ? "Edit" : "New season"}
    >
      <form action={action} className="space-y-3">
        {season ? <input type="hidden" name="id" value={season.id} /> : null}
        <Field label="Name" htmlFor="season-name">
          <input id="season-name" name="name" required minLength={3} maxLength={80} defaultValue={season?.name ?? ""} className={field} placeholder="BREAK YOUR ROUTINE" />
        </Field>
        <Field label="Description" htmlFor="season-description">
          <textarea id="season-description" name="description" required minLength={10} defaultValue={season?.description ?? ""} className={textarea} />
        </Field>
        <Field label="Objective" htmlFor="season-objective">
          <input id="season-objective" name="objective" required minLength={5} maxLength={400} defaultValue={season?.objective ?? ""} className={field} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Start" htmlFor="season-start_date">
            <input id="season-start_date" type="date" name="start_date" required defaultValue={dateInput(season?.start_date)} className={field} />
          </Field>
          <Field label="End" htmlFor="season-end_date">
            <input id="season-end_date" type="date" name="end_date" required defaultValue={dateInput(season?.end_date)} className={field} />
          </Field>
          <Field label="Status" htmlFor="season-status">
            <select id="season-status" name="status" defaultValue={season?.status ?? "upcoming"} className={field}>
              <option value="upcoming">Upcoming</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
          </Field>
        </div>
        <FormMessage state={state} />
        <div className="flex justify-end pt-2">
          <SubmitButton size="sm" variant="brand" pendingLabel="Saving…">Save season</SubmitButton>
        </div>
      </form>
    </DialogForm>
  );
}

export function ChallengeDialog({
  challenge,
  seasons,
  categories,
}: {
  challenge?: Challenge;
  seasons: Season[];
  categories: Category[];
}) {
  const [state, action] = useActionState<AdminFormState, FormData>(saveChallengeAction, null);
  return (
    <DialogForm
      title={challenge ? "Edit challenge" : "New challenge"}
      description="Monthly arc, weekly mission, daily mini or standalone experiment."
      trigger={challenge ? "Edit" : "New challenge"}
    >
      <form action={action} className="space-y-3">
        {challenge ? <input type="hidden" name="id" value={challenge.id} /> : null}
        <Field label="Title" htmlFor="challenge-title">
          <input id="challenge-title" name="title" required minLength={3} maxLength={120} defaultValue={challenge?.title ?? ""} className={field} />
        </Field>
        <Field label="Description" htmlFor="challenge-description">
          <textarea id="challenge-description" name="description" required minLength={10} defaultValue={challenge?.description ?? ""} className={textarea} />
        </Field>
        <Field label="Instructions (one idea per paragraph)" htmlFor="challenge-instructions">
          <textarea id="challenge-instructions" name="instructions" required minLength={10} rows={6} defaultValue={challenge?.instructions ?? ""} className={textarea} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Kind" htmlFor="challenge-kind">
            <select id="challenge-kind" name="kind" defaultValue={challenge?.kind ?? "weekly"} className={field}>
              <option value="monthly">Monthly challenge</option>
              <option value="weekly">Weekly mission</option>
              <option value="daily">Daily mini</option>
              <option value="standalone">Standalone</option>
            </select>
          </Field>
          <Field label="Category" htmlFor="challenge-category_id">
            <select id="challenge-category_id" name="category_id" required defaultValue={challenge?.category_id ?? ""} className={field}>
              <option value="" disabled>Pick one</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Season (optional)" htmlFor="challenge-season_id">
            <select id="challenge-season_id" name="season_id" defaultValue={challenge?.season_id ?? ""} className={field}>
              <option value="">No season</option>
              {seasons.map((season) => <option key={season.id} value={season.id}>{season.name}</option>)}
            </select>
          </Field>
          <Field label="Difficulty" htmlFor="challenge-difficulty">
            <select id="challenge-difficulty" name="difficulty" defaultValue={challenge?.difficulty ?? "balanced"} className={field}>
              <option value="gentle">Gentle</option>
              <option value="balanced">Balanced</option>
              <option value="stretch">A stretch</option>
            </select>
          </Field>
          <Field label="Duration (minutes)" htmlFor="challenge-duration_minutes">
            <input id="challenge-duration_minutes" type="number" name="duration_minutes" min={1} max={10080} required defaultValue={challenge?.duration_minutes ?? 30} className={field} />
          </Field>
          <Field label="Week number (weekly only)" htmlFor="challenge-week_number">
            <input id="challenge-week_number" type="number" name="week_number" min={1} max={5} defaultValue={challenge?.week_number ?? ""} className={field} />
          </Field>
          <Field label="Starts" htmlFor="challenge-starts_at">
            <input id="challenge-starts_at" type="datetime-local" name="starts_at" required defaultValue={localInput(challenge?.starts_at)} className={field} />
          </Field>
          <Field label="Ends (optional)" htmlFor="challenge-ends_at">
            <input id="challenge-ends_at" type="datetime-local" name="ends_at" defaultValue={localInput(challenge?.ends_at)} className={field} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-[12.5px]">
          <input type="checkbox" name="is_published" defaultChecked={challenge?.is_published ?? false} className="size-4 accent-[var(--brand)]" />
          Published and visible to members
        </label>
        <FormMessage state={state} />
        <div className="flex justify-end pt-2">
          <SubmitButton size="sm" variant="brand" pendingLabel="Saving…">Save challenge</SubmitButton>
        </div>
      </form>
    </DialogForm>
  );
}

export function CategoryDialog() {
  const [state, action] = useActionState<AdminFormState, FormData>(saveCategoryAction, null);
  return (
    <DialogForm title="Add category" description="A new area for challenges to live in." trigger="New category">
      <form action={action} className="space-y-3">
        <Field label="Name" htmlFor="category-name">
          <input id="category-name" name="name" required minLength={2} maxLength={50} className={field} />
        </Field>
        <Field label="Description" htmlFor="category-description">
          <input id="category-description" name="description" maxLength={200} className={field} />
        </Field>
        <FormMessage state={state} />
        <div className="flex justify-end pt-2">
          <SubmitButton size="sm" variant="brand" pendingLabel="Saving…">Add category</SubmitButton>
        </div>
      </form>
    </DialogForm>
  );
}

export function AnnouncementDialog({ announcement }: { announcement?: Announcement }) {
  const [state, action] = useActionState<AdminFormState, FormData>(saveAnnouncementAction, null);
  return (
    <DialogForm
      title={announcement ? "Edit announcement" : "New announcement"}
      description="A short note for members."
      trigger={announcement ? "Edit" : "New announcement"}
    >
      <form action={action} className="space-y-3">
        {announcement ? <input type="hidden" name="id" value={announcement.id} /> : null}
        <Field label="Title" htmlFor="announcement-title">
          <input id="announcement-title" name="title" required minLength={3} maxLength={120} defaultValue={announcement?.title ?? ""} className={field} />
        </Field>
        <Field label="Message" htmlFor="announcement-body">
          <textarea id="announcement-body" name="body" required minLength={3} maxLength={2000} defaultValue={announcement?.body ?? ""} className={textarea} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Kind" htmlFor="announcement-kind">
            <select id="announcement-kind" name="kind" defaultValue={announcement?.kind ?? "update"} className={field}>
              <option value="update">Update</option>
              <option value="event">Event</option>
              <option value="note">Note</option>
            </select>
          </Field>
          <label className="flex items-end gap-2 pb-2 text-[12.5px]">
            <input type="checkbox" name="is_published" defaultChecked={announcement?.is_published ?? true} className="size-4 accent-[var(--brand)]" />
            Published
          </label>
        </div>
        <FormMessage state={state} />
        <div className="flex justify-end pt-2">
          <SubmitButton size="sm" variant="brand" pendingLabel="Saving…">Save</SubmitButton>
        </div>
      </form>
    </DialogForm>
  );
}
