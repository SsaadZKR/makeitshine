import Link from "next/link";

import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";

const links = [
  { href: "/#how", label: "home.howItWorks" },
  { href: "/story", label: "home.storyLabel" },
  { href: "/challenges", label: "nav.challenges" },
  { href: "/community", label: "nav.community" },
  { href: "/leaderboard", label: "nav.leaderboard" },
];

export async function MarketingHeader() {
  const t = createT(await getLang());
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Brand />
        <nav aria-label="Site" className="hidden items-center gap-7 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {t(link.label)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <LanguageSwitcher compact />
          <ThemeToggle />
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/login">{t("nav.signIn")}</Link>
          </Button>
          <Button asChild variant="brand" size="sm">
            <Link href="/register">{t("home.hero.cta")}</Link>
          </Button>
        </div>
      </div>
      <div className="no-scrollbar flex gap-6 overflow-x-auto border-t border-border px-5 py-2.5 md:hidden">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="whitespace-nowrap text-[12px] font-medium text-muted-foreground"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
