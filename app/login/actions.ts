"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/url";
import { googleSignInAvailable } from "@/lib/google-login";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

export async function sendMagicLink(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const next = String(formData.get("next") ?? "/");

  if (!email || !email.includes("@")) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  const supabase = await createClient();
  const origin = siteUrl((await headers()).get("origin"));

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      // Invite-only: this must stay false. Supabase will not create an account
      // for an address that has not been invited.
      shouldCreateUser: false,
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  // A non-participant address gets the same answer as a participant one, so the
  // form cannot be used to find out who is in the programme.
  if (error && !/signups not allowed|not found/i.test(error.message)) {
    // Supabase unreachable or misconfigured: say something a participant can act on.
    if (/fetch failed|network|ENOTFOUND|ECONNREFUSED/i.test(error.message)) {
      return {
        status: "error",
        message:
          "The hub cannot reach its login service right now. Try again in a minute, or email info@ecommercepark.se.",
      };
    }
    if (/rate limit|too many/i.test(error.message)) {
      return {
        status: "error",
        message:
          "Too many sign-in emails have been sent. Wait a few minutes and try again.",
      };
    }
    return { status: "error", message: error.message };
  }

  return { status: "sent" };
}

/**
 * Google sign-in. A second door, not a replacement: two people on the
 * participant list are on Microsoft addresses and several more are on their
 * own domains, so the magic link has to stay.
 *
 * Supabase has no shouldCreateUser for OAuth, so an uninvited Google account
 * can reach the callback. /auth/confirm is what turns it away — there is no
 * participant row for it, and nothing in the hub is readable without one.
 */
export async function startGoogleSignIn(formData: FormData) {
  // Checked again here, not only when the page was drawn: the button may
  // have been on screen since before Google was switched off.
  if (!(await googleSignInAvailable())) {
    redirect("/login?error=google-unavailable");
  }

  const next = String(formData.get("next") ?? "/");
  const supabase = await createClient();
  const origin = siteUrl((await headers()).get("origin"));

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  // redirect() throws, so both of these sit outside any try block.
  if (error || !data?.url) redirect("/login?error=google-unavailable");
  redirect(data.url);
}