-- FRI Hub — admins are not members of cohorts, they are above them
--
-- Every policy already bypasses the cohort rules for an admin, so this does
-- not change what staff can read. What it changes is that staff no longer need
-- a membership row at all: being an admin is the permission, and nobody has to
-- remember to tick a box each time a cohort is created.

-- Staff do not belong to cohorts.
delete from cohort_members cm
 using participants p
 where p.id = cm.participant_id
   and p.role = 'admin';

-- And the trigger stops creating rows for them, including when someone is
-- promoted to admin after the fact.
create or replace function public.sync_home_cohort_membership()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  if new.role = 'admin' then
    -- Promotion to admin drops the memberships; the is_admin() bypass in every
    -- policy already grants more than any membership could.
    delete from cohort_members where participant_id = new.id;
    return new;
  end if;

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
  after insert or update of home_cohort_id, role on participants
  for each row execute function public.sync_home_cohort_membership();

-- my_cohort_ids drives what the pages show. For staff that is every cohort,
-- so a new cohort is visible the moment it is created.
create or replace function public.my_cohort_ids()
returns setof uuid language sql stable security definer set search_path = public as $fn$
  select c.id from cohorts c where public.is_admin()
  union
  select cm.cohort_id
    from cohort_members cm
    join participants p on p.id = cm.participant_id
   where p.auth_user_id = auth.uid();
$fn$;

select
  (select count(*) from cohort_members) as memberships_remaining,
  (select count(*) from cohort_members cm join participants p on p.id = cm.participant_id
    where p.role = 'admin') as admin_memberships_left,
  (select count(*) from participants where role = 'participant') as participants;
