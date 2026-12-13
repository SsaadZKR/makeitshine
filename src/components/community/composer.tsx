"use client";

import * as React from "react";
import { useActionState } from "react";
import { ImagePlus, Send } from "lucide-react";

import { createPostAction, type ComposerState } from "@/app/actions/community";
import { SubmitButton } from "@/components/submit-button";
import { FormMessage } from "@/components/status-select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import type { Viewer } from "@/lib/types";

export function Composer({
  viewer,
  challenges = [],
  challengeId = "",
  placeholder = "What did you actually do? Work in progress is welcome here.",
  submitLabel = "Share with the community",
}: {
  viewer: Viewer | null;
  challenges?: { id: string; title: string }[];
  challengeId?: string;
  placeholder?: string;
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState<ComposerState, FormData>(createPostAction, null);
  const [body, setBody] = React.useState("");

  return (
    <form action={formAction} className="surface p-4 sm:p-5">
      <input type="hidden" name="challenge_id" value={challengeId} />
      <div className="flex gap-3">
        <UserAvatar
          name={viewer?.profile.display_name ?? "You"}
          src={viewer?.profile.avatar_url ?? null}
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <Label htmlFor="composer-body" className="sr-only">
            Share an update
          </Label>
          <Textarea
            id="composer-body"
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={placeholder}
            minLength={3}
            maxLength={4000}
            required
            className="min-h-24 resize-y border-0 bg-transparent px-0 py-0 text-[14px] focus-visible:ring-0"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        {challenges.length ? (
          <select
            name="challenge_select"
            aria-label="Attach a challenge (optional)"
            defaultValue={challengeId}
            onChange={(event) => {
              const hidden = event.currentTarget.form?.elements.namedItem("challenge_id");
              if (hidden instanceof HTMLInputElement) hidden.value = event.target.value;
            }}
            className="h-9 max-w-[240px] rounded-lg border border-border bg-background px-2.5 text-[12px] text-muted-foreground outline-none focus:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <option value="">No challenge attached</option>
            {challenges.map((challenge) => (
              <option key={challenge.id} value={challenge.id}>
                {challenge.title}
              </option>
            ))}
          </select>
        ) : null}
        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-2.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
          <ImagePlus className="size-3.5" /> Photo
          <input type="file" name="image" accept="image/*" className="sr-only peer" />
        </label>
        <div className="ml-auto flex items-center gap-3">
          {body.length ? <span className="font-mono text-[10px] text-muted-foreground">{body.length}/4000</span> : null}
          <SubmitButton size="sm" variant="brand" pendingLabel="Sharing…">
            <Send className="size-3.5" /> {submitLabel}
          </SubmitButton>
        </div>
      </div>
      <div className="mt-3">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
