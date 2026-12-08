import { AttendanceSummaryCard } from "@/components/attendance-summary";
import { SessionCard } from "@/components/session-card";
import { EmptyState, PageHeader, SectionTitle } from "@/components/ui";
import {
  getCohort,
  getMyAttendance,
  getMySessions,
  groupSessionsByMonth,
  requireParticipant,
} from "@/lib/data";
import { summarise } from "@/lib/attendance";
import { formatMonth, todayIso } from "@/lib/format";

export default async function SchedulePage() {
  const participant = await requireParticipant();
  const cohort = participant.home_cohort_id
    ? await getCohort(participant.home_cohort_id)
    : null;
  const sessions = await getMySessions();
  const groups = groupSessionsByMonth(sessions);
  const today = todayIso();

  // Only this person's own rows come back — RLS allows nothing else — so
  // nobody can read a neighbour's attendance off a shared page.
  const attendance = summarise(await getMyAttendance());

  return (
    <>
      <PageHeader
        title="Schedule"
        lead={
          cohort
            ? `Every session ${cohort.name} attends, including the ones shared with the other cohort.`
            : "Your sessions."
        }
      />

      {participant.role === "participant" ? (
        <AttendanceSummaryCard
          summary={attendance}
          contactEmail="info@ecommercepark.se"
        />
      ) : null}

      {groups.length === 0 ? (
        <EmptyState>No sessions have been published for your cohort yet.</EmptyState>
      ) : (
        <div className="space-y-8">
          {groups.map(({ month, items }) => (
            <section key={month}>
              <SectionTitle>{formatMonth(`${month}-01`)}</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {items.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    highlight={session.date === today}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
