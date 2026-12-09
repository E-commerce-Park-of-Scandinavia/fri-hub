-- FRI Hub — remove the policy that was still letting anyone read avatars
--
-- 0018 made the bucket private and added policies restricted to
-- `authenticated`, but it did not remove the policy 0008 created:
--
--   create policy "avatar read" on storage.objects
--     for select using (bucket_id = 'avatars');
--
-- That one names no role, so it covers anon as well, and Postgres policies are
-- permissive — they are OR-ed together, so the widest one wins. 0018 dropped
-- "avatars_read", its own name for the policy, and left "avatar read" in place.
--
-- Measured after 0018 and before this migration: the public object URL was
-- correctly refused with 400, but holding nothing but the anon key — which is
-- shipped to every browser and is not a secret — it was still possible to list
-- every file in the bucket and mint a signed URL for any of them. So the photos
-- were still readable, by a slightly longer route.
--
-- The three write policies from 0008 are identical in effect to the ones 0018
-- added; they are dropped as well so there is a single set to reason about.
--
-- Safe to run more than once.

drop policy if exists "avatar read"   on storage.objects;
drop policy if exists "avatar insert" on storage.objects;
drop policy if exists "avatar update" on storage.objects;
drop policy if exists "avatar delete" on storage.objects;

-- Every policy left on the avatars bucket, so the result is checkable by eye
-- rather than by trusting a count. Expect exactly four rows, all {authenticated}.
select policyname, roles::text, cmd
  from pg_policies
 where schemaname = 'storage'
   and tablename = 'objects'
   and qual || coalesce(with_check, '') like '%avatars%'
 order by cmd, policyname;
