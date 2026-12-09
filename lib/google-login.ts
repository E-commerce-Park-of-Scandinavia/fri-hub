/**
 * Whether "Continue with Google" actually works right now.
 *
 * This asks Supabase rather than reading a setting of our own. A flag has to
 * be kept in step with the provider by hand, and when the two disagree the
 * button is shown but the sign-in ends on Supabase's raw error page —
 * {"code":400,"msg":"Unsupported provider: provider is not enabled"} — which
 * is not something a participant should ever be shown.
 *
 * Asking the source means the button appears by itself once Google is
 * configured, and disappears by itself if it is ever switched off.
 */
const SETTINGS_TTL_SECONDS = 300;

export async function googleSignInAvailable(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;

  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      // Checked at most every few minutes rather than on every page load.
      next: { revalidate: SETTINGS_TTL_SECONDS },
    });
    if (!response.ok) return false;

    const settings = (await response.json()) as {
      external?: Record<string, boolean>;
    };
    return settings.external?.google === true;
  } catch {
    // Fails closed on purpose: no button is a smaller problem than a button
    // that leads to an error page. The email link still works either way.
    return false;
  }
}
