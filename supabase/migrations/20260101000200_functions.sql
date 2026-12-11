-- Make it shine — functions, guards, notifications and achievements
-- These run as security definer so background bookkeeping can insert rows that
-- normal users are not allowed to insert directly.

-- ---------------------------------------------------------------------------
-- Signup: create a profile from auth metadata, with a safe unique username
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
  candidate citext;
  suffix integer := 0;
begin
  base_name := lower(coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(coalesce(new.email, 'member'), '@', 1),
    'member'
  ));
  base_name := regexp_replace(base_name, '[^a-z0-9_-]', '', 'g');
  if length(base_name) < 3 then
    base_name := 'member';
  end if;
  base_name := left(base_name, 20);

  candidate := base_name;
  while exists (select 1 from public.profiles where username = candidate) loop
    suffix := suffix + 1;
    candidate := (base_name || suffix::text)::citext;
  end loop;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    candidate,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), initcap(base_name)), 60)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Profile guards: users cannot promote themselves or change another identity
-- ---------------------------------------------------------------------------
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.id <> old.id then
    raise exception 'A profile id cannot be changed';
  end if;

  if (select auth.uid()) is not null and new.role <> old.role and not public.is_admin() then
    raise exception 'Only administrators can change roles';
  end if;

  return new;
end;
$$;

create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------------
-- Participation timestamps
-- ---------------------------------------------------------------------------
create or replace function public.set_participation_timestamps()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'in_progress' and new.started_at is null then
    new.started_at = now();
  elsif new.status = 'completed' then
    new.started_at = coalesce(new.started_at, now());
    new.completed_at = coalesce(new.completed_at, now());
  elsif new.status = 'not_started' then
    new.started_at = null;
    new.completed_at = null;
  end if;
  return new;
end;
$$;

create trigger set_participation_timestamps
  before insert or update on public.participations
  for each row execute function public.set_participation_timestamps();

-- ---------------------------------------------------------------------------
-- Staff moderation guards
-- ---------------------------------------------------------------------------
create or replace function public.guard_post_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select auth.uid()) is not null
     and old.user_id <> (select auth.uid())
     and public.is_staff()
     and (
       new.body is distinct from old.body
       or new.image_url is distinct from old.image_url
       or new.challenge_id is distinct from old.challenge_id
     ) then
    raise exception 'Moderators can hide posts, but cannot rewrite another member''s words';
  end if;
  return new;
end;
$$;

create trigger guard_post_edit
  before update on public.posts
  for each row execute function public.guard_post_edit();

create or replace function public.guard_comment_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select auth.uid()) is not null
     and old.user_id <> (select auth.uid())
     and public.is_staff()
     and new.body is distinct from old.body then
    raise exception 'Moderators can hide comments, but cannot rewrite another member''s words';
  end if;
  return new;
end;
$$;

create trigger guard_comment_edit
  before update on public.comments
  for each row execute function public.guard_comment_edit();

-- ---------------------------------------------------------------------------
-- Announcement publishing timestamps
-- ---------------------------------------------------------------------------
create or replace function public.set_announcement_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.is_published and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end;
$$;

create trigger set_announcement_published_at
  before insert or update on public.announcements
  for each row execute function public.set_announcement_published_at();

-- ---------------------------------------------------------------------------
-- Reports: stamp resolution and notify the reporter
-- ---------------------------------------------------------------------------
create or replace function public.resolve_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('resolved', 'dismissed') and old.status is distinct from new.status then
    new.resolved_at = coalesce(new.resolved_at, now());
    new.resolved_by = coalesce(new.resolved_by, (select auth.uid()));

    insert into public.notifications (user_id, type, title, body, link)
    values (
      new.reporter_id,
      'system',
      'Your report was reviewed',
      case when new.status = 'resolved' then 'Thanks — the moderation team took action.' else 'Thanks — the moderation team reviewed this and took no action.' end,
      '/notifications'
    );
  end if;
  return new;
end;
$$;

create trigger resolve_report
  before update on public.reports
  for each row execute function public.resolve_report();

-- ---------------------------------------------------------------------------
-- Achievement engine
-- ---------------------------------------------------------------------------
create or replace function public.award_achievement(p_user uuid, p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  achievement_id uuid;
begin
  select id into achievement_id from public.achievements where code = p_code;
  if achievement_id is null then
    return;
  end if;

  insert into public.user_achievements (user_id, achievement_id)
  values (p_user, achievement_id)
  on conflict (user_id, achievement_id) do nothing;

  if found then
    insert into public.notifications (user_id, type, title, body, link)
    select p_user, 'achievement', 'You earned ' || a.name, a.description, '/profile/' || p.username
    from public.achievements a
    join public.profiles p on p.id = p_user
    where a.id = achievement_id;
  end if;
end;
$$;

create or replace function public.check_achievements(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  completed integer;
  dailies integer;
  experiences integer;
  reflection_count integer;
  helpful_count integer;
begin
  select count(*) into completed
  from public.participations
  where user_id = p_user and status = 'completed';

  if completed >= 1 then
    perform public.award_achievement(p_user, 'first_step');
  end if;

  select count(*) into dailies
  from public.participations p
  join public.challenges c on c.id = p.challenge_id
  where p.user_id = p_user and p.status = 'completed' and c.kind = 'daily';

  if dailies >= 7 then
    perform public.award_achievement(p_user, 'consistent');
  end if;

  select count(*) into experiences
  from public.participations p
  join public.challenges c on c.id = p.challenge_id
  join public.categories cat on cat.id = c.category_id
  where p.user_id = p_user and p.status = 'completed' and cat.slug = 'new-experiences';

  if experiences >= 5 then
    perform public.award_achievement(p_user, 'explorer');
  end if;

  select count(*) into reflection_count
  from public.reflections
  where user_id = p_user;

  if reflection_count >= 4 then
    perform public.award_achievement(p_user, 'reflector');
  end if;

  select count(*) into helpful_count
  from public.reactions r
  join public.posts po on po.id = r.post_id
  where po.user_id = p_user and r.kind = 'helpful';

  if helpful_count >= 10 then
    perform public.award_achievement(p_user, 'community_hero');
  end if;

  if exists (
    select 1
    from public.seasons s
    where (
      select count(*)
      from public.challenges c
      where c.season_id = s.id and c.kind = 'weekly' and c.is_published
    ) >= 4
    and not exists (
      select 1
      from public.challenges c
      where c.season_id = s.id
        and c.kind = 'weekly'
        and c.is_published
        and not exists (
          select 1 from public.participations p
          where p.user_id = p_user and p.challenge_id = c.id and p.status = 'completed'
        )
    )
  ) then
    perform public.award_achievement(p_user, 'season_finisher');
  end if;
end;
$$;

create or replace function public.on_participation_completed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'completed' then
    perform public.check_achievements(new.user_id);
  end if;
  return new;
end;
$$;

create trigger on_participation_completed
  after insert or update of status on public.participations
  for each row execute function public.on_participation_completed();

create or replace function public.on_reflection_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.check_achievements(new.user_id);
  return new;
end;
$$;

create trigger on_reflection_created
  after insert on public.reflections
  for each row execute function public.on_reflection_created();

create or replace function public.on_helpful_reaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_author uuid;
begin
  if new.kind = 'helpful' then
    select user_id into post_author from public.posts where id = new.post_id;
    if post_author is not null then
      perform public.check_achievements(post_author);
    end if;
  end if;
  return new;
end;
$$;

create trigger on_helpful_reaction
  after insert on public.reactions
  for each row execute function public.on_helpful_reaction();

-- ---------------------------------------------------------------------------
-- Notifications for community activity
-- ---------------------------------------------------------------------------
create or replace function public.notify_post_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_author uuid;
  actor_name text;
begin
  select p.user_id, pr.display_name
    into post_author, actor_name
  from public.posts p
  join public.profiles pr on pr.id = new.user_id
  where p.id = new.post_id;

  if post_author is not null and post_author <> new.user_id then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      post_author,
      'comment',
      actor_name || ' commented on your post',
      left(new.body, 140),
      '/community/' || new.post_id
    );
  end if;
  return new;
end;
$$;

create trigger notify_post_comment
  after insert on public.comments
  for each row execute function public.notify_post_comment();

create or replace function public.notify_post_reaction()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_author uuid;
  actor_name text;
  post_title text;
begin
  select p.user_id, pr.display_name, left(p.body, 60)
    into post_author, actor_name, post_title
  from public.posts p
  join public.profiles pr on pr.id = new.user_id
  where p.id = new.post_id;

  if post_author is not null and post_author <> new.user_id then
    insert into public.notifications (user_id, type, title, body, link)
    values (
      post_author,
      'reaction',
      actor_name || ' reacted to your post',
      'On “' || coalesce(post_title, 'your post') || '”',
      '/community/' || new.post_id
    );
  end if;
  return new;
end;
$$;

create trigger notify_post_reaction
  after insert on public.reactions
  for each row execute function public.notify_post_reaction();

create or replace function public.notify_duo_invitation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_name text;
begin
  select display_name into actor_name from public.profiles where id = new.sender_id;
  insert into public.notifications (user_id, type, title, body, link)
  values (
    new.recipient_id,
    'duo',
    coalesce(actor_name, 'Someone') || ' invited you to a duo challenge',
    coalesce(new.message, 'Open your notifications to respond.'),
    '/notifications'
  );
  return new;
end;
$$;

create trigger notify_duo_invitation
  after insert on public.duo_invitations
  for each row execute function public.notify_duo_invitation();

create or replace function public.notify_announcement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_published
     and (tg_op = 'INSERT' or (tg_op = 'UPDATE' and not old.is_published)) then
    insert into public.notifications (user_id, type, title, body, link)
    select p.id, 'announcement', new.title, left(new.body, 140), '/dashboard'
    from public.profiles p
    where new.created_by is null or p.id <> new.created_by;
  end if;
  return new;
end;
$$;

create trigger notify_announcement
  after insert or update of is_published on public.announcements
  for each row execute function public.notify_announcement();

-- ---------------------------------------------------------------------------
-- Leaderboards (privacy-aware, aggregate-only)
-- ---------------------------------------------------------------------------
create or replace function public.get_leaderboard(p_kind text, p_limit integer default 20)
returns table (
  user_id uuid,
  username citext,
  display_name text,
  avatar_url text,
  value bigint,
  unit text
)
language sql
stable
security definer
set search_path = public
as $$
  with eligible as (
    select p.id, p.username, p.display_name, p.avatar_url
    from public.profiles p
    where p.is_public and p.show_activity
  ),
  stats as (
    select
      e.id,
      e.username,
      e.display_name,
      e.avatar_url,
      case p_kind
        when 'consistent' then (
          select count(distinct date_trunc('week', p.completed_at))
          from public.participations p
          where p.user_id = e.id
            and p.status = 'completed'
            and p.completed_at > now() - interval '56 days'
        )
        when 'completed' then (
          select count(*)
          from public.participations p
          where p.user_id = e.id and p.status = 'completed'
        )
        when 'helpful' then (
          select count(*)
          from public.reactions r
          join public.posts po on po.id = r.post_id
          where po.user_id = e.id and r.kind = 'helpful' and not po.is_hidden
        )
        when 'creative' then (
          select count(*)
          from public.participations p
          join public.challenges c on c.id = p.challenge_id
          join public.categories cat on cat.id = c.category_id
          where p.user_id = e.id and p.status = 'completed' and cat.slug = 'creativity'
        )
        else 0
      end as value
    from eligible e
  )
  select
    s.id,
    s.username,
    s.display_name,
    s.avatar_url,
    s.value,
    case p_kind
      when 'consistent' then 'weeks active'
      when 'completed' then 'challenges'
      when 'helpful' then 'helpful reactions'
      else 'creative works'
    end
  from stats s
  where s.value > 0
  order by s.value desc, s.display_name asc
  limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

revoke all on function public.get_leaderboard(text, integer) from public;
grant execute on function public.get_leaderboard(text, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Theme proposals with aggregate vote counts (votes themselves stay private)
-- ---------------------------------------------------------------------------
create or replace function public.get_theme_proposals()
returns table (
  id uuid,
  title text,
  description text,
  created_by uuid,
  status public.theme_status,
  created_at timestamptz,
  vote_count bigint,
  has_voted boolean,
  proposer_username citext,
  proposer_display_name text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    tp.id,
    tp.title,
    tp.description,
    tp.created_by,
    tp.status,
    tp.created_at,
    (select count(*) from public.votes v where v.proposal_id = tp.id),
    exists (
      select 1 from public.votes v
      where v.proposal_id = tp.id and v.user_id = (select auth.uid())
    ),
    p.username,
    p.display_name
  from public.theme_proposals tp
  left join public.profiles p on p.id = tp.created_by
  where tp.status <> 'archived' or public.is_staff()
  order by tp.created_at desc;
$$;

revoke all on function public.get_theme_proposals() from public;
grant execute on function public.get_theme_proposals() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Meeting point: make sure the app role can always read achievements
-- ---------------------------------------------------------------------------
grant select on public.achievements to anon, authenticated;
grant select on public.user_achievements to anon, authenticated;
