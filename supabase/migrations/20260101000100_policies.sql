-- Make it shine — Row Level Security
-- Every table is protected. Authorization is enforced in the database, not in
-- the client. Staff checks use security-definer helpers from the init migration.

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.seasons enable row level security;
alter table public.challenges enable row level security;
alter table public.participations enable row level security;
alter table public.reflections enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.saved_challenges enable row level security;
alter table public.theme_proposals enable row level security;
alter table public.votes enable row level security;
alter table public.challenge_suggestions enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.announcements enable row level security;
alter table public.duo_invitations enable row level security;
alter table public.user_blocks enable row level security;

grant all on all tables in schema public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create policy "Profiles: public profiles are readable"
  on public.profiles for select
  to anon, authenticated
  using (is_public or id = (select auth.uid()) or public.is_staff());

create policy "Profiles: users insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy "Profiles: users update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

create policy "Profiles: admins delete profiles"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Categories & seasons
-- ---------------------------------------------------------------------------
create policy "Categories are public"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "Categories: admins manage"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Seasons are public"
  on public.seasons for select
  to anon, authenticated
  using (true);

create policy "Seasons: admins insert"
  on public.seasons for insert
  to authenticated
  with check (public.is_admin());

create policy "Seasons: admins update"
  on public.seasons for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Seasons: admins delete"
  on public.seasons for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Challenges
-- ---------------------------------------------------------------------------
create policy "Challenges: published are public"
  on public.challenges for select
  to anon, authenticated
  using (is_published or public.is_staff());

create policy "Challenges: staff insert"
  on public.challenges for insert
  to authenticated
  with check (public.is_staff());

create policy "Challenges: staff update"
  on public.challenges for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Challenges: staff delete"
  on public.challenges for delete
  to authenticated
  using (public.is_staff());

-- ---------------------------------------------------------------------------
-- Participations
-- ---------------------------------------------------------------------------
create policy "Participations: own, public activity, or staff"
  on public.participations for select
  to anon, authenticated
  using (
    user_id = (select auth.uid())
    or public.is_staff()
    or exists (
      select 1 from public.profiles p
      where p.id = participations.user_id and p.is_public and p.show_activity
    )
  );

create policy "Participations: users join published challenges"
  on public.participations for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.challenges c
      where c.id = challenge_id and c.is_published and c.starts_at <= now()
    )
  );

create policy "Participations: users update their own"
  on public.participations for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Participations: users delete their own"
  on public.participations for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Reflections — private by default
-- ---------------------------------------------------------------------------
create policy "Reflections: owner or explicitly public"
  on public.reflections for select
  to anon, authenticated
  using (
    user_id = (select auth.uid())
    or (
      is_public
      and exists (
        select 1 from public.profiles p
        where p.id = reflections.user_id and p.is_public and p.show_reflections
      )
    )
  );

create policy "Reflections: users create their own"
  on public.reflections for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Reflections: users update their own"
  on public.reflections for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Reflections: users delete their own"
  on public.reflections for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Community: posts, comments, reactions
-- ---------------------------------------------------------------------------
create policy "Posts: visible posts from visible profiles"
  on public.posts for select
  to anon, authenticated
  using (
    (not is_hidden or user_id = (select auth.uid()) or public.is_staff())
    and exists (
      select 1 from public.profiles p
      where p.id = posts.user_id
        and (p.is_public or p.id = (select auth.uid()) or public.is_staff())
    )
    and not exists (
      select 1 from public.user_blocks b
      where b.blocker_id = (select auth.uid()) and b.blocked_id = posts.user_id
    )
  );

create policy "Posts: users publish as themselves"
  on public.posts for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Posts: owners and staff update"
  on public.posts for update
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff())
  with check (user_id = (select auth.uid()) or public.is_staff());

create policy "Posts: owners and staff delete"
  on public.posts for delete
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "Comments: visible comments on visible posts"
  on public.comments for select
  to anon, authenticated
  using (
    (not is_hidden or user_id = (select auth.uid()) or public.is_staff())
    and exists (
      select 1 from public.posts p
      where p.id = comments.post_id
        and (not p.is_hidden or p.user_id = (select auth.uid()) or public.is_staff())
    )
    and exists (
      select 1 from public.profiles p
      where p.id = comments.user_id
        and (p.is_public or p.id = (select auth.uid()) or public.is_staff())
    )
    and not exists (
      select 1 from public.user_blocks b
      where b.blocker_id = (select auth.uid()) and b.blocked_id = comments.user_id
    )
  );

create policy "Comments: users comment as themselves"
  on public.comments for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.posts p
      where p.id = post_id and not p.is_hidden
    )
  );

create policy "Comments: owners and staff update"
  on public.comments for update
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff())
  with check (user_id = (select auth.uid()) or public.is_staff());

create policy "Comments: owners and staff delete"
  on public.comments for delete
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "Reactions are readable on visible posts"
  on public.reactions for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = reactions.post_id
        and (not p.is_hidden or p.user_id = (select auth.uid()) or public.is_staff())
    )
  );

create policy "Reactions: users react as themselves"
  on public.reactions for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.posts p
      where p.id = post_id and not p.is_hidden
    )
  );

create policy "Reactions: users remove their own"
  on public.reactions for delete
  to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- ---------------------------------------------------------------------------
-- Achievements
-- ---------------------------------------------------------------------------
create policy "Achievements are public"
  on public.achievements for select
  to anon, authenticated
  using (true);

create policy "Achievements: admins manage"
  on public.achievements for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "User achievements are public"
  on public.user_achievements for select
  to anon, authenticated
  using (true);

create policy "User achievements: admins grant"
  on public.user_achievements for insert
  to authenticated
  with check (public.is_admin());

create policy "User achievements: admins delete"
  on public.user_achievements for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Saved challenges, theme votes, suggestions
-- ---------------------------------------------------------------------------
create policy "Saved challenges: own rows"
  on public.saved_challenges for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Saved challenges: users save"
  on public.saved_challenges for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Saved challenges: users unsave"
  on public.saved_challenges for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Theme proposals are public"
  on public.theme_proposals for select
  to anon, authenticated
  using (true);

create policy "Theme proposals: members propose"
  on public.theme_proposals for insert
  to authenticated
  with check (created_by = (select auth.uid()));

create policy "Theme proposals: admins update"
  on public.theme_proposals for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Theme proposals: admins delete"
  on public.theme_proposals for delete
  to authenticated
  using (public.is_admin());

create policy "Votes: users see their own"
  on public.votes for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "Votes: members vote once per proposal"
  on public.votes for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.theme_proposals tp
      where tp.id = proposal_id and tp.status in ('open', 'shortlisted')
    )
  );

create policy "Votes: users remove their own vote"
  on public.votes for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Suggestions: own or staff"
  on public.challenge_suggestions for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "Suggestions: members suggest"
  on public.challenge_suggestions for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Suggestions: staff review"
  on public.challenge_suggestions for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Suggestions: admins delete"
  on public.challenge_suggestions for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Notifications, reports, announcements, duo, blocks
-- ---------------------------------------------------------------------------
create policy "Notifications: own rows"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Notifications: own rows update"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Notifications: own rows delete"
  on public.notifications for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Notifications: admins insert"
  on public.notifications for insert
  to authenticated
  with check (public.is_admin());

create policy "Reports: reporters and staff"
  on public.reports for select
  to authenticated
  using (reporter_id = (select auth.uid()) or public.is_staff());

create policy "Reports: members report"
  on public.reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()));

create policy "Reports: staff resolve"
  on public.reports for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "Reports: admins delete"
  on public.reports for delete
  to authenticated
  using (public.is_admin());

create policy "Announcements: published are public"
  on public.announcements for select
  to anon, authenticated
  using (is_published or public.is_staff());

create policy "Announcements: admins insert"
  on public.announcements for insert
  to authenticated
  with check (public.is_admin());

create policy "Announcements: admins update"
  on public.announcements for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Announcements: admins delete"
  on public.announcements for delete
  to authenticated
  using (public.is_admin());

create policy "Duo invitations: parties only"
  on public.duo_invitations for select
  to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));

create policy "Duo invitations: members invite"
  on public.duo_invitations for insert
  to authenticated
  with check (sender_id = (select auth.uid()));

create policy "Duo invitations: recipients respond"
  on public.duo_invitations for update
  to authenticated
  using (recipient_id = (select auth.uid()) or sender_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()) or sender_id = (select auth.uid()));

create policy "Duo invitations: parties delete"
  on public.duo_invitations for delete
  to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));

create policy "Blocks: own list"
  on public.user_blocks for select
  to authenticated
  using (blocker_id = (select auth.uid()));

create policy "Blocks: users block"
  on public.user_blocks for insert
  to authenticated
  with check (blocker_id = (select auth.uid()));

create policy "Blocks: users unblock"
  on public.user_blocks for delete
  to authenticated
  using (blocker_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Storage buckets & policies
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('post-images', 'post-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Avatars are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users update their own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users delete their own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Post images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'post-images');

create policy "Users upload their own post images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users update their own post images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users delete their own post images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
