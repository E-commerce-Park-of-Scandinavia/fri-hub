import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Where sign-in links land. Supabase sends either a PKCE `code` or a
 * `token_hash` depending on how the email template is written, so both are
 * handled — the template can be changed without breaking sign-in.
 *
 * Being signed in is not membership here; the participants row is. An auth
 * user with no row is signed straight back out rather than left wandering a
 * hub where every page bounces it to /login.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = searchParams.get("next") ?? "/";
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;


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
