import Link from "next/link";
import CheckinForm from "./checkin-form";
import ResolveNeedButton from "./resolve-need-button";
import { CheckinRow } from "@/components/checkin-row";
import { Badge, Card, EmptyState, Notice, PageHeader, SectionTitle } from "@/components/ui";
import {
  getCohortNames,
  getDirectory,
  getMyCohorts,
  getMySessions,
  getOpenCheckinSession,
  requireParticipant,
} from "@/lib/data";
import {
  focusCircleRounds,
  getCohortCheckins,
  getPreviousCheckin,
  needLiveState,
} from "@/lib/focus-circle";
import { formatSessionDate } from "@/lib/format";
import {
  GOAL_OUTCOME_LABELS,
  NEED_TAG_LABELS,
  type FocusCircleCheckin,
  type NeedTag,
} from "@/lib/types";

const TAGS = Object.keys(NEED_TAG_LABELS) as NeedTag[];

export default async function FocusCirclePage({
  searchParams,
}: PageProps<"/focus-circle">) {
  const params = await searchParams;
  const participant = await requireParticipant();

  const [openSession, sessions, all, directory, myCohorts, cohortNames] =
    await Promise.all([
      getOpenCheckinSession(),
      getMySessions(),
      getCohortCheckins(),
      getDirectory(),
      getMyCohorts(),
      getCohortNames(),
    ]);
  // Only worth labelling who joined when while two intakes overlap.
  const showIntake = myCohorts.length > 1;

  const rounds = focusCircleRounds(sessions);
  const roundsById = new Map(rounds.map((r) => [r.id, r]));
  const peopleById = new Map(directory.map((p) => [p.id, p]));

  // Which round the group view is showing: the one asked for, else the most
  // recent that anybody has actually checked into.
  const requested = typeof params.round === "string" ? params.round : null;
  const participantCheckins = all.filter(
    (c) => peopleById.get(c.participant_id)?.role === "participant",
  );
  const roundsWithCheckins = rounds.filter((r) =>
    participantCheckins.some((c) => c.session_id === r.id),
  );
  const selectedRound =
    (requested ? roundsById.get(requested) : null) ?? roundsWithCheckins[0] ?? null;

  const tagFilter =
    typeof params.tag === "string" && TAGS.includes(params.tag as NeedTag)
      ? (params.tag as NeedTag)
      : null;
  const openOnly = params.open === "1";

  const mine = all.filter((c) => c.participant_id === participant.id);
  const existing = openSession
    ? (mine.find((c) => c.session_id === openSession.id) ?? null)
    : null;
  const myHistory = mine.filter((c) => c.id !== existing?.id);

  const previous = openSession ? await getPreviousCheckin(openSession.id) : null;

  // Sylvia and the other admins run the session rather than take part, so
  // their rows never appear here — and the count below matches the admin
  // round sheet, which has always counted participants only.
  const isParticipant = (id: string) =>
    peopleById.get(id)?.role === "participant";

  let group = selectedRound
    ? all.filter((c) => c.session_id === selectedRound.id && isParticipant(c.participant_id))
    : [];
  if (tagFilter) group = group.filter((c) => c.need_tag === tagFilter);
  if (openOnly) {
    group = group.filter(
      (c) => c.need && needLiveState(c, selectedRound ?? undefined) === "open",
    );
  }
  group = [...group].sort((a, b) => {
    const an = peopleById.get(a.participant_id)?.company_name ?? "";
    const bn = peopleById.get(b.participant_id)?.company_name ?? "";
    return an.localeCompare(bn);
  });

  const link = (next: Record<string, string | null>) => {
    const sp = new URLSearchParams();
    if (selectedRound) sp.set("round", selectedRound.id);
    if (tagFilter) sp.set("tag", tagFilter);
    if (openOnly) sp.set("open", "1");
    for (const [k, v] of Object.entries(next)) {
      if (v === null) sp.delete(k);
      else sp.set(k, v);
    }
    return `/focus-circle?${sp.toString()}`;
  };

  return (
    <>
      <PageHeader
        title="Focus Circle"
        lead="Look back, name a win, say what you need, and commit to a focus for the next two weeks."
      />

      <section className="mb-12">
        <SectionTitle>This round</SectionTitle>
        {participant.status === "alumni" ? (
          <Notice>
            As an alumni you keep access to every past check-in, but there are no
            further sessions to check into.
          </Notice>
        ) : openSession ? (
          <Card>
            <p className="text-muted mb-5 text-sm">
              {formatSessionDate(openSession.date)} · {openSession.title}
            </p>
            <CheckinForm
              sessionId={openSession.id}
              existing={existing}
              previous={
                previous
                  ? {
                      goal: previous.checkin.committed_goal ?? "",
                      roundDate: previous.round.date,
                      roundsAgo: previous.roundsAgo,
                    }
                  : null
              }
            />
          </Card>
        ) : (
          <EmptyState>
            No Focus Circle is open right now. The form opens on the day of a
            session that holds one, and stays open for a week afterwards.
          </EmptyState>
        )}
      </section>

      <section className="mb-12">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <SectionTitle>The group</SectionTitle>
          {selectedRound ? (
            <span className="text-muted text-xs">
              {group.length} of {directory.filter((p) => p.role !== "admin").length}{" "}
              checked in
            </span>
          ) : null}
        </div>

        {roundsWithCheckins.length === 0 ? (
          <EmptyState>Nobody has checked in yet.</EmptyState>
        ) : (
          <>
            <nav className="mb-4 flex flex-wrap gap-2">
              {roundsWithCheckins.map((round) => (
                <Link
                  key={round.id}
                  href={`/focus-circle?round=${round.id}`}
                  className={`border px-3 py-1.5 text-sm font-semibold ${
                    selectedRound?.id === round.id
                      ? "border-accent bg-accent text-white"
                      : "border-line bg-surface text-muted hover:text-ink"
                  }`}
                >
                  {formatSessionDate(round.date)}
                </Link>
              ))}
            </nav>

            <div className="border-line bg-surface mb-4 flex flex-wrap items-center gap-2 border px-3 py-2">
              <span className="text-muted text-xs font-bold tracking-widest uppercase">
                Needs
              </span>
              <Link
                href={link({ tag: null })}
                className={`px-2 py-1 text-sm ${tagFilter === null ? "text-accent font-bold" : "text-muted"}`}
              >
                All
              </Link>
              {TAGS.map((tag) => (
                <Link
                  key={tag}
                  href={link({ tag })}
                  className={`px-2 py-1 text-sm ${tagFilter === tag ? "text-accent font-bold" : "text-muted hover:text-ink"}`}
                >
                  {NEED_TAG_LABELS[tag]}
                </Link>
              ))}
              <Link
                href={link({ open: openOnly ? null : "1" })}
                className={`border-line ml-auto border px-2 py-1 text-sm font-semibold ${openOnly ? "bg-accent border-accent text-white" : "text-muted"}`}
              >
                Only open needs
              </Link>
            </div>

            {group.length === 0 ? (
              <EmptyState>Nothing matches that filter for this round.</EmptyState>
            ) : (
              <ul className="border-line bg-surface border">
                {group.map((checkin) => {
                  const person = peopleById.get(checkin.participant_id);
                  return (
                    <CheckinRow
                      key={checkin.id}
                      checkin={checkin}
                      person={person}
                      needState={needLiveState(checkin, selectedRound ?? undefined)}
                      intakeName={
                        showIntake && person?.home_cohort_id
                          ? cohortNames.get(person.home_cohort_id)
                          : null
                      }
                      footer={
                        checkin.participant_id === participant.id && checkin.need ? (
                          <ResolveNeedButton
                            id={checkin.id}
                            resolved={checkin.need_state === "resolved"}
                          />
                        ) : null
                      }
                    />
                  );
                })}
              </ul>
            )}
          </>
        )}
      </section>

      <section>
        <SectionTitle>Your past check-ins</SectionTitle>
        {myHistory.length === 0 ? (
          <EmptyState>You have not submitted a check-in yet.</EmptyState>
        ) : (
          <div className="space-y-4">
            {myHistory.map((checkin: FocusCircleCheckin) => {
              const round = roundsById.get(checkin.session_id);
              return (
                <Card key={checkin.id}>
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-muted text-sm">
                      {round ? formatSessionDate(round.date) : "—"}
                    </span>
                    {checkin.previous_outcome ? (
                      <Badge>
                        Previous goal: {GOAL_OUTCOME_LABELS[checkin.previous_outcome]}
                      </Badge>
                    ) : null}
                  </p>
                  <dl className="mt-3 space-y-3">
                    <Entry label="A win" value={checkin.win} />
                    <Entry label="Looking back" value={checkin.look_back_notes} />
                    <Entry label="Focus" value={checkin.focus_next_two_weeks} />
                    <Entry label="Needed" value={checkin.need} />
                    <Entry label="Committed goal" value={checkin.committed_goal} />
                  </dl>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

function Entry({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-muted text-xs font-bold tracking-widest uppercase">
        {label}
      </dt>
      <dd className="prose-plain mt-0.5 text-sm">{value}</dd>
    </div>
  );
}
