"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { setChallengeStatusAction } from "@/app/actions/challenges";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import type { ParticipationStatus } from "@/lib/types";

export function ChallengeActions({
  challengeId,
  slug,
  status,
  reflectionHref,
  size = "default",
}: {
  challengeId: string;
  slug: string;
  status: ParticipationStatus;
  reflectionHref?: string;
  size?: "default" | "lg" | "sm";
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [pending, startTransition] = React.useTransition();

  const run = (next: "in_progress" | "completed" | "not_started") => {
    startTransition(async () => {
      const result = await setChallengeStatusAction(challengeId, next, slug);
      if (result.ok) {
        toast.success(result.message ?? "Saved.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  if (status === "completed") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-10 items-center gap-2 rounded-lg border border-success/25 bg-success/5 px-3.5 text-[13px] font-medium text-success">
          <Check className="size-4" /> {t("common.completed")}
        </span>
        {reflectionHref ? (
          <Button asChild variant="outline" size={size}>
            <Link href={reflectionHref}>{t("challenge.writeReflection")}</Link>
          </Button>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size={size}
          disabled={pending}
          onClick={() => run("in_progress")}
          title="Move back to in progress"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
          {t("common.undo")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "in_progress" ? (
        <Button type="button" size={size} disabled={pending} onClick={() => run("in_progress")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
          {t("challenge.start")}
        </Button>
      ) : null}
      <Button
        type="button"
        size={size}
        variant={status === "in_progress" ? "default" : "outline"}
        disabled={pending}
        onClick={() => run("completed")}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        {t("challenge.complete")}
      </Button>
      {reflectionHref ? (
        <Button asChild variant="outline" size={size}>
          <Link href={reflectionHref}>{t("challenge.reflect")}</Link>
        </Button>
      ) : null}
    </div>
  );
}
