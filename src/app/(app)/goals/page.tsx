import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { PrivateGoals } from "@/components/goals/private-goals";
import { PageHeader } from "@/components/page-header";
import { getViewer } from "@/lib/auth";
import { getGoalVault, getPrivateGoals, getVisionPhotos } from "@/lib/data";
import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const t = createT(await getLang());
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/goals");

  const [vault, goals, photos] = await Promise.all([
    getGoalVault(),
    getPrivateGoals(),
    getVisionPhotos(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Private"
        title={t("goals.title")}
        description={t("goals.subtitle")}
        actions={
          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            <ShieldCheck className="size-3.5" /> AES-GCM
          </span>
        }
      />
      <PrivateGoals
        vault={vault}
        goalRows={goals}
        photoRows={photos}
        demo={!isSupabaseConfigured}
      />
    </div>
  );
}
