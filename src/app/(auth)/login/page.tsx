import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = params.next?.startsWith("/") ? params.next : "/dashboard";

  return (
    <div>
      <p className="eyebrow">Welcome back</p>
      <h1 className="page-title mt-2">Pick up where you left off.</h1>
      <p className="mt-3 text-[13.5px] leading-6 text-muted-foreground">
        Your missions, reflections and the people you were talking to are still here.
      </p>

      {!isSupabaseConfigured ? (
        <p className="mt-5 rounded-lg border border-warning-line bg-warning-soft p-3 text-[12px] leading-5 text-warning dark:border-warning/40 dark:bg-warning-soft0/10 dark:text-warning">
          Demo mode is on, so sign-in is disabled. Add your Supabase keys to <code className="font-mono">.env.local</code> to
          enable real accounts. You can still browse the app with the sample member.
        </p>
      ) : null}

      <div className="mt-7">
        <AuthForm mode="login" next={next} />
      </div>
    </div>
  );
}
