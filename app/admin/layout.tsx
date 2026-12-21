import { AppShell } from "@/components/app-shell";
import { getCohort, requireAdmin } from "@/lib/data";
import type { NavItem } from "@/components/site-header";

const ADMIN_ITEMS: NavItem[] = [
  { href: "/admin/participants", label: "Participants" },
  { href: "/admin/sessions", label: "Sessions" },
  { href: "/admin/attendance", label: "Attendance" },
  { href: "/admin/knowledge-hub", label: "Knowledge Hub" },
  { href: "/admin/benefits", label: "Benefits" },
  { href: "/admin/community", label: "Community" },
  { href: "/admin/focus-circle", label: "Focus Circle" },
  { href: "/admin/kpis", label: "KPIs" },
  { href: "/admin/checkins", label: "Check-ins" },
  { href: "/admin/cohorts", label: "Cohorts" },
  { href: "/admin/programs", label: "Programmes" },
  { href: "/admin/audit", label: "Audit log" },
  { href: "/admin/retention", label: "Data retention" },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const participant = await requireAdmin();
  const cohort = participant.home_cohort_id
    ? await getCohort(participant.home_cohort_id)
    : null;

  return (
    <AppShell
      participant={participant}
      cohortName={cohort?.name ?? null}
      items={ADMIN_ITEMS}
      eyebrow="Admin"
    >
      {children}
    </AppShell>
  );
}
