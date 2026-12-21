import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { signAvatars } from "@/lib/avatar";
import { daysBetween, todayIso } from "@/lib/format";
import type {
  Benefit,
  Cohort,
  KnowledgeHubItem,
  Participant,
  Program,
  Session,
  SessionAttendance,
} from "@/lib/types";

/** How long after a session its Focus Circle check-in stays open. */
const CHECKIN_WINDOW_DAYS = 7;

/**
 * The signed-in person's participant row. Cached per request so a page that
 * needs it in three places still only asks the database once.
 */
export const getCurrentParticipant = cache(
  async (): Promise<Participant | null> => {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data } = await supabase
      .from("participants")
      .select("*")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    return (data as Participant | null) ?? null;
  },
);

/**
 * Signed in with a real Supabase user but no participants row means the invite
 * flow was bypassed, or the row was deleted. There is nothing to show them.
 */
export async function requireParticipant(): Promise<Participant> {
  const participant = await getCurrentParticipant();
  if (!participant) redirect("/login?error=no-participant");
  return participant;
}

export async function requireAdmin(): Promise<Participant> {
  const participant = await requireParticipant();
  if (participant.role !== "admin") redirect("/");
  return participant;
}

export const getCohort = cache(async (id: string): Promise<Cohort | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("cohorts")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return (data as Cohort | null) ?? null;
});

export const getProgramForCohort = cache(
  async (cohortId: string | null): Promise<Program | null> => {
    if (!cohortId) return null;
    const cohort = await getCohort(cohortId);
    if (!cohort) return null;

    const supabase = await createClient();
    const { data } = await supabase
      .from("programs")
      .select("*")
      .eq("id", cohort.program_id)
      .maybeSingle();
    return (data as Program | null) ?? null;
  },
);

/**
 * Every session this participant's home cohort attends, oldest first.
 * RLS does the filtering — a session not linked to their cohort simply is not here.
 */
export async function getMySessions(): Promise<Session[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("sessions")
    .select("*")
    .order("date", { ascending: true });
  return (data as Session[] | null) ?? [];
}

export async function getSession(id: string): Promise<Session | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("sessions")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return (data as Session | null) ?? null;
}

export function splitSessionsByDate(sessions: Session[]) {
  const today = todayIso();
  const upcoming = sessions.filter((s) => s.date >= today);
  const past = sessions.filter((s) => s.date < today).reverse();
  return { upcoming, past, next: upcoming[0] ?? null };
}

/** Sessions grouped under a month heading, in calendar order. */
export function groupSessionsByMonth(sessions: Session[]) {
  const groups = new Map<string, Session[]>();
  for (const session of sessions) {
    const key = session.date.slice(0, 7);
    const bucket = groups.get(key);
    if (bucket) bucket.push(session);
    else groups.set(key, [session]);
  }
  return [...groups.entries()].map(([month, items]) => ({ month, items }));
}

function hasFocusCircle(session: Session) {
  return (session.agenda_blocks ?? []).some((block) =>
    block.label?.toLowerCase().includes("focus circle"),
  );
}

/**
 * The session whose Focus Circle check-in is currently open: the most recent one
 * that has already happened, within the last week, that actually held a Focus
 * Circle. Returns null on a co-working week, which is the common case.
 */
export async function getOpenCheckinSession(): Promise<Session | null> {
  const today = todayIso();
  const sessions = await getMySessions();
  const candidates = sessions
    .filter(
      (s) =>
        hasFocusCircle(s) &&
        s.date <= today &&
        daysBetween(s.date, today) <= CHECKIN_WINDOW_DAYS,
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  return candidates[0] ?? null;
}

export async function getMyCheckins() {
  const participant = await requireParticipant();
  const supabase = await createClient();
  const { data } = await supabase
    .from("focus_circle_checkins")
    .select("*")
    .eq("participant_id", participant.id)
    .order("submitted_at", { ascending: false });
  return data ?? [];
}

export async function getDirectory(): Promise<Participant[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("participants")
    .select("*")
    .order("full_name", { ascending: true });

  // Photos sit in a private bucket, so hand the pages something they can
  // actually render. One signing request covers the whole directory.
  return signAvatars((data as Participant[] | null) ?? []);
}

export async function getKnowledgeHubItems(): Promise<KnowledgeHubItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("knowledge_hub_items")
    .select("*")
    .order("item_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  return (data as KnowledgeHubItem[] | null) ?? [];
}

export async function getKnowledgeItemsForSession(
  sessionId: string,
): Promise<KnowledgeHubItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("knowledge_hub_items")
    .select("*")
    .eq("session_id", sessionId)
    .order("title", { ascending: true });
  return (data as KnowledgeHubItem[] | null) ?? [];
}

/**
 * Every benefit visible to this participant — partner offers and peer offers
 * together. RLS hides unpublished ones and other cohorts' cohort-specific ones.
 */
export async function getBenefits(): Promise<Benefit[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("benefits")
    .select("*")
    .order("kind", { ascending: true })
    .order("created_at", { ascending: false });
  return (data as Benefit[] | null) ?? [];
}

/** Expired offers are kept, not deleted — but they stop being shown as live. */
export function isExpired(benefit: Benefit) {
  return benefit.valid_until !== null && benefit.valid_until < todayIso();
}

/**
 * This participant's own KPI months, oldest first.
 *
 * Scoped here as well as by RLS, which is not belt and braces: kpi_read_own
 * is `is_admin() or participant_id = current_participant_id()`, so for an
 * admin an unscoped select returns every participant's rows. That is correct
 * as permission — an admin may read them — but wrong as meaning, because this
 * query is what "My KPIs" is built from. Sylvia's own chart was plotting
 * another participant's figures alongside hers, and the headline number and
 * the month-on-month change were computed across the mixture.
 *
 * The policy is the right place for who may read a row. It cannot know which
 * rows a particular page is about.
 */
export async function getMyKpiEntries() {
  const participant = await requireParticipant();
  const supabase = await createClient();
  const { data } = await supabase
    .from("kpi_entries")
    .select("*")
    .eq("participant_id", participant.id)
    .order("period", { ascending: true });
  return data ?? [];
}

/**
 * Knowledge Hub items added in the last three weeks. Used for the nudge on the
 * home page — "new" is time-based rather than per-person read tracking, which
 * would mean storing a last-seen timestamp for everyone to answer a question
 * nobody is really asking.
 */
export function recentlyAdded(items: KnowledgeHubItem[], days = 21) {
  const cutoff = Date.now() - days * 86_400_000;
  return items.filter((i) => new Date(i.created_at).getTime() >= cutoff);
}

export function countRecentlyAdded(items: KnowledgeHubItem[], days = 21) {
  return recentlyAdded(items, days).length;
}

/**
 * Every cohort the signed-in participant belongs to — their intake plus any
 * they have been added to because they share sessions with that group.
 */
export const getMyCohorts = cache(async (): Promise<Cohort[]> => {
  const supabase = await createClient();
  const participant = await getCurrentParticipant();

  // Staff are not members of cohorts — being an admin outranks membership, so
  // a cohort created this morning is theirs without anyone ticking a box.
  if (participant?.role === "admin") {
    const { data } = await supabase
      .from("cohorts")
      .select("*")
      .order("start_date", { ascending: false });
    return (data as Cohort[] | null) ?? [];
  }

  const { data: memberships } = await supabase
    .from("cohort_members")
    .select("cohort_id");

  const ids = (memberships ?? []).map((m) => m.cohort_id as string);
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from("cohorts")
    .select("*")
    .in("id", ids)
    .order("start_date", { ascending: false });
  return (data as Cohort[] | null) ?? [];
});

/** Cohort id → name, for labelling who joined when. */
export async function getCohortNames(): Promise<Map<string, string>> {
  const supabase = await createClient();
  const { data } = await supabase.from("cohorts").select("id, name");
  return new Map(
    ((data as { id: string; name: string }[] | null) ?? []).map((c) => [
      c.id,
      c.name,
    ]),
  );
}

/**
 * The caller's own attendance rows. RLS allows nothing else — a participant
 * can never read a peer's attendance, which is why the summary is safe to
 * show on a page they share.
 */
export async function getMyAttendance(): Promise<SessionAttendance[]> {
  const supabase = await createClient();
  const participant = await getCurrentParticipant();
  if (!participant) return [];

  const { data } = await supabase
    .from("session_attendance")
    .select("*")
    .eq("participant_id", participant.id);
  return (data as SessionAttendance[] | null) ?? [];
}
