import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

/** The typeface ecommercepark.eu uses. Self-hosted by Next, so no CDN call. */
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Future Retail Incubator Hub",
  description:
    "Participant hub for the Future Retail Incubator at E-commerce Park of Scandinavia.",
  // iOS ignores the manifest for these, so they are set explicitly.
  appleWebApp: {
    capable: true,
    title: "FRI Hub",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  // The brand purple tints the phone's status bar when installed.
  themeColor: "#5a2d9c",
  width: "device-width",
  initialScale: 1,
  // Deliberately not locking zoom: people need to be able to pinch.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="bg-paper text-ink flex min-h-full flex-col">
        {children}
      </body>
    </html>
  );
}
