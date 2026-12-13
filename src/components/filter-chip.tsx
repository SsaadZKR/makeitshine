import { cn } from "@/lib/utils";

/** One chip style for every filter row, used as a Link className. */
export function filterChipClass(active: boolean) {
  return cn(
    "inline-flex h-9 shrink-0 items-center justify-center rounded-full border px-3.5 text-[12px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    active
      ? "border-foreground bg-foreground text-background"
      : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
  );
}
