-- FRI Hub — name the person in the audit log, not their company
--
-- 0016 labelled the actor the same way it labels a subject: company name
-- first, falling back to the person's name. That reads correctly for the
-- subject of an entry — "someone opened Kristallthornet" — but wrongly for
-- the actor, where the whole point is which person did it. Sylvia's row
-- carries the company name E-Commerce Park of Scandinavia, so every entry
-- she made was attributed to the organisation rather than to her.
--
-- Safe to run more than once.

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
  -- The person's own name, which is what "who did this" means. Company is
  -- the right label for the subject of an entry, not for the actor.
  select id, coalesce(nullif(full_name, ''), email)
    into v_actor, v_label
    from participants
   where auth_user_id = auth.uid();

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

-- Correct the label on entries already written. This renames who an entry
-- points at; it does not remove or alter any event. Entries whose actor has
-- since been deleted keep whatever label they were written with, which is
-- the reason the column is stored rather than joined.
update audit_log a
   set actor_label = coalesce(nullif(p.full_name, ''), p.email)
  from participants p
 where p.id = a.actor_participant_id
   and a.actor_label is distinct from coalesce(nullif(p.full_name, ''), p.email);

select
  (select count(*) from pg_proc where proname = 'record_audit')  as function_installed,
  (select count(*) from audit_log)                               as entries;
