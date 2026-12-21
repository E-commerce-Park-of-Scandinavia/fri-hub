import type { Cohort, Participant } from "@/lib/types";

/**
 * How long the hub keeps someone's details after their programme ends, as
 * stated in the published privacy policy. Changing this number changes what
 * participants were promised, so it lives in one place rather than being
 * worked out in a page.
 */
export const RETENTION_YEARS = 1;

export type DueParticipant = {
  participant: Participant;
  cohort: Cohort;
  /** The day their details fall due for removal. */
  dueOn: string;
  /** Positive once that day has passed, negative before it. */
  daysOverdue: number;
};

function addYears(iso: string, years: number): string {
  const date = new Date(iso + "T00:00:00Z");
  date.setUTCFullYear(date.getUTCFullYear() + years);
  return date.toISOString().slice(0, 10);
}

function daysBetweenIso(from: string, to: string): number {
  const ms =
    new Date(to + "T00:00:00Z").getTime() - new Date(from + "T00:00:00Z").getTime();
  return Math.round(ms / 86_400_000);
}

/**
 * Everyone whose retention date can be worked out at all.
 *
 * Anyone already anonymised is left out, and so is anyone whose cohort has no
 * end date: the clock cannot start without one, and treating a missing date as
 * "now" would remove people years early. Those are surfaced separately on the
 * page so a missing date is visible rather than silent.
 */
function withDueDates(
  people: Participant[],
  cohorts: Cohort[],
  today: string,
): DueParticipant[] {
  const byId = new Map(cohorts.map((c) => [c.id, c]));
  const out: DueParticipant[] = [];

  for (const participant of people) {
    if (participant.anonymised_at) continue;
    if (!participant.home_cohort_id) continue;

    const cohort = byId.get(participant.home_cohort_id);
    if (!cohort?.expected_end_date) continue;

    const dueOn = addYears(cohort.expected_end_date, RETENTION_YEARS);
    out.push({
      participant,
      cohort,
      dueOn,
      daysOverdue: daysBetweenIso(dueOn, today),
    });
  }

  return out;
}

/** Past the retention period, longest overdue first. */
export function dueForAnonymising(
  people: Participant[],
  cohorts: Cohort[],
  today: string,
): DueParticipant[] {
  return withDueDates(people, cohorts, today)
    .filter((d) => d.daysOverdue >= 0)
    .sort((a, b) => b.daysOverdue - a.daysOverdue);
}

/** Coming up, so the reminder appears before the day rather than on it. */
export function dueSoon(
  people: Participant[],
  cohorts: Cohort[],
  today: string,
  withinDays = 60,
): DueParticipant[] {
  return withDueDates(people, cohorts, today)
    .filter((d) => d.daysOverdue < 0 && d.daysOverdue >= -withinDays)
    .sort((a, b) => b.daysOverdue - a.daysOverdue);
}

/** Cohorts with no end date, whose members will never fall due. */
export function missingEndDate(
  people: Participant[],
  cohorts: Cohort[],
): Participant[] {
  const byId = new Map(cohorts.map((c) => [c.id, c]));
  return people.filter(
    (p) =>
      !p.anonymised_at &&
      (!p.home_cohort_id || !byId.get(p.home_cohort_id)?.expected_end_date),
  );
}
