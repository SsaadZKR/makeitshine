import { MobileNav } from "./mobile-nav";
import { Sidebar, type ShellViewer } from "./sidebar";

export function AppShellFrame({
  viewer,
  unread,
  week,
  isDemo,
  children,
}: {
  viewer: ShellViewer;
  unread: number;
  week: { number: number; title: string; href: string; days: number } | null;
  isDemo: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      <Sidebar viewer={viewer} unread={unread} week={week} />
      <MobileNav viewer={viewer} unread={unread} isDemo={isDemo} />
      <div className="pt-14 lg:pt-0 lg:pl-[252px]">
        <main className="min-h-dvh">{children}</main>
      </div>
    </div>
  );
}
