"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-narrow py-16">
      <EmptyState
        icon={RotateCcw}
        title="Something went wrong."
        description="This page couldn't load. Your progress is safe — try again, or head back to today."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="brand" onClick={() => retry()}>
              <RotateCcw className="size-3.5" /> Try again
            </Button>
            <Button asChild variant="outline">
              <Link href="/dashboard">Back to today</Link>
            </Button>
          </div>
        }
      />
    </div>
  );
}
