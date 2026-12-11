"use client";

import { useActionState } from "react";
import { UserPlus } from "lucide-react";

import { inviteDuoAction } from "@/app/actions/challenges";
import { SubmitButton } from "@/components/submit-button";
import { FormMessage } from "@/components/status-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type DuoState = { error?: string; message?: string } | null;

export function DuoInviteForm({ challengeId }: { challengeId: string }) {
  const [state, action] = useActionState<DuoState, FormData>(inviteDuoAction, null);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="challenge_id" value={challengeId} />
      <div className="space-y-1.5">
        <Label htmlFor="duo-username">Member username</Label>
        <Input id="duo-username" name="username" required placeholder="e.g. mayachen" className="font-mono text-[12.5px]" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="duo-message">A note (optional)</Label>
        <Input id="duo-message" name="message" maxLength={300} placeholder="Do this one together?" className="text-[12.5px]" />
      </div>
      <FormMessage state={state} />
      <SubmitButton size="sm" variant="outline" pendingLabel="Sending…">
        <UserPlus className="size-3.5" /> Send invite
      </SubmitButton>
    </form>
  );
}
