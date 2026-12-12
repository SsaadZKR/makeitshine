import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Lightweight route fallbacks for loading.tsx. They mirror the shape of the
 * real pages so navigation feels continuous instead of blank.
 */
export function PageSkeleton({ variant = "app" }: { variant?: "app" | "marketing" | "auth" }) {
  if (variant === "auth") {
    return (
      <div className="w-full">
        <div className="w-full rounded-2xl border border-border bg-card p-7">
          <Skeleton className="size-9 rounded-lg" />
          <Skeleton className="mt-7 h-7 w-2/3" />
          <Skeleton className="mt-3 h-4 w-full" />
          <Skeleton className="mt-1.5 h-4 w-4/5" />
          <div className="mt-7 space-y-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "marketing") {
    return (
      <div className="min-h-dvh">
        <div className="border-b border-border">
          <div className="container-page flex h-16 items-center justify-between">
            <Skeleton className="h-6 w-36" />
            <div className="hidden gap-6 md:flex">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-4 w-20" />
              ))}
            </div>
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>
        <div className="container-page grid gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <Skeleton className="h-7 w-56 rounded-full" />
            <Skeleton className="mt-8 h-16 w-full max-w-xl" />
            <Skeleton className="mt-3 h-16 w-4/5 max-w-lg" />
            <Skeleton className="mt-8 h-4 w-full max-w-md" />
            <Skeleton className="mt-2 h-4 w-3/4 max-w-sm" />
            <div className="mt-8 flex gap-3">
              <Skeleton className="h-12 w-40 rounded-lg" />
              <Skeleton className="h-12 w-40 rounded-lg" />
            </div>
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-9 w-36 rounded-lg" />
      </div>

      <Skeleton className="h-56 w-full rounded-2xl" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-24 rounded-xl" />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-52 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function LoadingShell({ variant }: { variant?: "app" | "marketing" | "auth" }) {
  return (
    <div className={cn(variant === "app" && "container-page py-8")} aria-busy="true" aria-label="Loading">
      <PageSkeleton variant={variant} />
    </div>
  );
}
