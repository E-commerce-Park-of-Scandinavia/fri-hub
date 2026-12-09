import Link from "next/link";
import Register from "./register";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  SectionTitle,
} from "@/components/ui";
import { requireAdmin } from "@/lib/data";
import { record } from "@/lib/audit";
import {
  attendanceRatio,
  isRegisteredSession,
  summarise,
  UNEXCUSED_LIMIT,
} from "@/lib/attendance";
import { formatSessionDate, todayIso } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type {
  Cohort,
  Participant,
  Session,
  SessionAttendance,
} from "@/lib/types";

/**
 * The register, and the term at a glance. This is the page that replaces the
 * attendance tab of the spreadsheet, so it has to be quicker than the
 * spreadsheet was: one screen, everyone defaulted to Here, one Save.
 */
export default async function AdminAttendancePage({
  searchParams,
}: PageProps<"/admin/attendance">) {
  await requireAdmin();
  await record("view_attendance");
  const params = await searchParams;
  const supabase = await createClient();

  const [
    { data: sessionRows },
    { data: attendanceRows },
    { data: linkRows },
    { data: memberRows },
    { data: peopleRows },
    { data: cohortRows },
  ] = await Promise.all([
    supabase.from("sessions").select("*").order("date", { ascending: false }),
    supabase.from("session_attendance").select("*"),
    supabase.from("session_cohorts").select("session_id, cohort_id"),
    supabase.from("cohort_members").select("participant_id, cohort_id"),
    supabase
      .from("participants")
      .select("*")
      .eq("role", "participant")
      .order("company_name"),
    supabase.from("cohorts").select("*"),
  ]);

  const today = todayIso();
  const allSessions = (sessionRows as Session[] | null) ?? [];
  const attendance = (attendanceRows as SessionAttendance[] | null) ?? [];
  const links =
    (linkRows as { session_id: string; cohort_id: string }[] | null) ?? [];
  const members =
    (memberRows as { participant_id: string; cohort_id: string }[] | null) ??
    [];
  const people = (peopleRows as Participant[] | null) ?? [];
  const cohorts = (cohortRows as Cohort[] | null) ?? [];
  const cohortName = new Map(cohorts.map((c) => [c.id, c.name]));

  // Co-working days are drop-in and have never been registered, so they are
  // not offered here. Everything else that has already happened is.
  const registerable = allSessions.filter(
    (s) => isRegisteredSession(s) && s.date <= today,
  );
  const taken = new Set(attendance.map((a) => a.session_id));

  const requested = typeof params.session === "string" ? params.session : null;
  const chosen =
    (requested ? registerable.find((s) => s.id === requested) : null) ??
    registerable.find((s) => !taken.has(s.id)) ??
    registerable[0] ??
    null;

  // Who was expected: everyone whose cohorts include a cohort this session is
  // for. That is what keeps a spring intake out of an autumn-only register.
  const sessionCohorts = chosen
    ? links.filter((l) => l.session_id === chosen.id).map((l) => l.cohort_id)
    : [];
  const expectedIds = new Set(
    members
      .filter((m) => sessionCohorts.includes(m.cohort_id))
      .map((m) => m.participant_id),
  );
  const expected = people.filter(
    (p) => expectedIds.has(p.id) && p.status === "active",
  );

  const groups = sessionCohorts
    .map((cohortId) => ({
      cohortName: cohortName.get(cohortId) ?? "Cohort",
      people: expected.filter((p) => p.home_cohort_id === cohortId),
    }))
    .filter((g) => g.people.length > 0)
    .sort((a, b) => a.cohortName.localeCompare(b.cohortName));

  // Anyone whose intake is not one of this session's cohorts but who is a
  // member anyway still belongs in the room — never silently drop a person.
  const grouped = new Set(groups.flatMap((g) => g.people.map((p) => p.id)));
  const ungrouped = expected.filter((p) => !grouped.has(p.id));
  if (ungrouped.length > 0)
    groups.push({ cohortName: "Also attending", people: ungrouped });

  const existing: Record<string, SessionAttendance> = {};
  for (const row of attendance) {
    if (chosen && row.session_id === chosen.id)
      existing[row.participant_id] = row;
  }

  // The term at a glance, which is the half of the spreadsheet that was
  // actually worth keeping.
  const term = people
    .filter((p) => p.status === "active")
    .map((p) => ({
      person: p,
      summary: summarise(attendance.filter((a) => a.participant_id === p.id)),
    }))
    .filter((t) => t.summary.recorded > 0);

  const worthAWord = term.filter((t) => t.summary.needsAWord);
  const byAbsence = [...term].sort(
    (a, b) => b.summary.missed - a.summary.missed,
  );

  return (
    <>
      <PageHeader
        title="Attendance"
        lead={
          chosen
            ? `${formatSessionDate(chosen.date)} · ${chosen.title}`
            : "No sessions have happened yet."
        }
      />

      {registerable.length > 0 ? (
        <nav className="mb-6 flex flex-wrap gap-2">
          {[...registerable].reverse().map((s) => (
            <Link
              key={s.id}
              href={`/admin/attendance?session=${s.id}`}
              className={`border px-3 py-1.5 text-sm font-semibold ${
                chosen?.id === s.id
                  ? "border-accent bg-accent text-white"
                  : taken.has(s.id)
                    ? "border-line bg-surface text-muted hover:text-ink"
                    : "border-highlight bg-highlight-soft text-ink"
              }`}
            >
              {formatSessionDate(s.date)}
              {taken.has(s.id) ? null : (
                <span className="ml-1.5 text-xs font-normal">not taken</span>
              )}
            </Link>
          ))}
        </nav>
      ) : null}

      {chosen && groups.length > 0 ? (
        <Register sessionId={chosen.id} groups={groups} existing={existing} />
      ) : (
        <EmptyState>
          Nobody is assigned to the cohorts that attend this session yet.
        </EmptyState>
      )}

      {worthAWord.length > 0 ? (
        <Card className="border-highlight/40 bg-highlight-soft mt-10 border-l-4">
          <SectionTitle>Worth a quiet word</SectionTitle>
          <p className="text-muted mb-3 text-sm">
            More than {UNEXCUSED_LIMIT} absences with no reason recorded.
            Excused absences are not counted here.
          </p>
          <ul className="space-y-1 text-sm">
            {worthAWord.map(({ person, summary }) => (
              <li key={person.id}>
                <span className="font-bold">
                  {person.company_name ?? person.full_name}
                </span>{" "}
                <span className="text-muted">
                  — {summary.missed} missed, at {attendanceRatio(summary)}{" "}
                  sessions
                </span>{" "}
                <a
                  href={`mailto:${person.email}`}
                  className="text-accent text-xs underline"
                >
                  email
                </a>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {term.length > 0 ? (
        <section className="mt-10">
          <SectionTitle>The term so far</SectionTitle>
          <div className="border-line bg-surface overflow-x-auto border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-paper text-muted text-xs tracking-widest uppercase">
                  <th className="px-4 py-2 text-left font-bold">Company</th>
                  <th className="px-4 py-2 text-right font-bold">Here</th>
                  <th className="px-4 py-2 text-right font-bold">Excused</th>
                  <th className="px-4 py-2 text-right font-bold">Missed</th>
                </tr>
              </thead>
              <tbody>
                {byAbsence.map(({ person, summary }) => (
                  <tr key={person.id} className="border-line border-t">
                    <td className="px-4 py-2">
                      <span className="font-semibold">
                        {person.company_name ?? person.full_name}
                      </span>
                      {summary.needsAWord ? (
                        <span className="ml-2 align-middle">
                          <Badge tone="accent">watch</Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-2 text-right font-semibold">
                      {attendanceRatio(summary)}
                    </td>
                    <td className="text-muted px-4 py-2 text-right">
                      {summary.excused || "—"}
                    </td>
                    <td className="text-muted px-4 py-2 text-right">
                      {summary.missed || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  );
}
