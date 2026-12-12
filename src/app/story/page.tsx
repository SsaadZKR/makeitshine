import type { Metadata } from "next";

import { MarketingFooter } from "@/components/marketing/footer";
import { MarketingHeader } from "@/components/marketing/header";
import { StoryExperience } from "@/components/story/story-experience";

export const metadata: Metadata = {
  title: "The quiet minute · Make it shine",
  description:
    "A three-minute branching story about autopilot, small choices and picking one thing anyway.",
};

export default function StoryPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <MarketingHeader />
      <main className="flex-1">
        <StoryExperience />
      </main>
      <MarketingFooter />
    </div>
  );
}
