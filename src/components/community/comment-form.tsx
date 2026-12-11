"use client";

import { useActionState, useState } from "react";
import { Send } from "lucide-react";

import { addCommentAction, type ComposerState } from "@/app/actions/community";
import { SubmitButton } from "@/components/submit-button";
import { FormMessage } from "@/components/status-select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import type { Viewer } from "@/lib/types";

export function CommentForm({ postId, viewer }: { postId: string; viewer: Viewer | null }) {
  const [state, formAction] = useActionState<ComposerState, FormData>(addCommentAction, null);
  const [body, setBody] = useState("");

  return (
    <form action={formAction} className="rounded-xl border border-border bg-card p-4">
      <input type="hidden" name="post_id" value={postId} />
      <div className="flex gap-3">
        <UserAvatar name={viewer?.profile.display_name ?? "You"} src={viewer?.profile.avatar_url ?? null} size="sm" />
        <div className="min-w-0 flex-1">
          <Label htmlFor="comment-body" className="sr-only">
            Write a comment
          </Label>
          <Textarea
            id="comment-body"
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Add something useful, kind or specific."
            minLength={1}
            maxLength={1000}
            required
            rows={2}
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] text-muted-foreground">Be the person who asks the better question.</span>
            <SubmitButton size="sm" variant="brand" pendingLabel="Posting…">
              <Send className="size-3.5" /> Comment
            </SubmitButton>
          </div>
          <div className="mt-2">
            <FormMessage state={state} />
          </div>
        </div>
      </div>
    </form>
  );
}
