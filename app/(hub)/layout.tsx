import { AppShell } from "@/components/app-shell";
import { getCohort, requireParticipant } from "@/lib/data";
import type { NavItem } from "@/components/site-header";

// "My profile", "Admin" and "Sign out" are not here on purpose — they live in
// the account menu behind the person's name, which keeps this row to one line.
const ITEMS: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/schedule", label: "Schedule" },
  { href: "/directory", label: "Directory" },
  { href: "/knowledge-hub", label: "Knowledge Hub" },
  { href: "/focus-circle", label: "Focus Circle" },
  { href: "/kpis", label: "My KPIs" },
  { href: "/benefits", label: "Benefits" },
  { href: "/community", label: "Community" },
];

export default async function HubLayout({ children }: LayoutProps<"/">) {
  const participant = await requireParticipant();
  const cohort = participant.home_cohort_id
    ? await getCohort(participant.home_cohort_id)
    : null;

  return (
    <AppShell participant={participant} cohortName={cohort?.name ?? null} items={ITEMS}>
      {children}
    </AppShell>
  );
}
