import Link from "next/link";
import { Bell, Search } from "lucide-react";

import { AppShellFrame } from "@/components/app-shell/frame";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/language-switcher";
import type { Viewer } from "@/lib/types";

import { UserMenu } from "./user-menu";

export function Shell({
  viewer,
  unread,
  isDemo,
  week,
  children,
}: {
  viewer: Viewer | null;
  unread: number;
  isDemo: boolean;
  week: { number: number; title: string; href: string; days: number } | null;
  children: React.ReactNode;
}) {
  const compact = viewer
    ? {
        id: viewer.id,
        username: viewer.profile.username,
        display_name: viewer.profile.display_name,
        avatar_url: viewer.profile.avatar_url,
        role: viewer.profile.role,
      }
    : null;

  return (
    <AppShellFrame viewer={compact} unread={unread} week={week} isDemo={isDemo}>
      <header className="sticky top-14 z-20 hidden h-16 items-center justify-between border-b border-border bg-background/85 px-6 backdrop-blur lg:top-0 lg:flex lg:px-8">
        <form action="/challenges" className="relative w-full max-w-[320px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            placeholder="Search challenges…"
            aria-label="Search challenges"
            className="h-9 w-full rounded-lg border border-border bg-card pr-3 pl-9 text-[13px] outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground/30"
          />
        </form>
        <div className="flex items-center gap-2">
          {isDemo ? (
            <Badge variant="outline" className="h-6 border-warning-line bg-warning-soft font-mono text-[10px] tracking-wide text-warning dark:border-warning/40 dark:bg-warning-soft0/10 dark:text-warning">
              DEMO MODE
            </Badge>
          ) : null}
          <LanguageSwitcher compact />
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href="/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="relative">
              <Bell className="size-[18px]" />
              {unread > 0 ? (
                <span className="absolute top-1 right-1 grid size-4 place-items-center rounded-full bg-brand font-mono text-[9px] font-semibold text-brand-foreground ring-2 ring-background">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </Link>
          </Button>
          <UserMenu viewer={compact} />
        </div>
      </header>

      {isDemo ? (
        <div className="border-b border-warning-line bg-warning-soft px-5 py-2 text-[12px] leading-5 text-warning dark:border-warning/30 dark:bg-warning-soft0/10 dark:text-warning">
          <span className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase">Demo</span>
          <span className="mx-2 text-warning/60">/</span>
          Sample content is read-only. Add Supabase keys to keep accounts, posts and progress.
        </div>
      ) : null}

      <div className="mx-auto w-full max-w-[1320px] px-5 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-16">
        {children}
      </div>
    </AppShellFrame>
  );
}
