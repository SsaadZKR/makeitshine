"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";

import { signInAction, signUpAction, type AuthState } from "@/app/actions/auth";
import { useLanguage } from "@/components/language-provider";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const action = mode === "login" ? signInAction : signUpAction;
  const { t } = useLanguage();
  const [state, formAction] = React.useActionState<AuthState, FormData>(action, null);

  return (
    <form action={formAction} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}

      {mode === "register" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="displayName">{t("auth.displayName")}</Label>
            <Input
              id="displayName"
              name="displayName"
              autoComplete="name"
              placeholder="Alex Rivera"
              required
              minLength={2}
              maxLength={60}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="username">{t("auth.username")}</Label>
            <Input
              id="username"
              name="username"
              autoComplete="username"
              placeholder="alexrivera"
              required
              minLength={3}
              maxLength={24}
              pattern="[a-z0-9][a-z0-9_-]*"
              title="Lowercase letters, numbers, hyphens or underscores"
            />
          </div>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="email">{t("auth.email")}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">{t("auth.password")}</Label>
          {mode === "login" ? (
            <span className="text-[11px] text-muted-foreground">Minimum 8 characters to join</span>
          ) : null}
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="••••••••"
          required
          minLength={mode === "register" ? 8 : undefined}
          maxLength={72}
        />
      </div>

      {state?.error ? (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-[12.5px] leading-5 text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.error}
        </p>
      ) : null}

      {state?.message ? (
        <p role="status" className="flex items-start gap-2 rounded-lg border border-success/25 bg-success/5 p-3 text-[12.5px] leading-5 text-success">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      ) : null}

      <SubmitButton variant="brand" size="lg" className="w-full" pendingLabel={mode === "login" ? "Signing in…" : "Creating account…"}>
        {mode === "login" ? t("auth.signIn") : t("auth.register")}
        <ArrowRight className="size-4" />
      </SubmitButton>

      <p className="text-center text-[12.5px] text-muted-foreground">
        {mode === "login" ? (
          <Link href="/register" className="font-medium text-foreground underline underline-offset-4">
            {t("auth.noAccount")}
          </Link>
        ) : (
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
            {t("auth.haveAccount")}
          </Link>
        )}
      </p>

      {mode === "register" ? (
        <p className="text-center text-[11px] leading-5 text-muted-foreground">
          By joining you agree to keep this a decent place: no spam, no harassment, and reflections
          stay private unless you choose otherwise.
        </p>
      ) : null}
    </form>
  );
}
