import { Card, EmptyState, Notice, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/data";
import { record } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { formatSessionDate, todayIso } from "@/lib/format";
import {
  dueForAnonymising,
  dueSoon,
  missingEndDate,
  RETENTION_YEARS,
} from "@/lib/retention";
import { AnonymiseButton } from "./anonymise-button";
import type { Cohort, Participant } from "@/lib/types";

export default async function AdminRetentionPage() {
  await requireAdmin();
  await record("view_retention");

  const supabase = await createClient();
  const [{ data: people }, { data: cohorts }] = await Promise.all([
    supabase.from("participants").select("*").order("full_name"),
    supabase.from("cohorts").select("*"),
  ]);

  const everyone = (people as Participant[] | null) ?? [];
  const allCohorts = (cohorts as Cohort[] | null) ?? [];
  const today = todayIso();

  const due = dueForAnonymising(everyone, allCohorts, today);
  const soon = dueSoon(everyone, allCohorts, today);
  const done = everyone.filter((p) => p.anonymised_at);
  const noEndDate = missingEndDate(everyone, allCohorts);

  return (
    <>
      <PageHeader
        title="Keeping and removing data"
        lead={`The privacy policy promises that what the hub holds about someone is kept for ${RETENTION_YEARS} year after their programme ends. This page is where that promise gets kept.`}
      />

      <div className="mb-8">
        <Notice>
          Anonymising does not delete the record. Attendance and monthly figures
          stay so programme statistics still add up — the name, contact details,
          photo and everything the person wrote are removed, and their login
          stops working.
        </Notice>
      </div>

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-extrabold">
          Ready to be removed{due.length > 0 ? ` (${due.length})` : ""}
        </h2>

        {due.length === 0 ? (
          <EmptyState>
            Nobody is past the {RETENTION_YEARS}-year mark yet. When someone is,
            they appear here and nothing happens until you press the button.
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {due.map(({ participant, cohort, dueOn, daysOverdue }) => (
              <Card key={participant.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-extrabold">
                      {participant.company_name ?? participant.full_name}
                    </p>
                    <p className="text-muted text-sm">
                      {participant.full_name} · {cohort.name}
                    </p>
                    <p className="text-highlight mt-1 text-sm font-semibold">
                      Due since {formatSessionDate(dueOn)}
                      {daysOverdue > 0 ? ` — ${daysOverdue} days ago` : " — today"}
                    </p>
                  </div>
                  <AnonymiseButton
                    id={participant.id}
                    name={participant.full_name}
                  />
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {soon.length > 0 ? (
        <section className="mb-10">
          <h2 className="mb-3 text-lg font-extrabold">Coming up</h2>
          <div className="border-line bg-surface border">
            <table className="w-full text-sm">
              <tbody>
                {soon.map(({ participant, cohort, dueOn, daysOverdue }) => (
                  <tr key={participant.id} className="border-line border-b last:border-0">
                    <td className="px-4 py-2 font-semibold">
                      {participant.company_name ?? participant.full_name}
                    </td>
                    <td className="text-muted px-4 py-2">{cohort.name}</td>
                    <td className="text-muted px-4 py-2 text-right whitespace-nowrap">
                      in {Math.abs(daysOverdue)} days, on {formatSessionDate(dueOn)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {noEndDate.length > 0 ? (
        <section className="mb-10">
          <h2 className="mb-3 text-lg font-extrabold">No end date</h2>
          <Notice tone="error">
            {noEndDate.length === 1 ? "One person is" : `${noEndDate.length} people are`}{" "}
            in a cohort with no end date, so the clock has not started for them
            and they will never appear above. Set the cohort&rsquo;s end date
            under Cohorts.
          </Notice>
          <p className="text-muted mt-2 text-sm">
            {noEndDate.map((p) => p.full_name).join(", ")}
          </p>
        </section>
      ) : null}

      {done.length > 0 ? (
        <section>
          <h2 className="mb-3 text-lg font-extrabold">Already anonymised</h2>
          <p className="text-muted text-sm">
            {done.length} {done.length === 1 ? "record" : "records"} kept for
            statistics with no personal details attached.
          </p>
        </section>
      ) : null}
    </>
  );
}
