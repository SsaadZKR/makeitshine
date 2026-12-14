"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarDays,
  Clock,
  Compass,
  House,
  MessagesSquare,
  Network,
  Settings,
  Shield,
  Sparkles,
  Trophy,
} from "lucide-react";

import { Brand } from "@/components/brand";
import { useLanguage } from "@/components/language-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { navItems } from "@/lib/site";
import { cn } from "@/lib/utils";

const icons = {
  house: House,
  calendar: CalendarDays,
  clock: Clock,
  network: Network,
  compass: Compass,
  sparkles: Sparkles,
  "messages-square": MessagesSquare,
  trophy: Trophy,
} as const;

export type ShellViewer = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  role: "user" | "moderator" | "admin";
} | null;

export function Sidebar({
  viewer,
  unread,
  week,
}: {
  viewer: ShellViewer;
  unread: number;
  week: { number: number; title: string; href: string; days: number } | null;
}) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const isStaff = viewer?.role === "admin" || viewer?.role === "moderator";

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-border bg-sidebar/70 backdrop-blur lg:flex">
      <div className="px-5 pt-6 pb-4">
        <Brand href={viewer ? "/dashboard" : "/"} />
      </div>

      <nav aria-label="Main" className="flex-1 px-3">
        <p className="eyebrow px-2 pb-2">{t("nav.practice")}</p>
        <ul className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = icons[item.icon];
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "group flex h-10 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground",
                    active && "bg-sidebar-accent text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[18px] transition-colors",
                      active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
                    )}
                    strokeWidth={1.8}
                  />
                  {t(item.label)}
                  {active ? <span className="ml-auto size-1.5 rounded-full bg-brand" /> : null}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="eyebrow px-2 pt-6 pb-2">{t("nav.you")}</p>
        <ul className="space-y-0.5">
          <li>
            <Link
              href="/notifications"
              className={cn(
                "group flex h-10 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground",
                pathname.startsWith("/notifications") && "bg-sidebar-accent text-foreground"
              )}
            >
              <Bell className="size-[18px]" strokeWidth={1.8} />
              {t("nav.notifications")}
              {unread > 0 ? (
                <Badge className="ml-auto h-5 min-w-5 rounded-full bg-brand px-1.5 font-mono text-[10px] text-brand-foreground">
                  {unread > 9 ? "9+" : unread}
                </Badge>
              ) : null}
            </Link>
          </li>
          <li>
            <Link
              href={viewer ? `/profile/${viewer.username}` : "/login"}
              className={cn(
                "group flex h-10 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground",
                pathname.startsWith("/profile") && "bg-sidebar-accent text-foreground"
              )}
            >
              <Settings className="size-[18px]" strokeWidth={1.8} />
              {t("nav.profile")}
            </Link>
          </li>
          {isStaff ? (
            <li>
              <Link
                href="/admin"
                className={cn(
                  "group flex h-10 items-center gap-3 rounded-lg px-2.5 text-[13.5px] font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground",
                  pathname.startsWith("/admin") && "bg-sidebar-accent text-foreground"
                )}
              >
                <Shield className="size-[18px]" strokeWidth={1.8} />
                {t("nav.admin")}
              </Link>
            </li>
          ) : null}
        </ul>
      </nav>

      <div className="px-3 pb-3">
        {week ? (
          <Link
            href={week.href}
            className="block surface p-3.5 transition-colors hover:border-foreground/20"
          >
            <div className="flex items-center justify-between">
              <span className="eyebrow">{t("nav.thisWeek")}</span>
              <span className="font-mono text-[10px] text-muted-foreground">{week.days}d left</span>
            </div>
            <p className="mt-2 flex items-baseline gap-1.5 font-heading text-[15px] font-medium">
              <span className="text-muted-foreground">W{week.number}</span>
              <span className="truncate">{week.title}</span>
            </p>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${Math.min(100, Math.max(4, 100 - week.days * 14))}%` }}
              />
            </div>
          </Link>
        ) : null}

        <div className="mt-3 flex items-center justify-between surface p-2">
          {viewer ? (
            <Link href={`/profile/${viewer.username}`} className="flex min-w-0 items-center gap-2.5 pl-1">
              <UserAvatar name={viewer.display_name} src={viewer.avatar_url} size="sm" />
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-medium">{viewer.display_name}</span>
                <span className="block truncate font-mono text-[10px] text-muted-foreground">
                  @{viewer.username}
                </span>
              </span>
            </Link>
          ) : (
            <Link href="/login" className="px-2 text-[12.5px] font-medium">
              Sign in
            </Link>
          )}
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
