"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/data";
import { record } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";

export type RetentionState = {
  status: "idle" | "done" | "error";
  message?: string;
};

/**
 * Applies the one-year retention period to one person.
 *
 * The database function does the work in a single transaction; this adds the
 * two things SQL cannot reach — the photo in storage, and the audit entry
 * saying it happened.
 */
export async function anonymiseParticipant(
  _prev: RetentionState,
  formData: FormData,
): Promise<RetentionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return { status: "error", message: "No one was selected." };

  const supabase = await createClient();

  // Read first: afterwards there is nobody left to name in the log, and the
  // photo path is about to be cleared.
  const { data: person } = await supabase
    .from("participants")
    .select("full_name, company_name, photo_url, anonymised_at")
    .eq("id", id)
    .maybeSingle();

  if (!person) return { status: "error", message: "That person no longer exists." };
  if (person.anonymised_at) {
    return { status: "error", message: "That record has already been anonymised." };
  }

  const label = person.company_name ?? person.full_name;

  const { error } = await supabase.rpc("anonymise_participant", { p_id: id });
  if (error) return { status: "error", message: error.message };

  // The photo lives in storage, outside the transaction above. A failure here
  // leaves an orphaned image rather than an identifiable row, so it is worth
  // reporting but not worth undoing the rest.
  let photoWarning = "";
  if (person.photo_url && !person.photo_url.startsWith("http")) {
    const { error: removeError } = await supabase.storage
      .from("avatars")
      .remove([person.photo_url]);
    if (removeError) photoWarning = " The profile photo could not be removed — check storage.";
  }

  await record("anonymise_participant", {
    type: "participant",
    id,
    label,
    detail: { reason: "one-year retention period" },
  });

  revalidatePath("/admin/retention");
  revalidatePath("/admin/participants");
  revalidatePath("/directory");

  return {
    status: "done",
    message: `${label} has been anonymised. Attendance and figures are kept, without a name attached.${photoWarning}`,
  };
}
