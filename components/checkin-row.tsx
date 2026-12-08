import Link from "next/link";
import { Badge } from "@/components/ui";
import {
  GOAL_OUTCOME_LABELS,
  NEED_TAG_LABELS,
  type FocusCircleCheckin,
  type Participant,
} from "@/lib/types";

/**
 * One line per company. Two intakes in the room means up to about 26 of these
 * a round, so the row carries only what the room acts on — the win, the need,
 * the commitment — and the name links through to that company's full history.
 */
export function CheckinRow({
  checkin,
  person,
  needState,
  intakeName,
  footer,
}: {
  checkin: FocusCircleCheckin;
  person: Participant | undefined;
  needState: "open" | "resolved" | "expired";
  intakeName?: string | null;
  footer?: React.ReactNode;
}) {
  const outcomeTone =
    checkin.previous_outcome === "hit"
      ? "bg-accent-soft text-accent border-accent/25"
      : checkin.previous_outcome === "partly"
        ? "bg-highlight-soft text-highlight border-highlight/30"
        : "bg-paper text-muted border-line";

  return (
    <li className="border-line border-b last:border-b-0">
      <div className="px-4 py-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="text-base font-extrabold">
            {person ? (
              <Link
                href={`/focus-circle/${person.id}`}
                className="hover:text-accent underline-offset-2 hover:underline"
              >
                {person.company_name ?? person.full_name}
              </Link>
            ) : (
              "Unknown"
            )}
          </h3>
          {person?.company_name ? (
            <span className="text-muted text-sm">{person.full_name}</span>
          ) : null}
          {intakeName ? <Badge>{intakeName}</Badge> : null}
          {checkin.previous_outcome ? (
            <span
              className={`ml-auto inline-flex items-center border px-2 py-0.5 text-xs font-semibold ${outcomeTone}`}
            >
              Last goal: {GOAL_OUTCOME_LABELS[checkin.previous_outcome]}
            </span>
          ) : null}
        </div>

        <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted text-xs font-bold tracking-widest uppercase">
              Win
            </dt>
            <dd className="prose-plain mt-0.5">{checkin.win ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted flex flex-wrap items-center gap-1.5 text-xs font-bold tracking-widest uppercase">
              Needs
              {checkin.need_tag ? (
                <span className="text-accent normal-case">
                  {NEED_TAG_LABELS[checkin.need_tag]}
                </span>
              ) : null}
              {needState !== "open" ? (
                <span className="font-normal normal-case">({needState})</span>
              ) : null}
            </dt>
            <dd className="prose-plain mt-0.5">{checkin.need ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted text-xs font-bold tracking-widest uppercase">
              Committed to
            </dt>
            <dd className="prose-plain mt-0.5 font-semibold">
              {checkin.committed_goal ?? "—"}
            </dd>
          </div>
        </dl>

        {checkin.look_back_notes ? (
          <details className="mt-2">
            <summary className="text-muted cursor-pointer text-xs font-semibold">
              Looking back
            </summary>
            <p className="prose-plain mt-1 text-sm">{checkin.look_back_notes}</p>
          </details>
        ) : null}

        {footer ? <div className="mt-3">{footer}</div> : null}
      </div>
    </li>
  );
}
