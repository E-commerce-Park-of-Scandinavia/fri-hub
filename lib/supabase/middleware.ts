import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminSessionIsStale, sessionIsStale } from "@/lib/session";

const PUBLIC_PATHS = ["/login", "/auth", "/privacy", "/terms", "/robots.txt"];

/**
 * Expiry has to end the session, not merely redirect: a bounce to /login
 * leaves the cookie valid and replayable. This is also why the check lives
 * here rather than in requireParticipant — a Server Component cannot clear
 * a cookie, and redirecting a signed-in visitor to /login from a page would
 * bounce straight back off the rule below and loop.
 *
 * Clearing the cookie alone would only take it off this browser. The
 * refresh token would still be good, so anyone who had already copied it
 * keeps the session the expiry was supposed to end. Hence the signOut:
 * revoke at Supabase first, then clear locally.
 */
function endSession(request: NextRequest, reason: string, next?: string) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("error", reason);
  if (next && next !== "/") url.searchParams.set("next", next);

  const response = NextResponse.redirect(url);
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name.startsWith("sb-") && cookie.name.includes("auth-token")) {
      response.cookies.delete(cookie.name);
    }
  }
  return response;
}

/**
 * Refreshes the auth cookie on every request and bounces signed-out visitors
 * to /login. There is no public sign-up: /login only sends a magic link, and it
 * only reaches people an admin has already added as a participant.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not put logic between createServerClient and getUser — a dropped cookie
  // refresh here logs people out at random. If Supabase is unreachable we treat
  // the visitor as signed out rather than returning a 500 for every route.
  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    user = null;
  }

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some(
    (p) => path === p || path.startsWith(`${p}/`),
  );

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  if (user) {
    const expired = sessionIsStale(user.last_sign_in_at);
    const adminExpired =
      path.startsWith("/admin") && adminSessionIsStale(user.last_sign_in_at);

    if (expired || adminExpired) {
      // Revoke at Supabase so a copied refresh token dies with it. If the
      // call fails we still clear the cookie — half of the job beats none.
      try {
        await supabase.auth.signOut();
      } catch {
        // ignored on purpose
      }
      return endSession(
        request,
        expired ? "session-expired" : "admin-reauth",
        path,
      );
    }
  }

  if (user && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
