import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { getDirectory, getMySessions } from "@/lib/data";
import { focusCircleRounds, getCohortCheckins } from "@/lib/focus-circle";
import { formatSessionDate } from "@/lib/format";
import { GOAL_OUTCOME_LABELS, NEED_TAG_LABELS } from "@/lib/types";

/**
 * One company across every round: what they committed to, and what became of
 * it. The outcome sits in the row *after* the commitment, because that is the
 * round in which they answered for it.
 */
export default async function CompanyTimelinePage({
  params,
}: PageProps<"/focus-circle/[id]">) {
  const { id } = await params;

  const [directory, all, sessions] = await Promise.all([
    getDirectory(),
    getCohortCheckins(),
    getMySessions(),
  ]);

  const person = directory.find((p) => p.id === id);
  if (!person) notFound();

  const rounds = focusCircleRounds(sessions);
  const roundsById = new Map(rounds.map((r) => [r.id, r]));

  // Oldest first, so a commitment is followed by the round that judged it.
  const theirs = all
    .filter((c) => c.participant_id === person.id)
    .sort((a, b) => {
      const ad = roundsById.get(a.session_id)?.date ?? "";
      const bd = roundsById.get(b.session_id)?.date ?? "";
      return ad.localeCompare(bd);
    });

  return (
    <>
      <Link
        href="/focus-circle"
        className="text-muted mb-6 inline-block text-sm underline"
      >
        ← Back to Focus Circle
      </Link>

      <PageHeader
        title={person.company_name ?? person.full_name}
        lead={`${person.full_name} · every round, commitment next to outcome`}
      />

      {theirs.length === 0 ? (
        <EmptyState>No check-ins yet.</EmptyState>
      ) : (
        <ol className="space-y-4">
          {theirs.map((checkin, i) => {
            const round = roundsById.get(checkin.session_id);
            // How this commitment went is recorded in the following round.
            const judged = theirs[i + 1]?.previous_outcome ?? null;
            const judgedNote = theirs[i + 1]?.previous_outcome_note ?? null;

            return (
              <li key={checkin.id}>
                <Card>
                  <p className="text-muted text-sm font-semibold">
                    {round ? formatSessionDate(round.date) : "—"}
                  </p>

                  {checkin.committed_goal ? (
                    <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-muted text-xs font-bold tracking-widest uppercase">
                          Committed to
                        </p>
                        <p className="prose-plain mt-0.5 text-base font-semibold">
                          {checkin.committed_goal}
                        </p>
                      </div>
                      <Badge tone={judged === "hit" ? "accent" : "neutral"}>
                        {judged ? GOAL_OUTCOME_LABELS[judged] : "Not yet answered"}
                      </Badge>
                    </div>
                  ) : null}

                  {judgedNote ? (
                    <p className="text-muted prose-plain mt-2 text-sm">
                      {judgedNote}
                    </p>
                  ) : null}

                  <dl className="border-line mt-4 space-y-3 border-t pt-3">
                    {checkin.win ? (
                      <div>
                        <dt className="text-muted text-xs font-bold tracking-widest uppercase">
                          A win
                        </dt>
                        <dd className="prose-plain mt-0.5 text-sm">{checkin.win}</dd>
                      </div>
                    ) : null}
                    {checkin.need ? (
                      <div>
                        <dt className="text-muted text-xs font-bold tracking-widest uppercase">
                          Needed{" "}
                          {checkin.need_tag
                            ? `· ${NEED_TAG_LABELS[checkin.need_tag]}`
                            : ""}
                        </dt>
                        <dd className="prose-plain mt-0.5 text-sm">{checkin.need}</dd>
                      </div>
                    ) : null}
                  </dl>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
