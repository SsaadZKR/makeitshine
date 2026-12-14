"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Lock, Send } from "lucide-react";
import { useActionState } from "react";

import { saveReflectionAction } from "@/app/actions/challenges";
import { useLanguage } from "@/components/language-provider";
import { SubmitButton } from "@/components/submit-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

type State = { error?: string; message?: string } | null;

export function ReflectionForm({
  challengeId,
  seasonId,
  weekNumber,
  challengeTitle,
  demo = false,
}: {
  challengeId?: string | null;
  seasonId?: string | null;
  weekNumber?: number | null;
  challengeTitle: string;
  demo?: boolean;
}) {
  const [state, formAction] = useActionState<State, FormData>(saveReflectionAction, null);
  const { t } = useLanguage();
  const [isPublic, setIsPublic] = React.useState(false);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="challenge_id" value={challengeId ?? ""} />
      <input type="hidden" name="season_id" value={seasonId ?? ""} />
      <input type="hidden" name="week_number" value={weekNumber ?? ""} />

      <div className="rounded-lg border border-border bg-muted/40 px-4 py-3">
        <p className="text-[12px] font-medium">{challengeTitle}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Reflections are private by default. Specifics help more than summaries.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="experience">{t("reflection.what")}</Label>
        <Textarea
          id="experience"
          name="experience"
          rows={4}
          required
          minLength={3}
          maxLength={3000}
          placeholder="The thing itself — where you went, what you did, what it was actually like."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="difficulty">{t("reflection.hard")}</Label>
        <Textarea
          id="difficulty"
          name="difficulty"
          rows={3}
          required
          maxLength={2000}
          placeholder="The resistance, the awkward moment, the part you didn't expect."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="learned">{t("reflection.learned")}</Label>
        <Textarea
          id="learned"
          name="learned"
          rows={3}
          required
          maxLength={2000}
          placeholder="One honest sentence is enough. Keep what you want to remember."
        />
      </div>

      <div className="flex flex-col gap-4 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-2.5 text-[13px]">
          <input
            type="checkbox"
            name="would_repeat"
            defaultChecked
            className="size-4 rounded border-border accent-[var(--brand)]"
          />
          {t("reflection.repeat")}
        </label>
        <div className="flex items-center gap-2.5">
          {isPublic ? <Send className="size-3.5 text-muted-foreground" /> : <Lock className="size-3.5 text-muted-foreground" />}
          <span className="text-[12.5px]">
            {isPublic ? "Share with the community" : "Keep private"}
          </span>
          <Switch
            checked={isPublic}
            onCheckedChange={setIsPublic}
            aria-label="Share reflection with the community"
          />
          <input type="hidden" name="is_public" value={isPublic ? "on" : "off"} />
        </div>
      </div>

      {state?.error ? (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-[12.5px] leading-5 text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" /> {state.error}
        </p>
      ) : null}
      {state?.message ? (
        <p role="status" className="flex items-start gap-2 rounded-lg border border-success/25 bg-success/5 p-3 text-[12.5px] leading-5 text-success">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> {state.message}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-muted-foreground">
          {demo ? "Demo mode — this form will not save." : "You can edit or delete this later."}
        </p>
        <SubmitButton variant="brand" pendingLabel="Saving reflection…">
          {t("reflection.save")}
        </SubmitButton>
      </div>
    </form>
  );
}
