import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Everything except static assets and the files a browser fetches before
     * anyone has signed in. The manifest and its icons must stay public:
     * the browser reads them to offer "Add to Home Screen", and iOS fetches
     * the icon without carrying the session cookie.
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/|brand/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
