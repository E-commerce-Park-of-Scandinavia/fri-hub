"use server";

import { revalidatePath } from "next/cache";
import { record } from "@/lib/audit";
import { requireAdmin } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export type AdminState = { status: "idle" | "ok" | "error"; message?: string };

/**
 * Sets exactly which cohorts a participant belongs to. The intake cohort is
 * always kept — a database trigger puts it back regardless — so this controls
 * the extra cohorts someone gains when two intakes share a room.
 */
export async function setCohortMemberships(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  await requireAdmin();

  const participantId = String(formData.get("participant_id") ?? "");
  const wanted = formData.getAll("cohort_ids").map(String).filter(Boolean);

  const supabase = await createClient();

  const { data: participant } = await supabase
    .from("participants")
    .select("home_cohort_id")
    .eq("id", participantId)
    .maybeSingle();

  // The intake cohort is not optional.
  const home = participant?.home_cohort_id as string | null;
  const final = home ? Array.from(new Set([home, ...wanted])) : wanted;

  const { error: clearError } = await supabase
    .from("cohort_members")
    .delete()
    .eq("participant_id", participantId);
  if (clearError) return { status: "error", message: clearError.message };

  if (final.length > 0) {
    const { error } = await supabase
      .from("cohort_members")
      .insert(final.map((cohort_id) => ({ participant_id: participantId, cohort_id })));
    if (error) return { status: "error", message: error.message };
  }

  await record("set_cohorts", {
    type: "participant",
    id: participantId,
    detail: { cohorts: final.length },
  });

  revalidatePath("/admin/participants");
  revalidatePath("/directory");
  return {
    status: "ok",
    message: `Now in ${final.length} ${final.length === 1 ? "cohort" : "cohorts"}.`,
  };
}
