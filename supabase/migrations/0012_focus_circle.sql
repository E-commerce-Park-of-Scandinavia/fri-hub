-- FRI Hub — Focus Circle: a win, a need, a goal check, and a shared view
--
-- The significant change is the last one: check-ins were private to their
-- author (plus admins) and are now readable by everyone in the same cohort.
-- Sylvia asked for this explicitly on 2026-12-08. It is a one-way door — once
-- the group has read each other's check-ins it cannot be taken back — so it is
-- recorded here rather than left as an unexplained policy swap.
--
-- No "rounds" table: a round is a session whose agenda holds a Focus Circle,
-- which is already how the form finds the open one. One source of truth.

create type need_tag as enum (
  'intro', 'feedback', 'skill', 'supplier', 'customer', 'tool', 'decision', 'other'
);

create type need_status  as enum ('open', 'resolved');
create type goal_outcome as enum ('hit', 'partly', 'missed');

alter table focus_circle_checkins
  -- Required by the form, nullable here: rows written before today have none.
  add column if not exists win                   text,
  add column if not exists need                  text,
  add column if not exists need_tag              need_tag,
  add column if not exists need_state            need_status not null default 'open',
  -- How the previous round's commitment actually went.
  add column if not exists previous_outcome      goal_outcome,
  add column if not exists previous_outcome_note text;

create index if not exists checkins_need_idx
  on focus_circle_checkins(need_state)
  where need is not null;

-- ---------------------------------------------------------------- visibility

-- Same shape as the directory rule: your cohort, nobody else's. SECURITY
-- DEFINER so the policy does not re-enter participants' own policies.
create or replace function public.shares_my_cohort(p_participant uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select exists (
    select 1
      from participants them, participants me
     where them.id = p_participant
       and me.auth_user_id = auth.uid()
       and them.home_cohort_id is not null
       and them.home_cohort_id = me.home_cohort_id
  );
$fn$;

grant execute on function public.shares_my_cohort(uuid) to authenticated;

-- Reading widens to the cohort. Writing does not: the own-row insert, update
-- and delete policies from 0002 are untouched, so nobody can edit anyone
-- else's check-in, only read it.
drop policy if exists checkins_read_own on focus_circle_checkins;

create policy checkins_read_cohort on focus_circle_checkins for select to authenticated
  using (
    is_admin()
    or participant_id = current_participant_id()
    or shares_my_cohort(participant_id)
  );

-- Report what the change did.
select
  (select count(*) from pg_policies
    where tablename = 'focus_circle_checkins' and policyname = 'checkins_read_cohort') as read_policy_installed,
  (select count(*) from information_schema.columns
    where table_name = 'focus_circle_checkins'
      and column_name in ('win','need','need_tag','need_state','previous_outcome','previous_outcome_note')) as new_columns,
  (select count(*) from focus_circle_checkins) as existing_checkins;
