import Image from "next/image";
import Link from "next/link";

const columns = [
  {
    title: "Practice",
    links: [
      { href: "/dashboard", label: "This week" },
      { href: "/challenges", label: "All challenges" },
      { href: "/explore", label: "Explore & vote" },
      { href: "/leaderboard", label: "Leaderboard" },
    ],
  },
  {
    title: "Community",
    links: [
      { href: "/community", label: "The feed" },
      { href: "/profile/alexrivera", label: "Member profiles" },
      { href: "/notifications", label: "Notifications" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Create an account" },
      { href: "/settings", label: "Privacy settings" },
    ],
  },
];

export function MarketingFooter() {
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
          <p className="mt-4 max-w-xs text-[13px] leading-6 text-muted-foreground">
            One monthly challenge. Four weekly missions. A community actually doing them. No streaks
            to protect, no productivity theatre.
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <p className="eyebrow">{column.title}</p>
            <ul className="mt-3 space-y-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-[13px] text-muted-foreground hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Make it shine. Built for people, not metrics.</p>
          <p className="font-mono tracking-[0.12em] uppercase">Made with intent</p>
        </div>
      </div>
    </footer>
  );
}
