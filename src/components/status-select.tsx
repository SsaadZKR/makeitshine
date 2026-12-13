"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { errorMessage, type ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

/** A select that persists a status change through a server action. */
export function StatusSelect({
  action,
  id,
  value,
  options,
  label,
  disabled = false,
}: {
  action: (...args: never[]) => Promise<ActionResult>;
  id: string;
  value: string;
  options: { value: string; label: string }[];
  label: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  const invoke = action as unknown as (id: string, value: string) => Promise<ActionResult>;

  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled || pending}
      onChange={(event) => {
        const next = event.target.value;
        setPending(true);
        void invoke(id, next)
          .then((result) => {
            if (result.ok) {
              if (result.message) toast.success(result.message);
              router.refresh();
            } else {
              toast.error(result.error);
            }
          })
          .catch((error: unknown) => toast.error(errorMessage(error)))
          .finally(() => setPending(false));
      }}
      className={cn(
        "h-10 rounded-md border border-border bg-card px-2 text-[11.5px] font-medium outline-none focus:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
      )}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function FormMessage({ state }: { state: { error?: string; message?: string } | null }) {
  if (!state?.error && !state?.message) return null;
  return (
    <p
      className={`rounded-lg border px-3 py-2 text-[12.5px] leading-5 ${
        state.error
          ? "border-destructive/20 bg-destructive/5 text-destructive"
          : "border-success/25 bg-success/5 text-success"
      }`}
      role="status"
    >
      {state.error ?? state.message}
    </p>
  );
}
