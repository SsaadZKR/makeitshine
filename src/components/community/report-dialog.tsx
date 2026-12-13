"use client";

import * as React from "react";
import { useActionState } from "react";
import { Flag } from "lucide-react";

import { reportContentAction, type ComposerState } from "@/app/actions/community";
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
import { Textarea } from "@/components/ui/textarea";

const reasons = [
  "Spam or advertising",
  "Harassment or personal attack",
  "Misleading or harmful content",
  "Something else",
];

export function ReportDialog({
  targetType,
  targetId,
  compact = false,
}: {
  targetType: "post" | "comment" | "user";
  targetId: string;
  compact?: boolean;
}) {
  const [state, formAction] = useActionState<ComposerState, FormData>(reportContentAction, null);
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size={compact ? "icon-xs" : "xs"}
          aria-label="Report this content"
          title="Report"
        >
          <Flag className="size-3.5" />
          {compact ? null : "Report"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Report this {targetType}</DialogTitle>
          <DialogDescription>
            A real moderator reviews every report. No automated takedowns, no drama.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="target_type" value={targetType} />
          <input type="hidden" name="target_id" value={targetId} />
          <div className="space-y-2">
            <Label htmlFor={`reason-${targetId}`}>Reason</Label>
            <select
              id={`reason-${targetId}`}
              name="reason"
              required
              defaultValue=""
              className="h-10 w-full rounded-lg border border-border bg-card px-3 text-[13px] outline-none focus:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option value="" disabled>
                Choose a reason
              </option>
              {reasons.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`details-${targetId}`}>Details (optional)</Label>
            <Textarea
              id={`details-${targetId}`}
              name="details"
              rows={3}
              maxLength={1000}
              placeholder="Anything that would help us understand."
            />
          </div>
          <FormMessage state={state} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton variant="brand" size="sm" pendingLabel="Sending…">
              Send report
            </SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
