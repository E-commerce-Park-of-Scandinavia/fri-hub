-- FRI Hub — one-year retention, by anonymising rather than deleting
--
-- The policy: what the hub holds about a participant is kept while they are on
-- the programme and for one year afterwards. Programme statistics with the
-- names taken off outlive that, because they are no longer about an
-- identifiable person.
--
-- So this does not delete the row. Deleting it would cascade through
-- attendance and KPI entries and take the statistics with it — the opposite of
-- what was asked for. Instead the person is removed from the row and the
-- countable facts are left behind.
--
-- Removed outright: the free text they wrote about themselves and their
-- business, their Focus Circle reflections, their questionnaire answers, their
-- contact details and their photo.
--
-- Kept: which cohort, attendance, and the monthly figures — none of which say
-- who they are once the row no longer names anyone.
--
-- The audit log is treated carefully. Entries are never removed: the record of
-- who looked at what has to stay intact or it is not an audit log. But the
-- denormalised labels hold a name, so those are replaced. The events survive;
-- the person does not.
--
-- Safe to run more than once.

alter table participants
  add column if not exists anonymised_at timestamptz;

comment on column participants.anonymised_at is
  'Set when the one-year retention period was applied. A row with this set holds no personal data; it exists so attendance and KPI history still count towards programme statistics.';

create or replace function public.anonymise_participant(p_id uuid)
returns void language plpgsql security definer set search_path = public as $fn$
declare
  v_auth uuid;
begin
  if not public.is_admin() then
    raise exception 'Only an admin may do this';
  end if;

  select auth_user_id into v_auth from participants where id = p_id;

  -- What they wrote, rather than what can be counted.
  delete from focus_circle_checkins   where participant_id = p_id;
  delete from questionnaire_responses where participant_id = p_id;

  -- Names in the audit log, but never the entries themselves.
  update audit_log set subject_label = 'Former participant'
   where subject_id = p_id and subject_label is not null;
  update audit_log set actor_label = 'Former participant'
   where actor_participant_id = p_id;

  -- An absence reason is free text written by staff and has been used to
  -- record illness, so it goes; whether they were there is a countable fact
  -- and stays.
  update session_attendance set note = null where participant_id = p_id;

  update participants set
    full_name              = 'Former participant',
    -- Unique and unroutable: the column is NOT NULL and carries a unique
    -- index, and nothing should ever be delivered to it.
    email                  = 'anonymised+' || p_id::text || '@invalid',
    phone                  = null,
    company_name           = null,
    company_website        = null,
    instagram_url          = null,
    tiktok_url             = null,
    facebook_url           = null,
    photo_url              = null,
    what_company_does      = null,
    why_started            = null,
    proud_of               = null,
    biggest_challenge      = null,
    good_at                = null,
    hope_to_get_from_group = null,
    status                 = 'alumni',
    auth_user_id           = null,
    anonymised_at          = now()
  where id = p_id;

  -- Their login, so the address cannot be used to sign in again.
  if v_auth is not null then
    delete from auth.users where id = v_auth;
  end if;
end;
$fn$;

grant execute on function public.anonymise_participant(uuid) to authenticated;

select
  (select count(*) from information_schema.columns
    where table_name = 'participants' and column_name = 'anonymised_at') as column_added,
  (select count(*) from pg_proc where proname = 'anonymise_participant')  as function_installed,
  (select count(*) from participants where anonymised_at is not null)     as already_anonymised;
