"use client";

import { useActionState, useState } from "react";
import { Trash2 } from "lucide-react";

import { removeAvatarAction, updateProfileAction, type ProfileState } from "@/app/actions/profile";
import { ActionButton } from "@/components/action-button";
import { SubmitButton } from "@/components/submit-button";
import { FormMessage } from "@/components/status-select";
import { UserAvatar } from "@/components/user-avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Profile } from "@/lib/types";

const fieldClass =
  "h-10 w-full rounded-lg border border-border bg-card px-3 text-[13px] outline-none placeholder:text-muted-foreground focus:border-foreground/30";

function Toggle({
  name,
  label,
  hint,
  defaultChecked,
}: {
  name: string;
  label: string;
  hint: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-lg border border-border p-3.5">
      <span>
        <span className="block text-[13px] font-medium">{label}</span>
        <span className="mt-0.5 block text-[11.5px] leading-5 text-muted-foreground">{hint}</span>
      </span>
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 shrink-0 rounded border-border accent-[var(--brand)]"
      />
    </label>
  );
}

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, formAction] = useActionState<ProfileState, FormData>(updateProfileAction, null);
  const [preview, setPreview] = useState<string | null>(null);

  return (
    <form action={formAction} className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4">
        <UserAvatar name={profile.display_name} src={preview ?? profile.avatar_url} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium">Profile photo</p>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">Optional. A face makes the community feel real.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Input
              type="file"
              name="avatar"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                setPreview(file ? URL.createObjectURL(file) : null);
              }}
              className="h-auto max-w-[240px] px-0 py-1 text-[11.5px]"
            />
            {profile.avatar_url ? (
              <ActionButton
                action={removeAvatarAction}
                variant="ghost"
                size="xs"
                confirm="Remove your profile photo?"
              >
                <Trash2 className="size-3.5" /> Remove
              </ActionButton>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="display_name">Display name</Label>
          <Input id="display_name" name="display_name" defaultValue={profile.display_name} required minLength={2} maxLength={60} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            name="username"
            defaultValue={profile.username}
            required
            minLength={3}
            maxLength={24}
            className="font-mono"
          />
          <p className="font-mono text-[10px] text-muted-foreground">your page: /profile/{profile.username}</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="bio">Bio</Label>
        <Textarea
          id="bio"
          name="bio"
          defaultValue={profile.bio ?? ""}
          rows={3}
          maxLength={280}
          placeholder="What are you working on, and why are you here?"
          className={fieldClass}
        />
      </div>

      <div className="space-y-2">
        <p className="eyebrow">Privacy</p>
        <Toggle
          name="is_public"
          label="Public profile"
          hint="Other members can see your profile and what you choose to share."
          defaultChecked={profile.is_public}
        />
        <Toggle
          name="show_activity"
          label="Show challenge activity"
          hint="Let others see which missions you've completed."
          defaultChecked={profile.show_activity}
        />
        <Toggle
          name="show_reflections"
          label="Show shared reflections"
          hint="Only reflections you explicitly mark public are ever shown."
          defaultChecked={profile.show_reflections}
        />
      </div>

      <FormMessage state={state} />
      <div className="flex items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-[11px] text-muted-foreground">You can change any of this later.</p>
        <SubmitButton variant="brand" pendingLabel="Saving…">
          Save profile
        </SubmitButton>
      </div>
    </form>
  );
}
