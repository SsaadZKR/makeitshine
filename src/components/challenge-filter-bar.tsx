"use client";

import { Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import type { Category } from "@/lib/types";

export function ChallengeFilterBar({
  categories,
  basePath = "/challenges",
  defaultQuery = "",
}: {
  categories: Category[];
  basePath?: string;
  defaultQuery?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`${basePath}?${params.toString()}`);
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <form
        className="relative flex-1"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("q");
          update("q", String(value ?? "").trim() || null);
        }}
      >
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          key={defaultQuery}
          type="search"
          name="q"
          defaultValue={defaultQuery}
          placeholder="Search by title or description…"
          aria-label="Search challenges"
          className="h-10 w-full rounded-lg border border-border bg-card pr-20 pl-9 text-[13px] outline-none focus:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
        <Button type="submit" size="xs" variant="secondary" className="absolute top-1/2 right-1.5 -translate-y-1/2">
          Search
        </Button>
      </form>
      <div className="flex items-center gap-2">
        <select
          aria-label="Filter by category"
          value={searchParams.get("category") ?? ""}
          onChange={(event) => update("category", event.target.value || null)}
          className="h-10 flex-1 rounded-lg border border-border bg-card px-3 text-[12.5px] outline-none focus:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-[180px] sm:flex-none"
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
        {searchParams.get("q") || searchParams.get("category") ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Clear filters"
            onClick={() => {
              const params = new URLSearchParams(searchParams.toString());
              params.delete("q");
              params.delete("category");
              router.push(`${basePath}?${params.toString()}`);
            }}
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
