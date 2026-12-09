-- FRI Hub — audit log
--
-- "Who looked at this, and when." Until now the hub could not answer that, and
-- it is the first question a larger company's IT department asks.
--
-- Two design points worth keeping:
--
-- 1. Append-only, including for admins. There is a select policy and no insert,
--    update or delete policy at all, so the only way a row gets written is
--    record_audit() below, and no signed-in account can rewrite history. An
--    admin can read the log; an admin cannot quietly edit their own entry.
--
-- 2. The actor and subject are also stored as text. Removing a participant
--    nulls the reference, and a log that forgets who did what the moment
--    someone leaves is not a log.

create table audit_log (
  id                   bigserial primary key,
  at                   timestamptz not null default now(),
  actor_participant_id uuid references participants(id) on delete set null,
  actor_label          text not null,
  action               text not null,
  subject_type         text,
  subject_id           uuid,
  subject_label        text,
  detail               jsonb not null default '{}'::jsonb
);

create index audit_log_at_idx      on audit_log (at desc);
create index audit_log_actor_idx   on audit_log (actor_participant_id);
create index audit_log_subject_idx on audit_log (subject_type, subject_id);

alter table audit_log enable row level security;

-- Read: staff only. Deliberately no write policies — see note 1 above.
create policy audit_read_admin on audit_log for select to authenticated
  using (is_admin());

/**
 * The only door into the log. SECURITY DEFINER so an ordinary participant can
 * record that they opened a colleague's profile without being able to write
 * anything else, or to write it as somebody else: the actor is taken from
 * auth.uid(), never from the caller's arguments.
 */
create or replace function public.record_audit(
  p_action       text,
  p_subject_type text  default null,
  p_subject_id   uuid  default null,
  p_subject_label text default null,
  p_detail       jsonb default '{}'::jsonb
) returns void language plpgsql security definer set search_path = public as $fn$
declare
  v_actor uuid;
  v_label text;
begin
  select id, coalesce(nullif(company_name, ''), full_name)
    into v_actor, v_label
    from participants
   where auth_user_id = auth.uid();

  -- No participant row means nothing to attribute this to; the callback in
  -- app/auth/confirm is already turning that session away.
  if v_actor is null then
    return;
  end if;

  insert into audit_log (
    actor_participant_id, actor_label, action,
    subject_type, subject_id, subject_label, detail
  )
  values (
    v_actor, v_label, p_action,
    p_subject_type, p_subject_id, p_subject_label, coalesce(p_detail, '{}'::jsonb)
  );
end;
$fn$;

grant execute on function
  public.record_audit(text, text, uuid, text, jsonb) to authenticated;

-- Report.
select
  (select count(*) from pg_policies where tablename = 'audit_log')          as policies_installed,
  (select count(*) from pg_proc where proname = 'record_audit')             as function_installed,
  (select count(*) from audit_log)                                          as entries;
