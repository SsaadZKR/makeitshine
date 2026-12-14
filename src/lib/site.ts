export const siteConfig = {
  name: "Make it shine",
  tagline: "A monthly practice for people who want to be a little less on autopilot.",
  description:
    "Make it shine is a community for deliberate growth: one monthly challenge, four weekly missions, honest reflections and people actually doing them.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export const navItems = [
  { href: "/dashboard", label: "nav.today", icon: "house" },
  { href: "/tracker", label: "nav.dailyCheckIn", icon: "calendar" },
  { href: "/time", label: "nav.dailyTime", icon: "clock" },
  { href: "/goals", label: "goals.title", icon: "network" },
  { href: "/challenges", label: "nav.challenges", icon: "compass" },
  { href: "/explore", label: "nav.explore", icon: "sparkles" },
  { href: "/community", label: "nav.community", icon: "messages-square" },
  { href: "/leaderboard", label: "nav.leaderboard", icon: "trophy" },
] as const;

export const mobileNavItems = [
  { href: "/dashboard", label: "nav.today", icon: "house" },
  { href: "/tracker", label: "nav.dailyCheckInShort", icon: "calendar" },
  { href: "/challenges", label: "nav.challenges", icon: "compass" },
  { href: "/community", label: "nav.community", icon: "messages-square" },
  { href: "/leaderboard", label: "nav.leaderboardShort", icon: "trophy" },
] as const;

export const categoryAccents: Record<string, string> = {
  prayer: "bg-[#e8e6f5] text-[#473d78] dark:bg-[#2b2840] dark:text-[#c8c2ee]",
  "personal-growth": "bg-[#e7f0dc] text-[#3f5a2a] dark:bg-[#2a3522] dark:text-[#c6e0aa]",
  learning: "bg-[#e3ecf5] text-[#2f4d68] dark:bg-[#22303d] dark:text-[#b3cfe6]",
  creativity: "bg-[#f6e7dc] text-[#7a4a2b] dark:bg-[#3b2d22] dark:text-[#e8c3a4]",
  social: "bg-[#f0e2ec] text-[#6a3654] dark:bg-[#39242f] dark:text-[#e2b9d2]",
  physical: "bg-[#e2f0ed] text-[#2d5c52] dark:bg-[#203733] dark:text-[#a9d8cd]",
  productivity: "bg-[#eee9db] text-[#5b512f] dark:bg-[#33301f] dark:text-[#d9d0a8]",
  "new-experiences": "bg-[#e9e7f6] text-[#473d78] dark:bg-[#2b2840] dark:text-[#c8c2ee]",
};

export function categoryAccent(slug?: string | null) {
  return (slug && categoryAccents[slug]) || "bg-muted text-muted-foreground";
}

export const difficultyLabel: Record<string, string> = {
  gentle: "Gentle",
  balanced: "Balanced",
  stretch: "A stretch",
};

export const kindLabel: Record<string, string> = {
  monthly: "Monthly challenge",
  weekly: "Weekly mission",
  daily: "Daily mini",
  standalone: "Standalone",
};
