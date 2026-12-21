import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/url";

/**
 * The privacy policy tells participants the hub is not indexed. That is true
 * today only because every page needs a login — an accident of the proxy
 * rather than a stated intention. Now that two pages are deliberately public,
 * say it outright: the policy and the terms may be indexed, nothing else is.
 */
export default function robots(): MetadataRoute.Robots {
  const site = siteUrl();
  return {
    rules: [
      { userAgent: "*", allow: ["/privacy", "/terms"], disallow: "/" },
    ],
    host: site,
  };
}
