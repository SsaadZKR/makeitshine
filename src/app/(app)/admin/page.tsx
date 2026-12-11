import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Check,
  Eye,
  EyeOff,
  Flag,
  Layers,
  Lightbulb,
  Megaphone,
  Shield,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";

import {
  deleteAnnouncementAction,
  deleteChallengeAction,
  deleteSeasonAction,
  setChallengePublishedAction,
  setContentHiddenAction,
  updateMemberRoleAction,
  updateReportStatusAction,
  updateSuggestionStatusAction,
  updateThemeStatusAction,
} from "@/app/actions/admin";
import {
  AnnouncementDialog,
  CategoryDialog,
  ChallengeDialog,
  SeasonDialog,
} from "@/components/admin/admin-forms";
import { ActionButton } from "@/components/action-button";
import { EmptyState } from "@/components/empty-state";
import { PageHeader, SectionHeading } from "@/components/page-header";
import { StatusSelect } from "@/components/status-select";
import { StatCard } from "@/components/stat-card";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getViewer, isStaff } from "@/lib/auth";
import {
  getAllProfiles,
  getAnnouncements,
  getCategories,
  getChallenges,
  getReports,
  getSeasons,
  getSuggestions,
  getAdminStats,
  getThemeProposals,
} from "@/lib/data";
import { cn, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

const tabs = [
  { value: "overview", label: "Overview", icon: BarChart3 },
  { value: "content", label: "Content", icon: Layers },
  { value: "reports", label: "Reports", icon: Flag },
  { value: "themes", label: "Themes", icon: Sparkles },
  { value: "ideas", label: "Ideas", icon: Lightbulb },
  { value: "members", label: "Members", icon: Users },
  { value: "announcements", label: "Notes", icon: Megaphone },
] as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const params = await searchParams;
  const tab = tabs.some((t) => t.value === params.tab) ? (params.tab as (typeof tabs)[number]["value"]) : "overview";
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/admin");
  if (!isStaff(viewer.profile.role)) redirect("/dashboard");

  const [stats, reports, suggestions, proposals, profiles, seasons, challenges, categories, announcements] =
    await Promise.all([
      getAdminStats(),
      getReports(),
      getSuggestions(),
      getThemeProposals(),
      getAllProfiles(),
      getSeasons(),
      getChallenges({ includeUnpublished: true, limit: 150 }),
      getCategories(),
      getAnnouncements(true),
    ]);

  const openReports = reports.filter((r) => r.status === "open" || r.status === "reviewing");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="The quiet machinery"
        description="Keep the practice healthy: content, reports, proposals and the people who make it all happen."
        actions={
          <Badge variant="outline" className="gap-1.5 font-mono text-[10px] tracking-wide">
            <Shield className="size-3.5" /> {viewer.profile.role}
          </Badge>
        }
      />

      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
        {tabs.map((item) => {
          const active = tab === item.value;
          const Icon = item.icon;
          return (
            <Link
              key={item.value}
              href={`/admin?tab=${item.value}`}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
              )}
            >
              <Icon className="size-3.5" /> {item.label}
              {item.value === "reports" && openReports.length ? (
                <span className={cn("rounded-full px-1.5 font-mono text-[9px]", active ? "bg-background/20" : "bg-brand text-brand-foreground")}>
                  {openReports.length}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      {tab === "overview" ? (
        <div className="space-y-6">
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatCard label="Members" value={stats.members} hint="Profiles on the platform" icon={<Users className="size-4" />} />
            <StatCard label="Active seasons" value={stats.activeSeasons} hint="Running now" icon={<CalendarDays className="size-4" />} />
            <StatCard label="Published challenges" value={stats.publishedChallenges} hint="Across the library" icon={<Layers className="size-4" />} />
            <StatCard label="Completions" value={stats.completions.toLocaleString("en-GB")} hint="All time" icon={<Check className="size-4" />} />
            <StatCard label="Posts, last 7 days" value={stats.postsLast7Days} hint="Community activity" icon={<Megaphone className="size-4" />} />
            <StatCard label="Open reports" value={stats.openReports} hint="Need a human look" icon={<Flag className="size-4" />} />
          </section>

          <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="rounded-xl border border-border bg-card p-5">
              <SectionHeading title="Completion activity" description="Last eight weeks." />
              <div className="mt-6 flex h-40 items-end gap-2">
                {stats.activity.map((bucket) => {
                  const max = Math.max(1, ...stats.activity.map((b) => b.value));
                  return (
                    <div key={bucket.label} className="flex flex-1 flex-col items-center gap-2">
                      <div className="relative flex h-full w-full items-end">
                        <div
                          className="w-full rounded-t-md bg-brand transition-all hover:bg-brand/80"
                          style={{ height: `${Math.max(4, (bucket.value / max) * 100)}%` }}
                          title={`${bucket.label}: ${bucket.value}`}
                        />
                      </div>
                      <span className="font-mono text-[9px] text-muted-foreground">{bucket.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <SectionHeading title="Needs attention" description="Small list, worth a look." />
              <div className="mt-4 space-y-3">
                <Link href="/admin?tab=reports" className="flex items-center justify-between rounded-lg border border-border p-3 text-[12.5px] hover:border-foreground/25">
                  <span className="flex items-center gap-2"><Flag className="size-3.5 text-muted-foreground" /> Open reports</span>
                  <span className="font-mono font-medium">{openReports.length}</span>
                </Link>
                <Link href="/admin?tab=ideas" className="flex items-center justify-between rounded-lg border border-border p-3 text-[12.5px] hover:border-foreground/25">
                  <span className="flex items-center gap-2"><Lightbulb className="size-3.5 text-muted-foreground" /> Ideas in review</span>
                  <span className="font-mono font-medium">{suggestions.filter((s) => s.status === "new" || s.status === "reviewing").length}</span>
                </Link>
                <Link href="/admin?tab=themes" className="flex items-center justify-between rounded-lg border border-border p-3 text-[12.5px] hover:border-foreground/25">
                  <span className="flex items-center gap-2"><Sparkles className="size-3.5 text-muted-foreground" /> Theme proposals</span>
                  <span className="font-mono font-medium">{proposals.length}</span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {tab === "content" ? (
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionHeading title="Seasons" description="The monthly arc and its weeks." />
              <SeasonDialog />
            </div>
            <div className="mt-4 space-y-2">
              {seasons.map((season) => (
                <div key={season.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium">{season.name}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{formatDate(season.start_date)} – {formatDate(season.end_date)}</p>
                  </div>
                  <Badge variant="outline" className="font-mono text-[9px] uppercase">{season.status}</Badge>
                  <SeasonDialog season={season} />
                  <ActionButton action={deleteSeasonAction} args={[season.id]} confirm={`Delete ${season.name}?`} variant="ghost" size="icon-xs" aria-label="Delete season">
                    <Trash2 className="size-3.5" />
                  </ActionButton>
                </div>
              ))}
              {!seasons.length ? <EmptyState icon={CalendarDays} title="No seasons yet" /> : null}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionHeading title="Challenges" description={`${challenges.length} in the library.`} />
              <ChallengeDialog seasons={seasons} categories={categories} />
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[12px]">
                <thead className="border-b border-border font-mono text-[9.5px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Title</th>
                    <th className="py-2 pr-3 font-medium">Kind</th>
                    <th className="py-2 pr-3 font-medium">Category</th>
                    <th className="py-2 pr-3 font-medium">State</th>
                    <th className="py-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {challenges.map((challenge) => (
                    <tr key={challenge.id}>
                      <td className="py-2.5 pr-3">
                        <Link href={`/challenges/${challenge.slug}`} className="font-medium hover:underline">{challenge.title}</Link>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[10.5px] text-muted-foreground">{challenge.kind}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{challenge.category?.name ?? "—"}</td>
                      <td className="py-2.5 pr-3">
                        <Badge variant={challenge.is_published ? "outline" : "secondary"} className="font-mono text-[9px] uppercase">
                          {challenge.is_published ? "Published" : "Draft"}
                        </Badge>
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <ActionButton
                            action={setChallengePublishedAction}
                            args={[challenge.id, !challenge.is_published]}
                            variant="ghost"
                            size="icon-xs"
                            aria-label={challenge.is_published ? "Unpublish" : "Publish"}
                            title={challenge.is_published ? "Move to drafts" : "Publish"}
                          >
                            {challenge.is_published ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                          </ActionButton>
                          <ChallengeDialog challenge={challenge} seasons={seasons} categories={categories} />
                          <ActionButton action={deleteChallengeAction} args={[challenge.id]} confirm={`Delete ${challenge.title}?`} variant="ghost" size="icon-xs" aria-label="Delete challenge">
                            <Trash2 className="size-3.5" />
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionHeading title="Categories" description="Used to organise the library." />
              <CategoryDialog />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {categories.map((category) => (
                <span key={category.id} className="rounded-full border border-border bg-muted/40 px-3 py-1.5 text-[11.5px]">
                  {category.name}
                </span>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {tab === "reports" ? (
        <section className="rounded-xl border border-border bg-card p-5">
          <SectionHeading title="Reports" description="Human review only. No automated takedowns." />
          <div className="mt-4 space-y-3">
            {reports.map((report) => (
              <div key={report.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="font-mono text-[9px] uppercase">{report.target_type}</Badge>
                  <p className="text-[12.5px] font-medium">{report.reason}</p>
                  <span className="font-mono text-[9.5px] text-muted-foreground">{formatDate(report.created_at)}</span>
                  <div className="ml-auto">
                    <StatusSelect
                      action={updateReportStatusAction}
                      id={report.id}
                      value={report.status}
                      label="Report status"
                      options={[
                        { value: "open", label: "Open" },
                        { value: "reviewing", label: "Reviewing" },
                        { value: "resolved", label: "Resolved" },
                        { value: "dismissed", label: "Dismissed" },
                      ]}
                    />
                  </div>
                </div>
                {report.target_preview ? (
                  <p className="mt-2 text-[12px] leading-5 text-foreground/85">{report.target_preview}</p>
                ) : null}
                {report.details ? (
                  <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">{report.details}</p>
                ) : null}
                <p className="mt-2 font-mono text-[9.5px] text-muted-foreground">
                  Reported by @{report.reporter?.username ?? "member"}
                </p>
                {report.target_type !== "user" ? (
                  <div className="mt-3 flex gap-2">
                    <ActionButton
                      action={setContentHiddenAction}
                      args={[report.target_type as "post" | "comment", report.target_id, true]}
                      size="xs"
                      variant="outline"
                      className="gap-1"
                    >
                      <EyeOff className="size-3" /> Hide content
                    </ActionButton>
                    <ActionButton
                      action={setContentHiddenAction}
                      args={[report.target_type as "post" | "comment", report.target_id, false]}
                      size="xs"
                      variant="ghost"
                      className="gap-1"
                    >
                      <Eye className="size-3" /> Restore
                    </ActionButton>
                  </div>
                ) : null}
              </div>
            ))}
            {!reports.length ? <EmptyState icon={Flag} title="No reports" description="The community has been behaving itself." /> : null}
          </div>
        </section>
      ) : null}

      {tab === "themes" ? (
        <section className="rounded-xl border border-border bg-card p-5">
          <SectionHeading title="Theme proposals" description="Move ideas from open to shortlisted to selected." />
          <div className="mt-4 space-y-3">
            {proposals.map((proposal) => (
              <div key={proposal.id} className="flex flex-wrap items-start gap-3 rounded-lg border border-border p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium">{proposal.title}</p>
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-5 text-muted-foreground">{proposal.description}</p>
                  <p className="mt-1 font-mono text-[9.5px] text-muted-foreground">
                    {proposal.vote_count} votes · @{proposal.proposer?.username ?? "member"}
                  </p>
                </div>
                <StatusSelect
                  action={updateThemeStatusAction}
                  id={proposal.id}
                  value={proposal.status}
                  label="Theme status"
                  options={[
                    { value: "open", label: "Open" },
                    { value: "shortlisted", label: "Shortlisted" },
                    { value: "selected", label: "Selected" },
                    { value: "archived", label: "Archived" },
                  ]}
                />
              </div>
            ))}
            {!proposals.length ? <EmptyState icon={Sparkles} title="No proposals yet" /> : null}
          </div>
        </section>
      ) : null}

      {tab === "ideas" ? (
        <section className="rounded-xl border border-border bg-card p-5">
          <SectionHeading title="Challenge suggestions" description="Ideas sent in by members." />
          <div className="mt-4 space-y-3">
            {suggestions.map((suggestion) => (
              <div key={suggestion.id} className="flex flex-wrap items-start gap-3 rounded-lg border border-border p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium">{suggestion.title}</p>
                  <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">{suggestion.description}</p>
                  <p className="mt-1 font-mono text-[9.5px] text-muted-foreground">
                    @{suggestion.author?.username ?? "member"} · {formatDate(suggestion.created_at)}
                  </p>
                </div>
                <StatusSelect
                  action={updateSuggestionStatusAction}
                  id={suggestion.id}
                  value={suggestion.status}
                  label="Suggestion status"
                  options={[
                    { value: "new", label: "New" },
                    { value: "reviewing", label: "Reviewing" },
                    { value: "accepted", label: "Accepted" },
                    { value: "declined", label: "Declined" },
                  ]}
                />
              </div>
            ))}
            {!suggestions.length ? <EmptyState icon={Lightbulb} title="No ideas yet" /> : null}
          </div>
        </section>
      ) : null}

      {tab === "members" ? (
        <section className="rounded-xl border border-border bg-card p-5">
          <SectionHeading title="Members" description={`${profiles.length} profiles. Roles change what people can do.`} />
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[12px]">
              <thead className="border-b border-border font-mono text-[9.5px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Member</th>
                  <th className="py-2 pr-3 font-medium">Joined</th>
                  <th className="py-2 text-right font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {profiles.map((profile) => (
                  <tr key={profile.id}>
                    <td className="py-2.5 pr-3">
                      <Link href={`/profile/${profile.username}`} className="flex items-center gap-2.5 hover:underline">
                        <UserAvatar name={profile.display_name} src={profile.avatar_url} size="sm" />
                        <span>
                          <span className="block font-medium">{profile.display_name}</span>
                          <span className="block font-mono text-[10px] text-muted-foreground">@{profile.username}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[10.5px] text-muted-foreground">{formatDate(profile.created_at)}</td>
                    <td className="py-2.5 text-right">
                      <StatusSelect
                        action={updateMemberRoleAction}
                        id={profile.id}
                        value={profile.role}
                        label={`Role for ${profile.display_name}`}
                        disabled={profile.id === viewer.id}
                        options={[
                          { value: "user", label: "User" },
                          { value: "moderator", label: "Moderator" },
                          { value: "admin", label: "Admin" },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === "announcements" ? (
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionHeading title="Announcements" description="Short notes members see in the app." />
            <AnnouncementDialog />
          </div>
          <div className="mt-4 space-y-3">
            {announcements.map((announcement) => (
              <div key={announcement.id} className="flex flex-wrap items-start gap-3 rounded-lg border border-border p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13px] font-medium">{announcement.title}</p>
                    <Badge variant="outline" className="font-mono text-[9px] uppercase">{announcement.kind}</Badge>
                    {!announcement.is_published ? <Badge variant="secondary" className="font-mono text-[9px] uppercase">Draft</Badge> : null}
                  </div>
                  <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">{announcement.body}</p>
                </div>
                <AnnouncementDialog announcement={announcement} />
                <ActionButton action={deleteAnnouncementAction} args={[announcement.id]} confirm={`Delete ${announcement.title}?`} variant="ghost" size="icon-xs" aria-label="Delete announcement">
                  <Trash2 className="size-3.5" />
                </ActionButton>
              </div>
            ))}
            {!announcements.length ? <EmptyState icon={Megaphone} title="No announcements" /> : null}
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <Button asChild variant="ghost" size="xs">
          <Link href="/dashboard">Back to today</Link>
        </Button>
        <span>·</span>
        <span>Changes here are recorded as real writes when Supabase is configured.</span>
      </div>
    </div>
  );
}
