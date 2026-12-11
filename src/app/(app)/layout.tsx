import type { Metadata } from "next";

import { Shell } from "@/components/app-shell/shell";
import { getCurrentWeek, getUnreadNotificationCount } from "@/lib/data";
import { getViewer } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [viewer, unread, current] = await Promise.all([
    getViewer(),
    getUnreadNotificationCount(),
    getCurrentWeek(),
  ]);

  const week = current.challenge
    ? {
        number: current.week,
        title: current.challenge.title,
        href: `/challenges/${current.challenge.slug}`,
        days: current.daysRemaining,
      }
    : null;

  return (
    <Shell viewer={viewer} unread={unread} isDemo={!isSupabaseConfigured} week={week}>
      {children}
    </Shell>
  );
}
