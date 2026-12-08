import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import {
  GOAL_OUTCOME_LABELS,
  NEED_TAG_LABELS,
  type FocusCircleCheckin,
  type Participant,
} from "@/lib/types";

function OutcomeMarker({ checkin }: { checkin: FocusCircleCheckin }) {
  if (!checkin.previous_outcome) return null;
  const tone =
    checkin.previous_outcome === "hit"
      ? "bg-accent-soft text-accent border-accent/25"
      : checkin.previous_outcome === "partly"
        ? "bg-highlight-soft text-highlight border-highlight/30"
        : "bg-paper text-muted border-line";
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-xs font-semibold ${tone}`}
      title="How their previous goal went"
    >
      Last goal: {GOAL_OUTCOME_LABELS[checkin.previous_outcome]}
    </span>
  );
}

/**
 * One company's round, as the group sees it. "Looking back" is collapsed so a
 * list of fifteen stays scannable — the win, the need and the commitment are
 * what the room acts on.
 */
export function CheckinCard({
  checkin,
  person,
  needState,
  footer,
}: {
  checkin: FocusCircleCheckin;
  person: Participant | undefined;
  needState: "open" | "resolved" | "expired";
  footer?: React.ReactNode;
}) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-lg leading-tight font-extrabold">
            {person ? (
              <Link href={`/focus-circle/${person.id}`} className="hover:text-accent">
                {person.company_name ?? person.full_name}
              </Link>
            ) : (
              "Unknown"
            )}
          </h3>
          {person?.company_name ? (
            <p className="text-muted text-sm">{person.full_name}</p>
          ) : null}
        </div>
        <OutcomeMarker checkin={checkin} />
      </div>

      {checkin.win ? (
        <div className="mt-4">
          <p className="text-muted text-xs font-bold tracking-widest uppercase">
            A win
          </p>
          <p className="prose-plain mt-0.5 text-sm">{checkin.win}</p>
        </div>
      ) : null}

      {checkin.need ? (
        <div className="border-line mt-4 border-t pt-3">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-muted text-xs font-bold tracking-widest uppercase">
              Needs
            </span>
            {checkin.need_tag ? (
              <Badge tone="accent">{NEED_TAG_LABELS[checkin.need_tag]}</Badge>
            ) : null}
            {needState === "resolved" ? <Badge>Resolved</Badge> : null}
            {needState === "expired" ? <Badge>Expired</Badge> : null}
          </p>
          <p className="prose-plain mt-1 text-sm">{checkin.need}</p>
        </div>
      ) : null}

      {checkin.committed_goal ? (
        <div className="border-line mt-4 border-t pt-3">
          <p className="text-muted text-xs font-bold tracking-widest uppercase">
            Committed to
          </p>
          <p className="prose-plain mt-0.5 text-sm font-semibold">
            {checkin.committed_goal}
          </p>
        </div>
      ) : null}

      {checkin.look_back_notes ? (
        <details className="mt-3">
          <summary className="text-muted cursor-pointer text-xs font-semibold">
            Looking back
          </summary>
          <p className="prose-plain mt-2 text-sm">{checkin.look_back_notes}</p>
        </details>
      ) : null}

      {footer ? <div className="border-line mt-4 border-t pt-3">{footer}</div> : null}
    </Card>
  );
}
