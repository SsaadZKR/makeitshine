import Image from "next/image";
import Link from "next/link";

import { createT } from "@/lib/i18n";
import { getLang } from "@/lib/server-lang";

const columns = [
  {
    title: "nav.practice",
    links: [
      { href: "/dashboard", label: "nav.thisWeek" },
      { href: "/challenges", label: "home.allChallenges" },
      { href: "/explore", label: "nav.explore" },
      { href: "/leaderboard", label: "nav.leaderboard" },
    ],
  },
  {
    title: "nav.community",
    links: [
      { href: "/community", label: "dash.feed" },
      { href: "/profile/alexrivera", label: "footer.profiles" },
      { href: "/notifications", label: "nav.notifications" },
    ],
  },
  {
    title: "settings.account",
    links: [
      { href: "/login", label: "nav.signIn" },
      { href: "/register", label: "common.createAccount" },
      { href: "/settings", label: "footer.privacy" },
    ],
  },
];

export async function MarketingFooter() {
  const t = createT(await getLang());

  return (
    <footer className="border-t border-border bg-card">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label="Make it shine home" className="inline-block">
            <Image
              src="/logo.png"
              alt="Make it shine"
              width={180}
              height={175}
              priority
              className="h-auto w-[180px]"
            />
          </Link>
          <p className="mt-4 max-w-xs text-[13px] leading-6 text-muted-foreground">{t("footer.tagline")}</p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <p className="eyebrow">{t(column.title)}</p>
            <ul className="mt-3 space-y-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-[13px] text-muted-foreground hover:text-foreground">
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Make it shine. {t("footer.built")}</p>
          <p className="font-mono tracking-[0.12em] uppercase">{t("footer.made")}</p>
        </div>
      </div>
    </footer>
  );
}
