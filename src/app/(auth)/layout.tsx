import Link from "next/link";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-card p-10 lg:flex">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-50 dark:opacity-20" />
        <Brand />
        <div className="relative max-w-lg">
          <p className="eyebrow">A monthly practice</p>
          <p className="display-title mt-4 text-[clamp(2.4rem,4vw,4rem)]">
            One thing.
            <br />
            Then another.
            <br />
            <span className="text-muted-foreground">That&apos;s the method.</span>
          </p>
          <p className="mt-6 max-w-sm text-[14px] leading-6 text-muted-foreground">
            Four weekly missions, twelve daily minis, one honest reflection. Built for people who
            are tired of optimising and ready to actually try something.
          </p>
        </div>
        <div className="relative rounded-xl border border-border bg-background/70 p-5 backdrop-blur">
          <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
            This month
          </p>
          <p className="mt-2 font-heading text-xl font-medium tracking-tight">BREAK YOUR ROUTINE</p>
          <p className="mt-1.5 text-[12.5px] leading-5 text-muted-foreground">
            “Do one thing this month that your autopilot would never choose.”
          </p>
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between p-5 lg:justify-end lg:p-6">
          <span className="lg:hidden">
            <Brand />
          </span>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden text-[12.5px] font-medium text-muted-foreground hover:text-foreground sm:block"
            >
              Back to home
            </Link>
            <ThemeToggle />
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-16 sm:px-8">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
      </div>
    </div>
  );
}
