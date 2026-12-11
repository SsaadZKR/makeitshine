"use client";

import { useActionState } from "react";
import { Lightbulb, Send } from "lucide-react";

import {
  createThemeProposalAction,
  suggestChallengeAction,
  type ExploreFormState,
} from "@/app/actions/explore";
import { SubmitButton } from "@/components/submit-button";
import { FormMessage } from "@/components/status-select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Category } from "@/lib/types";

const fieldClass =
  "h-10 w-full rounded-lg border border-border bg-card px-3 text-[13px] outline-none placeholder:text-muted-foreground focus:border-foreground/30";

export function ThemeProposalForm() {
  const [state, formAction] = useActionState<ExploreFormState, FormData>(createThemeProposalAction, null);

  return (
    <form action={formAction} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="theme-title">Theme name</Label>
        <input
          id="theme-title"
          name="title"
          required
          minLength={3}
          maxLength={80}
          placeholder="e.g. THE UNCOMFORTABLE MONTH"
          className={fieldClass}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="theme-description">What would we actually do?</Label>
        <Textarea
          id="theme-description"
          name="description"
          rows={3}
          required
          minLength={10}
          maxLength={1200}
          placeholder="Describe the direction, not a checklist."
          className="min-h-20 text-[13px]"
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton size="sm" variant="brand" pendingLabel="Submitting…">
        <Send className="size-3.5" /> Propose a theme
      </SubmitButton>
    </form>
  );
}

export function SuggestionForm({ categories }: { categories: Category[] }) {
  const [state, formAction] = useActionState<ExploreFormState, FormData>(suggestChallengeAction, null);

  return (
    <form action={formAction} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="suggestion-title">Challenge idea</Label>
        <input
          id="suggestion-title"
          name="title"
          required
          minLength={3}
          maxLength={120}
          placeholder="Give it a short, memorable name"
          className={fieldClass}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="suggestion-category">Category</Label>
        <select id="suggestion-category" name="category_id" required defaultValue="" className={fieldClass}>
          <option value="" disabled>
            Pick a category
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="suggestion-description">How would it work?</Label>
        <Textarea
          id="suggestion-description"
          name="description"
          rows={3}
          required
          minLength={10}
          maxLength={1200}
          placeholder="One paragraph is enough."
          className="min-h-20 text-[13px]"
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton size="sm" variant="outline" pendingLabel="Sending…">
        <Lightbulb className="size-3.5" /> Send idea
      </SubmitButton>
    </form>
  );
}
