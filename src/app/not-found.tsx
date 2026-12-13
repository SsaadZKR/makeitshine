import Link from "next/link";
import { Compass } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { MarketingFooter } from "@/components/marketing/footer";
import { MarketingHeader } from "@/components/marketing/header";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <MarketingHeader />
      <main className="container-narrow flex flex-1 items-center justify-center py-16">
        <EmptyState
          icon={Compass}
          title="Nothing at this address."
          description="The page may have moved, or the link may be out of date. There is plenty to see back at the start."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild variant="brand">
                <Link href="/">Back to the homepage</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/challenges">Browse challenges</Link>
              </Button>
            </div>
          }
        />
      </main>
      <MarketingFooter />
    </div>
  );
}
