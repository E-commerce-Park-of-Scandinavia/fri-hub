import KpiForm from "./kpi-form";
import { KpiDashboard } from "@/components/kpi-dashboard";
import { Notice, PageHeader } from "@/components/ui";
import { getMyKpiEntries, requireParticipant } from "@/lib/data";
import type { KpiEntry } from "@/lib/kpi";

export default async function KpisPage() {
  const participant = await requireParticipant();

  // Through the shared helper rather than a query of its own: RLS lets an
  // admin read every participant's rows, so an unscoped select here put
  // other people's figures on this person's own page.
  const entries = (await getMyKpiEntries()) as KpiEntry[];
  const currency = participant.kpi_currency ?? "SEK";

  return (
    <>
      <PageHeader
        title="My KPIs"
        lead="Three numbers a month. Conversion rate and average order value are calculated from them."
      />

      <div className="mb-8">
        <Notice>
          Only you and the programme team can see these figures — they are not
          visible to other participants.
        </Notice>
      </div>

      <section className="mb-10">
        <KpiDashboard entries={entries} currency={currency} />
      </section>

      <KpiForm entries={entries} currency={currency} />
    </>
  );
}
