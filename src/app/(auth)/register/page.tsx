import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage() {
  return (
    <div>
      <p className="eyebrow">Join Make it shine</p>
      <h1 className="page-title mt-2">Start with one small thing.</h1>
      <p className="mt-3 text-[13.5px] leading-6 text-muted-foreground">
        Free to join. You can be private, skip weeks, and change your mind about sharing at any
        point.
      </p>

      {!isSupabaseConfigured ? (
        <p className="mt-5 rounded-lg border border-warning-line bg-warning-soft p-3 text-[12px] leading-5 text-warning dark:border-warning/40 dark:bg-warning-soft0/10 dark:text-warning">
          Demo mode is on, so sign-up is disabled. Add your Supabase keys to <code className="font-mono">.env.local</code> to
          create real accounts.
        </p>
      ) : null}

      <div className="mt-7">
        <AuthForm mode="register" />
      </div>
    </div>
  );
}
