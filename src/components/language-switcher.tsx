"use client";

import { Languages } from "lucide-react";

import { useLanguage } from "@/components/language-provider";
import { languages, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();

  return (
    <label
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-border bg-card text-muted-foreground transition-colors hover:text-foreground",
        compact ? "h-9 px-2" : "h-10 px-2.5"
      )}
    >
      <Languages className="size-4 shrink-0" />
      <select
        aria-label="Language"
        value={lang}
        onChange={(event) => setLang(event.target.value as Lang)}
        className="cursor-pointer bg-transparent text-[12.5px] font-medium outline-none"
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code} className="bg-card text-foreground">
            {compact ? language.short : language.label}
          </option>
        ))}
      </select>
    </label>
  );
}
