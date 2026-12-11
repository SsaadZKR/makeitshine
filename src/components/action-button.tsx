"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { errorMessage, type ActionResult } from "@/lib/action-result";

type ButtonProps = React.ComponentProps<typeof Button>;
type ServerAction = (...args: never[]) => Promise<ActionResult>;

/**
 * A button wired to a server action. Used for the small one-off mutations
 * (votes, reactions, status changes) that do not need a full form.
 */
export function ActionButton({
  action,
  args = [],
  successMessage,
  confirm,
  children,
  ...props
}: Omit<ButtonProps, "onClick"> & {
  action: ServerAction;
  args?: readonly unknown[];
  successMessage?: string;
  confirm?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const invoke = action as unknown as (...values: readonly unknown[]) => Promise<ActionResult>;

  return (
    <Button
      {...props}
      disabled={pending || props.disabled}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        startTransition(async () => {
          try {
            const result = await invoke(...args);
            if (result.ok) {
              const message = successMessage ?? result.message;
              if (message) toast.success(message);
              router.refresh();
            } else {
              toast.error(result.error);
            }
          } catch (error) {
            toast.error(errorMessage(error));
          }
        });
      }}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {children}
    </Button>
  );
}
