import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { ProfileForm } from "@/components/profile/profile-form";
import { Badge } from "@/components/ui/badge";
import { getViewer } from "@/lib/auth";
import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const t = createT(await getLang());
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/settings");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Settings"
        title={t("settings.title")}
        description={t("settings.subtitle")}
        actions={
          <Badge variant="outline" className="gap-1.5 font-mono text-[10px] tracking-wide">
            <ShieldCheck className="size-3.5" /> {viewer.profile.role}
          </Badge>
        }
      />

      {viewer.isDemo ? (
        <div className="flex gap-3 rounded-xl border border-warning-line bg-warning-soft p-4 text-[12.5px] leading-6 text-warning dark:border-warning/40 dark:bg-warning-soft0/10 dark:text-warning">
          <Lock className="mt-1 size-4 shrink-0" />
          <p>
            Demo mode — you can look around the form, but nothing is saved. Add Supabase keys to
            make accounts and preferences real.
          </p>
        </div>
      ) : null}

      <section className="surface p-5 sm:p-6">
        <ProfileForm profile={viewer.profile} />
      </section>

      <section className="surface p-5">
        <p className="eyebrow">{t("settings.account")}</p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{t("settings.email")}</dt>
            <dd className="mt-1 text-[13px]">{viewer.email ?? "Not set"}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{t("settings.memberSince")}</dt>
            <dd className="mt-1 text-[13px]">{formatDate(viewer.profile.created_at, { day: "numeric", month: "long", year: "numeric" })}</dd>
          </div>
        </dl>
        <p className="mt-5 text-[11.5px] leading-5 text-muted-foreground">
          Your profile lives at{" "}
          <Link href={`/profile/${viewer.profile.username}`} className="font-medium underline underline-offset-4">
            /profile/{viewer.profile.username}
          </Link>
        </p>
      </section>
    </div>
  );
}
