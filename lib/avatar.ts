import type { Participant } from "@/lib/types";
import { createClient } from "@/lib/supabase/server";

/**
 * Photos live in a private bucket (see migration 0018), so a stored
 * photo_url is an object path rather than something a browser can load.
 * These helpers swap the path for a short-lived signed URL at render time.
 *
 * Signing is only done by the pages that actually show a photo. Doing it
 * inside getCurrentParticipant would add a storage round trip to every single
 * page load, including the many that show no photo at all.
 */
const TTL_SECONDS = 60 * 60;

/** Older rows may still hold a full URL; nothing to sign in that case. */
function isPath(value: string | null): value is string {
  return !!value && !value.startsWith("http");
}

/**
 * One request for the whole directory rather than one per person. A path the
 * caller is not allowed to read simply comes back without a URL, which renders
 * as the initials placeholder — the policy stays the thing that decides.
 */
export async function signAvatars(
  people: Participant[],
): Promise<Participant[]> {
  const paths = people.map((p) => p.photo_url).filter(isPath);
  if (paths.length === 0) return people;

  const supabase = await createClient();
  const { data } = await supabase.storage
    .from("avatars")
    .createSignedUrls(paths, TTL_SECONDS);

  const byPath = new Map<string, string>();
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) byPath.set(entry.path, entry.signedUrl);
  }

  return people.map((p) =>
    isPath(p.photo_url)
      ? { ...p, photo_url: byPath.get(p.photo_url) ?? null }
      : p,
  );
}
