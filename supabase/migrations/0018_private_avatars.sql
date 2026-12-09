-- FRI Hub — put participant photos behind the login
--
-- The avatars bucket was public, which in Supabase means the object endpoint
-- serves it to anyone with the link, with no session and no policy check. The
-- rest of a participant's profile is restricted to their own cohort, so the
-- photo was the one field that leaked past that. Verified before this change:
-- fetching a real participant's photo with no credentials returned 200.
--
-- The logos bucket is left public on purpose. It holds the logos of the
-- companies behind the member benefits — corporate marks, not people — and
-- signing those would add machinery for no privacy gain.
--
-- Safe to run more than once.

-- 1. Stop the public endpoint serving avatars.
update storage.buckets set public = false where id = 'avatars';

-- 2. photo_url held a full public URL, which stops resolving the moment the
--    bucket is private. Keep the object path instead and let the app sign it
--    per request. Values that are already paths are left alone.
update participants
   set photo_url = regexp_replace(
         split_part(photo_url, '?', 1),
         '^.*/storage/v1/object/public/avatars/',
         ''
       )
 where photo_url is not null
   and photo_url like '%/storage/v1/object/public/avatars/%';

-- 3. Who may see a photo is the same question as who may see the profile it
--    belongs to, so this mirrors participants_read rather than inventing a
--    second rule that could drift away from it. Uploads are stored under
--    <auth user id>/avatar.<ext>, so the first path segment identifies the
--    owner.
drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects for select to authenticated
using (
  bucket_id = 'avatars'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1
        from public.participants p
       where p.auth_user_id::text = (storage.foldername(name))[1]
         and (public.is_admin() or public.shares_any_cohort(p.id))
    )
  )
);

-- 4. You may only write into your own folder, so nobody can replace another
--    participant's photo or litter the bucket.
drop policy if exists avatars_write_own on storage.objects;
create policy avatars_write_own on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects for update to authenticated
using (
  bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects for delete to authenticated
using (
  bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text
);

select
  (select public from storage.buckets where id = 'avatars')            as avatars_public,
  (select count(*) from pg_policies
    where schemaname = 'storage' and policyname like 'avatars_%')      as avatar_policies,
  (select count(*) from participants
    where photo_url like 'http%')                                      as stale_full_urls,
  (select count(*) from participants where photo_url is not null)      as photos_total;
