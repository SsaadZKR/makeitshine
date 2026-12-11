import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-28 w-full rounded-lg border border-input bg-card px-3 py-2.5 text-[15px] leading-6 text-foreground transition-colors outline-none placeholder:text-subtle focus-visible:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15 md:text-sm dark:bg-card dark:placeholder:text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
