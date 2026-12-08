import { createClient } from "@/lib/supabase/server";
import { daysBetween, todayIso } from "@/lib/format";
import { getMySessions, requireParticipant } from "@/lib/data";
import type { FocusCircleCheckin, Session } from "@/lib/types";

/** A need goes stale four weeks after the round it was raised in. */
export const NEED_EXPIRY_DAYS = 28;

/**
 * A "round" is a session whose agenda holds a Focus Circle — there is no
 * separate rounds table, so the two can never drift apart. Newest first.
 */
export function focusCircleRounds(sessions: Session[]): Session[] {
  return sessions
    .filter((s) =>
      (s.agenda_blocks ?? []).some((b) =>
        b.label?.toLowerCase().includes("focus circle"),
      ),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Expiry is worked out when the page is read rather than written by a nightly
 * job: the same answer, with nothing to schedule, monitor or fix at 3am.
 */
export function needIsExpired(checkin: FocusCircleCheckin, round?: Session) {
  if (!checkin.need || checkin.need_state === "resolved") return false;
  if (!round) return false;
  return daysBetween(round.date, todayIso()) > NEED_EXPIRY_DAYS;
}

export function needLiveState(
  checkin: FocusCircleCheckin,
  round?: Session,
): "open" | "resolved" | "expired" {
  if (checkin.need_state === "resolved") return "resolved";
  return needIsExpired(checkin, round) ? "expired" : "open";
}

/** Every check-in the caller may read. RLS limits this to their own cohort. */
export async function getCohortCheckins(): Promise<FocusCircleCheckin[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("focus_circle_checkins")
    .select("*")
    .order("submitted_at", { ascending: false });
  return (data as FocusCircleCheckin[] | null) ?? [];
}

/**
 * The commitment the caller made in the round before this one — shown at the
 * top of the form so they say how it actually went before writing a new one.
 */
export async function getPreviousCheckin(
  currentSessionId: string,
): Promise<{ checkin: FocusCircleCheckin; round: Session } | null> {
  const participant = await requireParticipant();
  const sessions = await getMySessions();
  const rounds = focusCircleRounds(sessions);

  const currentIndex = rounds.findIndex((r) => r.id === currentSessionId);
  if (currentIndex === -1) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("focus_circle_checkins")
    .select("*")
    .eq("participant_id", participant.id);

  const mine = (data as FocusCircleCheckin[] | null) ?? [];

  // rounds is newest first, so later entries are earlier rounds.
  for (const round of rounds.slice(currentIndex + 1)) {
    const found = mine.find((c) => c.session_id === round.id);
    if (found?.committed_goal) return { checkin: found, round };
  }
  return null;
}
