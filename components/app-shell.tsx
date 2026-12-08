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
        Future Retail Incubator · E-commerce Park of Scandinavia ·{" "}
        <a className="underline" href="mailto:info@ecommercepark.se">
          info@ecommercepark.se
        </a>
      </footer>
    </>
  );
}
