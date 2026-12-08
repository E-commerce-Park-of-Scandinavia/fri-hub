import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Where magic-link emails and the Google callback both land. Supabase sends
 * either a PKCE `code` or a `token_hash` depending on which it is, so handle
 * both.
 *
 * This is also the only gate on Google sign-in. signInWithOAuth has no
 * shouldCreateUser, so Supabase will happily mint an auth user for any Google
 * account that reaches it. Being signed in is not membership here — the
 * participants row is — so an account with no row is signed straight back out
 * rather than left wandering a hub where every page bounces it to /login.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = searchParams.get("next") ?? "/";
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // Google reports refusals and misconfiguration here rather than as a
  // failed exchange. access_denied is someone pressing Cancel; anything
  // else is our problem, not theirs, and should not read like their fault.
  const providerError = searchParams.get("error");
  if (providerError) {
    redirect(
      providerError === "access_denied"
        ? "/login?error=google-cancelled"
        : "/login?error=google-unavailable",
    );
  }

  const supabase = await createClient();
  let signedIn = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    signedIn = !error;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    signedIn = !error;
  }

  if (!signedIn) redirect("/login?error=link-expired");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: participant } = await supabase
    .from("participants")
    .select("id")
    .eq("auth_user_id", user?.id ?? "")
    .maybeSingle();

  if (!participant) {
    await supabase.auth.signOut();
    redirect("/login?error=no-participant");
  }

  redirect(next);
}
