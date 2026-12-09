import Link from "next/link";
import { Badge, Card, EmptyState, PageHeader, SectionTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/data";
import { record } from "@/lib/audit";
import { focusCircleRounds, needLiveState } from "@/lib/focus-circle";
import { formatSessionDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import {
  GOAL_OUTCOME_LABELS,
  NEED_TAG_LABELS,
  type FocusCircleCheckin,
  type Participant,
  type Session,
} from "@/lib/types";

/**
 * The sheet Sylvia runs the session from: every company's win, need and
 * commitment on one page, and who has not submitted. Deliberately plain —
 * it is read aloud from, not browsed.
 */
export default async function AdminFocusCirclePage({
  searchParams,
}: PageProps<"/admin/focus-circle">) {
  await requireAdmin();
  await record("view_focus_circle");
  const params = await searchParams;
  const supabase = await createClient();

  const [{ data: checkins }, { data: people }, { data: sessions }] =
    await Promise.all([
      supabase
        .from("focus_circle_checkins")
        .select("*")
        .order("submitted_at", { ascending: false }),
      supabase
        .from("participants")
        .select("*")
        .eq("role", "participant")
        .order("company_name"),
      supabase.from("sessions").select("*").order("date", { ascending: false }),
    ]);

  const all = (checkins as FocusCircleCheckin[] | null) ?? [];
  const participants = (people as Participant[] | null) ?? [];
  const rounds = focusCircleRounds((sessions as Session[] | null) ?? []);

  const requested = typeof params.round === "string" ? params.round : null;
  const roundsWithCheckins = rounds.filter((r) =>
    all.some((c) => c.session_id === r.id),
  );
  const round =
    (requested ? rounds.find((r) => r.id === requested) : null) ??
    roundsWithCheckins[0] ??
    rounds[0] ??
    null;

  const forRound = round ? all.filter((c) => c.session_id === round.id) : [];
  const byParticipant = new Map(forRound.map((c) => [c.participant_id, c]));
  const submitted = participants.filter((p) => byParticipant.has(p.id));
  const missing = participants.filter((p) => !byParticipant.has(p.id));

  return (
    <>
      <PageHeader
        title="Focus Circle round sheet"
        lead={
          round
            ? `${formatSessionDate(round.date)} · ${submitted.length} of ${participants.length} submitted`
            : "No Focus Circle rounds yet."
        }
      />

      {rounds.length > 1 ? (
        <nav className="mb-6 flex flex-wrap gap-2">
          {rounds.map((r) => (
            <Link
              key={r.id}
              href={`/admin/focus-circle?round=${r.id}`}
              className={`border px-3 py-1.5 text-sm font-semibold ${
                round?.id === r.id
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {formatSessionDate(r.date)}
            </Link>
          ))}
        </nav>
      ) : null}

      {missing.length > 0 ? (
        <Card className="border-highlight/40 bg-highlight-soft mb-6 border-l-4">
          <SectionTitle>Not submitted ({missing.length})</SectionTitle>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {missing.map((p) => (
              <li key={p.id} className="flex items-center gap-2">
                <span className="font-semibold">
                  {p.company_name ?? p.full_name}
                </span>
                <a href={`mailto:${p.email}`} className="text-accent text-xs underline">
                  remind
                </a>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {forRound.length === 0 ? (
        <EmptyState>Nobody has submitted for this round yet.</EmptyState>
      ) : (
        <ol className="space-y-3">
          {submitted.map((person) => {
            const c = byParticipant.get(person.id)!;
            const state = needLiveState(c, round ?? undefined);
            return (
              <li key={person.id}>
                <Card>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-extrabold">
                      {person.company_name ?? person.full_name}
                      <span className="text-muted ml-2 text-sm font-normal">
                        {person.full_name}
                      </span>
                    </h3>
                    {c.previous_outcome ? (
                      <Badge tone={c.previous_outcome === "hit" ? "accent" : "neutral"}>
                        Last goal: {GOAL_OUTCOME_LABELS[c.previous_outcome]}
                      </Badge>
                    ) : null}
                  </div>

                  <dl className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div>
                      <dt className="text-muted text-xs font-bold tracking-widest uppercase">
                        Win
                      </dt>
                      <dd className="prose-plain mt-0.5 text-sm">{c.win ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted text-xs font-bold tracking-widest uppercase">
                        Need
                        {c.need_tag ? ` · ${NEED_TAG_LABELS[c.need_tag]}` : ""}
                        {state !== "open" ? ` (${state})` : ""}
                      </dt>
                      <dd className="prose-plain mt-0.5 text-sm">{c.need ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted text-xs font-bold tracking-widest uppercase">
                        Commitment
                      </dt>
                      <dd className="prose-plain mt-0.5 text-sm font-semibold">
                        {c.committed_goal ?? "—"}
                      </dd>
                    </div>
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
