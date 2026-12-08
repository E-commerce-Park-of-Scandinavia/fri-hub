"use server";

import { revalidatePath } from "next/cache";
import { getOpenCheckinSession, requireParticipant } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { GoalOutcome, NeedTag } from "@/lib/types";

export type CheckinState = { status: "idle" | "saved" | "error"; message?: string };

const TAGS: NeedTag[] = [
  "intro",
  "feedback",
  "skill",
  "supplier",
  "customer",
  "tool",
  "decision",
  "other",
];
const OUTCOMES: GoalOutcome[] = ["hit", "partly", "missed"];

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim() || null;
}

export async function saveCheckin(
  _prev: CheckinState,
  formData: FormData,
): Promise<CheckinState> {
  const participant = await requireParticipant();
  const sessionId = String(formData.get("session_id") ?? "");

  // Re-derive the open round server-side: a posted session_id is not a permission.
  const openSession = await getOpenCheckinSession();
  if (!openSession || openSession.id !== sessionId) {
    return {
      status: "error",
      message: "That Focus Circle is no longer open for check-ins.",
    };
  }

  const win = text(formData, "win");
  if (!win) {
    return { status: "error", message: "Please name one win, however small." };
  }

  const tagRaw = String(formData.get("need_tag") ?? "");
  const outcomeRaw = String(formData.get("previous_outcome") ?? "");
  const need = text(formData, "need");

  // The goal check is only required when there is a previous commitment to
  // answer for; the form says so with a hidden field.
  if (formData.get("has_previous") === "yes" && !OUTCOMES.includes(outcomeRaw as GoalOutcome)) {
    return {
      status: "error",
      message: "Say how the last goal went — hit, partly, or missed.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("focus_circle_checkins").upsert(
    {
      participant_id: participant.id,
      session_id: sessionId,
      previous_outcome: OUTCOMES.includes(outcomeRaw as GoalOutcome)
        ? (outcomeRaw as GoalOutcome)
        : null,
      previous_outcome_note: text(formData, "previous_outcome_note"),
      look_back_notes: text(formData, "look_back_notes"),
      win,
      focus_next_two_weeks: text(formData, "focus_next_two_weeks"),
      need,
      need_tag: need && TAGS.includes(tagRaw as NeedTag) ? (tagRaw as NeedTag) : null,
      committed_goal: text(formData, "committed_goal"),
      submitted_at: new Date().toISOString(),
    },
    { onConflict: "participant_id,session_id" },
  );

  if (error) return { status: "error", message: error.message };

  revalidatePath("/focus-circle");
  revalidatePath("/");
  return { status: "saved" };
}

/** Only the person who raised a need may close it. */
export async function setNeedState(
  _prev: CheckinState,
  formData: FormData,
): Promise<CheckinState> {
  const participant = await requireParticipant();
  const resolve = formData.get("resolve") === "true";

  const supabase = await createClient();
  const { error } = await supabase
    .from("focus_circle_checkins")
    .update({ need_state: resolve ? "resolved" : "open" })
    .eq("id", String(formData.get("id") ?? ""))
    .eq("participant_id", participant.id);

  if (error) return { status: "error", message: error.message };

  revalidatePath("/focus-circle");
  return { status: "saved" };
}
