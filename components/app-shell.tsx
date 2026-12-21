import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader, type NavItem } from "@/components/site-header";
import type { Participant } from "@/lib/types";

export function AppShell({
  participant,
  cohortName,
  items,
  eyebrow,
  children,
}: {
  participant: Participant;
  cohortName: string | null;
  items: NavItem[];
  eyebrow?: string;
  children: ReactNode;
}) {
  return (
    <>
      <SiteHeader
        name={participant.full_name}
        cohortName={participant.role === "admin" ? "All cohorts" : cohortName}
        isAdmin={participant.role === "admin"}
        items={items}
        eyebrow={eyebrow}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>

      <footer className="border-line text-muted border-t px-4 py-6 text-center text-xs sm:px-6">
        <p>
          Future Retail Incubator · E-commerce Park of Scandinavia ·{" "}
          <a className="underline" href="mailto:info@ecommercepark.se">
            info@ecommercepark.se
          </a>
        </p>
        {/* The people this policy is about are the ones signed in, so it has
            to be reachable from inside the hub, not only from the login page. */}
        <p className="mt-2">
          <Link href="/privacy" className="underline">
            Privacy policy
          </Link>{" "}
          ·{" "}
          <Link href="/terms" className="underline">
            Terms of use
          </Link>
        </p>
      </footer>
    </>
  );
}
