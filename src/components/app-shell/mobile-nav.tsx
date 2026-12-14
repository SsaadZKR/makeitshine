"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarDays,
  Clock,
  Compass,
  House,
  LogOut,
  MessagesSquare,
  MoreHorizontal,
  Network,
  Settings,
  Shield,
  Sparkles,
  Trophy,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { signOutAction } from "@/app/actions/auth";
import { Brand } from "@/components/brand";
import { useLanguage } from "@/components/language-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { mobileNavItems } from "@/lib/site";
import { cn } from "@/lib/utils";

import type { ShellViewer } from "./sidebar";

const icons = {
  house: House,
  calendar: CalendarDays,
  compass: Compass,
  sparkles: Sparkles,
  "messages-square": MessagesSquare,
  trophy: Trophy,
} as const;

function SignOut() {
  const [pending, startTransition] = React.useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await signOutAction();
          if (result && !result.ok) toast.error(result.error);
        })
      }
      className="flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-left text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
    >
      <LogOut className="size-[18px]" strokeWidth={1.8} />
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

export function MobileNav({
  viewer,
  unread,
  isDemo,
}: {
  viewer: ShellViewer;
  unread: number;
  isDemo: boolean;
}) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [open, setOpen] = React.useState(false);
  const isStaff = viewer?.role === "admin" || viewer?.role === "moderator";
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const moreActive = ["/explore", "/time", "/goals", "/notifications", "/admin", viewer ? `/profile/${viewer.username}` : "/login"].some(
    isActive
  );

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
        <Brand href={viewer ? "/dashboard" : "/"} compact />
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href="/notifications" aria-label="Notifications" className="relative">
              <Bell className="size-[18px]" />
              {unread > 0 ? (
                <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-brand ring-2 ring-background" />
              ) : null}
            </Link>
          </Button>
          <ThemeToggle />
        </div>
      </div>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {mobileNavItems.map((item) => {
          const Icon = icons[item.icon];
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground",
                active && "text-foreground"
              )}
            >
              <Icon className="size-[18px]" strokeWidth={active ? 2.2 : 1.8} />
              <span className="max-w-full truncate">{t(item.label)}</span>
              <span className={cn("h-0.5 w-4 rounded-full", active ? "bg-brand" : "bg-transparent")} />
            </Link>
          );
        })}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground",
                moreActive && "text-foreground"
              )}
            >
              <MoreHorizontal className="size-[18px]" strokeWidth={moreActive ? 2.2 : 1.8} />
              {t("nav.more")}
              <span className={cn("h-0.5 w-4 rounded-full", moreActive ? "bg-brand" : "bg-transparent")} />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[min(300px,calc(100vw-2rem))] p-0">
            <SheetHeader className="border-b border-border p-5 text-left">
              <SheetTitle className="sr-only">More navigation</SheetTitle>
              <SheetDescription className="sr-only">All pages and account options</SheetDescription>
              {viewer ? (
                <Link
                  href={`/profile/${viewer.username}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3"
                >
                  <UserAvatar name={viewer.display_name} src={viewer.avatar_url} size="lg" />
                  <span>
                    <span className="block text-sm font-medium">{viewer.display_name}</span>
                    <span className="block font-mono text-[11px] text-muted-foreground">@{viewer.username}</span>
                  </span>
                </Link>
              ) : (
                <Link href="/login" onClick={() => setOpen(false)} className="flex items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-full bg-muted">
                    <UserRound className="size-5" />
                  </span>
                  <span className="text-sm font-medium">{t("nav.signIn")} to Make it shine</span>
                </Link>
              )}
            </SheetHeader>
            <div className="p-3">
              <p className="eyebrow px-2.5 pb-2">{t("nav.allPages")}</p>
              <Link
                href="/explore"
                onClick={() => setOpen(false)}
                className={cn("flex h-11 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground", isActive("/explore") && "bg-sidebar-accent text-foreground")}
              >
                <Sparkles className="size-[18px]" /> {t("nav.explore")}
              </Link>
              <Link
                href="/time"
                onClick={() => setOpen(false)}
                className={cn("flex h-11 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground", isActive("/time") && "bg-sidebar-accent text-foreground")}
              >
                <Clock className="size-[18px]" /> {t("nav.dailyTime")}
              </Link>
              <Link
                href="/goals"
                onClick={() => setOpen(false)}
                className={cn("flex h-11 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground", isActive("/goals") && "bg-sidebar-accent text-foreground")}
              >
                <Network className="size-[18px]" /> {t("goals.title")}
              </Link>
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className={cn("flex h-11 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground", isActive("/notifications") && "bg-sidebar-accent text-foreground")}
              >
                <Bell className="size-[18px]" /> {t("nav.notifications")}
                {unread > 0 ? (
                  <Badge className="ml-auto h-5 min-w-5 rounded-full bg-brand px-1.5 font-mono text-[10px] text-brand-foreground">
                    {unread}
                  </Badge>
                ) : null}
              </Link>
              <Link
                href={viewer ? `/profile/${viewer.username}` : "/login"}
                onClick={() => setOpen(false)}
                className={cn("flex h-11 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground", isActive(viewer ? `/profile/${viewer.username}` : "/login") && "bg-sidebar-accent text-foreground")}
              >
                <Settings className="size-[18px]" /> {t("nav.profile")}
              </Link>
              {isStaff ? (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className={cn("flex h-11 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground", isActive("/admin") && "bg-sidebar-accent text-foreground")}
                >
                  <Shield className="size-[18px]" /> Admin
                </Link>
              ) : null}
              {viewer ? (
                <div className="mt-2 border-t border-border pt-2">
                  <SignOut />
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2 px-1">
                  <Button asChild variant="outline" size="sm">
                    <Link href="/login" onClick={() => setOpen(false)}>{t("nav.signIn")}</Link>
                  </Button>
                  <Button asChild variant="brand" size="sm">
                    <Link href="/register" onClick={() => setOpen(false)}>{t("nav.join")}</Link>
                  </Button>
                </div>
              )}
            </div>
            {isDemo ? (
              <p className="mx-5 mt-2 rounded-lg bg-brand-soft p-3 text-[11px] leading-5 text-foreground/80">
                Demo mode — every write is refused until Supabase keys are added.
              </p>
            ) : null}
          </SheetContent>
        </Sheet>
      </nav>
    </>
  );
}
