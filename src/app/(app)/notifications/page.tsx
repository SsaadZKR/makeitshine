import Link from "next/link";
import {
  Award,
  Bell,
  BellRing,
  CalendarDays,
  Check,
  CheckCheck,
  Heart,
  MessagesSquare,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";

import { respondDuoAction } from "@/app/actions/challenges";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/actions/notifications";
import { ActionButton } from "@/components/action-button";
import { EmptyState } from "@/components/empty-state";
import { PageHeader, SectionHeading } from "@/components/page-header";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";
import { getAnnouncements, getDuoInvitations, getNotifications } from "@/lib/data";
import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import type { NotificationType } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const typeIcons: Record<NotificationType, typeof Bell> = {
  mission: CalendarDays,
  comment: MessagesSquare,
  reaction: Heart,
  announcement: BellRing,
  duo: UserPlus,
  achievement: Award,
  system: Sparkles,
};

export default async function NotificationsPage() {
  const t = createT(await getLang());
  const [viewer, notifications, invitations, announcements] = await Promise.all([
    getViewer(),
    getNotifications(),
    getDuoInvitations(),
    getAnnouncements(),
  ]);

  const unread = notifications.filter((n) => !n.read_at).length;
  const pending = invitations.filter((i) => i.status === "pending");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Notifications"
        title={t("notifications.title")}
        description={t("notifications.subtitle")}
        actions={
          unread > 0 ? (
            <ActionButton action={markAllNotificationsReadAction} variant="outline" size="sm" className="gap-1.5">
              <CheckCheck className="size-3.5" /> {t("notifications.markAll")}
            </ActionButton>
          ) : null
        }
      />

      {!viewer ? (
        <EmptyState
          icon={Bell}
          title={t("notifications.signIn")}
          description="Your updates, invitations and reminders live here once you have an account."
          action={
            <Button asChild size="sm" variant="brand">
              <Link href="/login?next=/notifications">Sign in</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {unread ? `${unread} ${t("notifications.unread")}` : t("notifications.caughtUp")}
              </p>
            </div>
            {notifications.map((notification) => {
              const Icon = typeIcons[notification.type];
              return (
                <article
                  key={notification.id}
                  className={cn(
                    "flex gap-3 rounded-xl border bg-card p-4",
                    notification.read_at ? "border-border" : "border-brand-line/70 bg-brand-soft/30"
                  )}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-medium">{notification.title}</p>
                      {!notification.read_at ? <span className="size-1.5 rounded-full bg-brand" /> : null}
                      <span className="font-mono text-[9.5px] text-muted-foreground">
                        {formatDate(notification.created_at)}
                      </span>
                    </div>
                    {notification.body ? (
                      <p className="mt-1 text-[12px] leading-5 text-muted-foreground">{notification.body}</p>
                    ) : null}
                    <div className="mt-2 flex items-center gap-3">
                      {notification.link ? (
                        <Link href={notification.link} className="text-[11.5px] font-medium underline underline-offset-4">
                          Open
                        </Link>
                      ) : null}
                      {!notification.read_at ? (
                        <ActionButton
                          action={markNotificationReadAction}
                          args={[notification.id]}
                          variant="ghost"
                          size="xs"
                          className="gap-1 text-muted-foreground"
                        >
                          <Check className="size-3" /> {t("notifications.markRead")}
                        </ActionButton>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
            {!notifications.length ? (
              <EmptyState icon={Bell} title="Nothing here yet" description="Notifications about your missions and community will show up here." />
            ) : null}
          </div>

          <div className="space-y-5">
            <section className="surface p-5">
              <SectionHeading title={t("notifications.duo")} description={t("notifications.duo.body")} />
              <div className="mt-4 space-y-3">
                {invitations.map((invitation) => (
                  <div key={invitation.id} className="rounded-lg border border-border p-3.5">
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        name={invitation.sender?.display_name ?? "A member"}
                        src={invitation.sender?.avatar_url ?? null}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium">
                          @{invitation.sender?.username ?? "member"}
                        </p>
                        <p className="truncate font-mono text-[9.5px] text-muted-foreground">
                          {formatDate(invitation.created_at)} · {invitation.status}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 text-[12px] leading-5 text-foreground/85">{invitation.message ?? "Wants to do a mission together."}</p>
                    {invitation.challenge ? (
                      <Link
                        href={`/challenges/${invitation.challenge.slug}`}
                        className="mt-1.5 inline-block text-[11.5px] font-medium underline underline-offset-4"
                      >
                        {invitation.challenge.title}
                      </Link>
                    ) : null}
                    {invitation.status === "pending" ? (
                      <div className="mt-3 flex gap-2">
                        <ActionButton
                          action={respondDuoAction}
                          args={[invitation.id, true]}
                          size="xs"
                          variant="brand"
                          className="gap-1"
                        >
                          <Check className="size-3" /> {t("notifications.accept")}
                        </ActionButton>
                        <ActionButton
                          action={respondDuoAction}
                          args={[invitation.id, false]}
                          size="xs"
                          variant="outline"
                          className="gap-1"
                        >
                          <X className="size-3" /> {t("notifications.decline")}
                        </ActionButton>
                      </div>
                    ) : null}
                  </div>
                ))}
                {!invitations.length ? (
                  <p className="text-[12px] leading-5 text-muted-foreground">
                    No duo invitations. You can invite someone from any challenge page.
                  </p>
                ) : null}
              </div>
              {pending.length ? (
                <p className="mt-3 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                  {pending.length} awaiting your answer
                </p>
              ) : null}
            </section>

            <section className="surface p-5">
              <p className="eyebrow">{t("notifications.announcements")}</p>
              <div className="mt-4 space-y-4">
                {announcements.slice(0, 4).map((announcement) => (
                  <div key={announcement.id} className="border-l-2 border-brand-line pl-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[12.5px] font-medium">{announcement.title}</p>
                      <Badge variant="outline" className="font-mono text-[9px] uppercase">{announcement.kind}</Badge>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">{announcement.body}</p>
                  </div>
                ))}
                {!announcements.length ? (
                  <p className="text-[12px] text-muted-foreground">No announcements right now.</p>
                ) : null}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
