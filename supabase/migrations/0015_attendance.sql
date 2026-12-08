-- FRI Hub — attendance
--
-- Replaces the register columns in the Google Sheet. Three states, not two:
-- a sheet of ticks and blanks cannot tell someone who was in hospital from
-- someone who could not be bothered, and every number built on it is unfair
-- to the first person.
--
--   present  — in the room. note is free text, for "left early"
--   excused  — away and said why. The note is required, and this never counts
--              against them anywhere in the hub
--   missed   — away with no reason recorded
--
-- No row at all means no register was taken that day. That is how co-working
-- days stay out of the arithmetic without anyone configuring anything: a
-- participant's denominator is simply the number of rows they have, so a
-- drop-in Tuesday nobody registers cannot dilute anybody's figure.

create type attendance_state as enum ('present', 'excused', 'missed');

create table session_attendance (
  session_id     uuid not null references sessions(id) on delete cascade,
  participant_id uuid not null references participants(id) on delete cascade,
  state          attendance_state not null,
  note           text,
  recorded_at    timestamptz not null default now(),
  recorded_by    uuid references participants(id) on delete set null,
  primary key (session_id, participant_id)
);

create index session_attendance_participant_idx
  on session_attendance(participant_id);

-- ---------------------------------------------------------------- RLS
--
-- Deliberately NOT shares_any_cohort. The directory and the Focus Circle are
-- shared between cohorts on purpose; attendance is not. Peers seeing each
-- other's absences is how a number meant to support someone turns into a
-- quiet humiliation. Your own row, or staff.

alter table session_attendance enable row level security;

create policy attendance_read_own on session_attendance for select to authenticated
  using (is_admin() or participant_id = current_participant_id());

create policy attendance_admin_write on session_attendance for all to authenticated
  using (is_admin()) with check (is_admin());

-- Report.
select
  (select count(*) from pg_policies
    where tablename = 'session_attendance')            as policies_installed,
  (select count(*) from session_attendance)            as rows_recorded,
  (select count(*) from participants
    where role = 'participant' and status = 'active')  as active_participants;
