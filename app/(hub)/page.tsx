import Link from "next/link";
import { KpiDashboard } from "@/components/kpi-dashboard";
import { SessionCard } from "@/components/session-card";
import {
  ButtonLink,
  Card,
  EmptyState,
  PageHeader,
  SectionTitle,
} from "@/components/ui";
import {
  countRecentlyAdded,
  getKnowledgeHubItems,
  getMyCheckins,
  getMyKpiEntries,
  getMySessions,
  getOpenCheckinSession,
  requireParticipant,
  splitSessionsByDate,
} from "@/lib/data";
import { formatSessionDate } from "@/lib/format";
import type { KpiEntry } from "@/lib/kpi";
import type { FocusCircleCheckin } from "@/lib/types";

export default async function HomePage() {
  const participant = await requireParticipant();
  const [sessions, openSession, checkins, knowledge, kpis] = await Promise.all([
    getMySessions(),
    getOpenCheckinSession(),
    getMyCheckins() as Promise<FocusCircleCheckin[]>,
    getKnowledgeHubItems(),
    getMyKpiEntries() as Promise<KpiEntry[]>,
  ]);

  const { next } = splitSessionsByDate(sessions);
  const alreadyCheckedIn =
    openSession !== null && checkins.some((c) => c.session_id === openSession.id);
  const showCheckinPrompt =
    openSession !== null && !alreadyCheckedIn && participant.status === "active";

  // getMyCheckins returns newest first.
  const latest = checkins[0] ?? null;
  const latestSession = latest
    ? sessions.find((s) => s.id === latest.session_id)
    : null;
  const hasCommitment = Boolean(latest?.committed_goal || latest?.focus_next_two_weeks);

  const newDocuments = countRecentlyAdded(knowledge);
  const firstName = participant.full_name.split(" ")[0];

  return (
    <>
      <PageHeader
        title={`Hello, ${firstName}`}
        lead="Everything that needs your attention right now."
      />

      {showCheckinPrompt ? (
        <Card className="border-highlight/40 bg-highlight-soft mb-6 border-l-4">
          <SectionTitle>Focus Circle is open</SectionTitle>
          <p className="text-sm">
            Your check-in for{" "}
            <strong>{formatSessionDate(openSession.date)}</strong> has not been
            submitted yet.
          </p>
          <div className="mt-4">
            <ButtonLink href="/focus-circle">Write my check-in</ButtonLink>
          </div>
        </Card>
      ) : null}

      {newDocuments > 0 ? (
        <Link
          href="/knowledge-hub"
          className="border-accent/30 bg-accent-soft hover:border-accent mb-8 flex flex-wrap items-center justify-between gap-2 border px-4 py-3"
        >
          <span className="text-accent text-sm font-semibold">
            {newDocuments === 1
              ? "1 new document in the Knowledge Hub"
              : `${newDocuments} new documents in the Knowledge Hub`}
          </span>
          <span className="text-accent text-sm font-semibold underline">
            Take a look →
          </span>
        </Link>
      ) : null}

      {/* What you said you would do — the thing most worth seeing on opening. */}
      {hasCommitment ? (
        <section className="mb-10">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <SectionTitle>What you committed to</SectionTitle>
            <span className="text-muted text-xs">
              {latestSession
                ? `Focus Circle, ${formatSessionDate(latestSession.date)}`
                : null}
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {latest?.committed_goal ? (
              <Card className="border-accent/30 border-l-4">
                <h3 className="text-muted text-xs font-bold tracking-widest uppercase">
                  My goal
                </h3>
                <p className="prose-plain mt-2 text-base font-semibold">
                  {latest.committed_goal}
                </p>
              </Card>
            ) : null}
            {latest?.focus_next_two_weeks ? (
              <Card>
                <h3 className="text-muted text-xs font-bold tracking-widest uppercase">
                  My focus for these two weeks
                </h3>
                <p className="prose-plain mt-2 text-sm">
                  {latest.focus_next_two_weeks}
                </p>
              </Card>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="mb-10">
        <SectionTitle>Next session</SectionTitle>
        {next ? (
          <SessionCard session={next} highlight />
        ) : (
          <EmptyState>
            No sessions scheduled yet. When Sylvia confirms the next term it will
            appear here.
          </EmptyState>
        )}
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <SectionTitle>My KPIs</SectionTitle>
          <Link href="/kpis" className="text-accent text-sm underline">
            Add this month
          </Link>
        </div>
        {kpis.length === 0 ? (
          <EmptyState>
            No numbers yet. Three a month — total sales, orders and sessions —
            and the graphs build themselves.{" "}
            <Link href="/kpis" className="text-accent underline">
              Start now
            </Link>
            .
          </EmptyState>
        ) : (
          <KpiDashboard entries={kpis} currency={participant.kpi_currency ?? "SEK"} />
        )}
      </section>
    </>
  );
}
