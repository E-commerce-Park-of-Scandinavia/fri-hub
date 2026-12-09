/**
 * How long a sign-in stays good for.
 *
 * Two different risks, two different numbers. A participant reading the
 * schedule on their phone should not be asked to sign in every week; an admin
 * account can read every participant's revenue, phone number and attendance,
 * so it should not sit open on an unattended laptop for a month.
 *
 * This is measured from the last real sign-in, which Supabase records on the
 * user and does not move when a token is merely refreshed. One caveat worth
 * knowing: it is per user, not per browser, so signing in on a phone also
 * counts as fresh on a desktop. The authoritative control is Supabase's own
 * session timebox in Authentication → Sessions; this is the layer above it,
 * and it is the one that can tell an admin page from an ordinary one.
 */
export const MAX_SESSION_HOURS = 24 * 30;
export const MAX_ADMIN_SESSION_HOURS = 24;

export function hoursSince(iso: string | null | undefined): number {
  if (!iso) return Infinity;
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return Infinity;
  return (Date.now() - then) / 3_600_000;
}

export function sessionIsStale(lastSignInAt: string | null | undefined) {
  return hoursSince(lastSignInAt) > MAX_SESSION_HOURS;
}

export function adminSessionIsStale(lastSignInAt: string | null | undefined) {
  return hoursSince(lastSignInAt) > MAX_ADMIN_SESSION_HOURS;
}
