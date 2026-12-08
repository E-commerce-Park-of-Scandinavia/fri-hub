import type { MetadataRoute } from "next";

/**
 * Makes the hub installable: "Add to Home Screen" on iPhone, "Install app" on
 * Android. It then opens full-screen with its own icon, with no browser bar.
 *
 * This is the whole of it — no app store, no review, no yearly fee, and the
 * same code as the website, so there is nothing extra to keep up to date.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FRI Hub — Future Retail Incubator",
    short_name: "FRI Hub",
    description:
      "What's next, who's in your group, and where the material lives. For participants of the Future Retail Incubator.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fafafa",
    theme_color: "#5a2d9c",
    lang: "en",
    categories: ["business", "education", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
