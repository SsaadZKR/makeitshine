"use client";

import * as React from "react";
import { ThemeProvider } from "next-themes";

import { LanguageProvider } from "@/components/language-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Lang } from "@/lib/i18n";

export function Providers({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <LanguageProvider lang={lang}>
        <TooltipProvider delayDuration={250}>
          {children}
          <Toaster position="bottom-center" closeButton richColors />
        </TooltipProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
