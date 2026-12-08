-- FRI Hub — a participant can belong to more than one cohort
--
-- The first migration flagged this as the assumption most likely to be wrong:
-- "Assumed each participant belongs to exactly one cohort for their whole time
-- in the programme. Correct this if a participant can ever formally belong to
-- two cohorts at once." It is wrong, and here is why.
--
-- The programme runs a year with two intakes, so every autumn the spring
-- intake is halfway through and sits in the same room as the new arrivals.
-- Under one-cohort-per-person those two groups were invisible to each other:
-- not in the directory, not in each other's Focus Circle, sharing a table and
-- a Tuesday while the app pretended they were strangers.
--
-- home_cohort_id stays, and still means the intake someone joined with — it is
-- what the hub shows next to their name and which Slack channel is theirs.
-- Membership, which decides what they can SEE, moves to cohort_members, and a
-- trigger guarantees the intake cohort is always one of the memberships, so
-- the two can never contradict each other.

create table cohort_members (
  participant_id uuid not null references participants(id) on delete cascade,
  cohort_id      uuid not null references cohorts(id) on delete cascade,
  added_at       timestamptz not null default now(),
  primary key (participant_id, cohort_id)
);

create index cohort_members_cohort_idx on cohort_members(cohort_id);

-- Everyone keeps the access they have today.
insert into cohort_members (participant_id, cohort_id)
select id, home_cohort_id from participants where home_cohort_id is not null
on conflict do nothing;

-- The intake cohort is always a membership, however it is set.
create or replace function public.sync_home_cohort_membership()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  if new.home_cohort_id is not null then
    insert into cohort_members (participant_id, cohort_id)
    values (new.id, new.home_cohort_id)
    on conflict do nothing;
  end if;
  return new;
end;
$fn$;

drop trigger if exists participants_sync_home_cohort on participants;
create trigger participants_sync_home_cohort
  after insert or update of home_cohort_id on participants
  for each row execute function public.sync_home_cohort_membership();

-- ---------------------------------------------------------------- helpers

/** Every cohort the caller belongs to, not just the one they joined with. */
create or replace function public.my_cohort_ids()
returns setof uuid language sql stable security definer set search_path = public as $fn$
  select cm.cohort_id
    from cohort_members cm
    join participants p on p.id = cm.participant_id
   where p.auth_user_id = auth.uid();
$fn$;

/** True when that participant shares at least one cohort with the caller. */
create or replace function public.shares_any_cohort(p_participant uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select exists (
    select 1
      from cohort_members theirs
      join cohort_members mine on mine.cohort_id = theirs.cohort_id
      join participants me on me.id = mine.participant_id
     where theirs.participant_id = p_participant
       and me.auth_user_id = auth.uid()
  );
$fn$;

grant execute on function public.my_cohort_ids(), public.shares_any_cohort(uuid)
  to authenticated;

-- ---------------------------------------------------------------- RLS

alter table cohort_members enable row level security;

create policy cohort_members_read on cohort_members for select to authenticated
  using (is_admin() or cohort_id in (select my_cohort_ids()));

create policy cohort_members_admin_write on cohort_members for all to authenticated
  using (is_admin()) with check (is_admin());

-- Every rule that asked "your one cohort" now asks "any of your cohorts".

drop policy if exists cohorts_read on cohorts;
create policy cohorts_read on cohorts for select to authenticated
  using (is_admin() or id in (select my_cohort_ids()));

drop policy if exists participants_read on participants;
create policy participants_read on participants for select to authenticated
  using (
    is_admin()
    or auth_user_id = auth.uid()
    or shares_any_cohort(id)
  );

create or replace function public.can_read_session(p_session uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select public.is_admin() or exists (
    select 1
      from session_cohorts sc
      join sessions s on s.id = sc.session_id
     where sc.session_id = p_session
       and sc.cohort_id in (select public.my_cohort_ids())
       and s.status = 'confirmed'
  );
$fn$;

drop policy if exists session_cohorts_read on session_cohorts;
create policy session_cohorts_read on session_cohorts for select to authenticated
  using (is_admin() or cohort_id in (select my_cohort_ids()));

drop policy if exists knowledge_read on knowledge_hub_items;
create policy knowledge_read on knowledge_hub_items for select to authenticated
  using (
    is_admin()
    or cohort_id in (select my_cohort_ids())
    or (cohort_id is null and program_id = current_program_id())
  );

drop policy if exists benefits_read on benefits;
create policy benefits_read on benefits for select to authenticated
  using (
    is_admin()
    or (
      is_published
      and (cohort_id in (select my_cohort_ids())
           or (cohort_id is null and program_id = current_program_id()))
    )
  );

drop policy if exists checkins_read_cohort on focus_circle_checkins;
create policy checkins_read_cohort on focus_circle_checkins for select to authenticated
  using (
    is_admin()
    or participant_id = current_participant_id()
    or shares_any_cohort(participant_id)
  );

-- Report.
select
  (select count(*) from cohort_members) as memberships_created,
  (select count(*) from participants where home_cohort_id is not null) as participants_with_intake,
  (select count(*) from pg_proc where proname in ('my_cohort_ids','shares_any_cohort')) as helpers_installed;
