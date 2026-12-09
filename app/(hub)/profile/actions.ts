"use server";

import { normaliseUrl } from "@/lib/url";

import { revalidatePath } from "next/cache";
import { requireParticipant } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = { status: "idle" | "saved" | "error"; message?: string };

/**
 * Fields a participant may edit about themselves. Role, status, cohort and email
 * are absent on purpose, and the database trigger guard_participant_self_update
 * puts them back even if someone posts them anyway.
 */
const EDITABLE = [
  "full_name",
  "phone",
  "company_name",
  "company_website",
  "instagram_url",
  "tiktok_url",
  "facebook_url",
  "photo_url",
  "what_company_does",
  "why_started",
  "proud_of",
  "biggest_challenge",
  "good_at",
  "hope_to_get_from_group",
] as const;

export async function saveProfile(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const participant = await requireParticipant();

  // Anything that holds a link gets "https://" added if the person left it off.
  const URL_FIELDS = new Set([
    "company_website",
    "instagram_url",
    "tiktok_url",
    "facebook_url",
  ]);

  const patch: Record<string, string | null> = {};
  for (const field of EDITABLE) {
    const value = String(formData.get(field) ?? "").trim();
    patch[field] = URL_FIELDS.has(field) ? normaliseUrl(value) : value || null;
  }

  if (!patch.full_name) {
    return { status: "error", message: "Your name cannot be empty." };
  }

  // photo_url is an object path in a private bucket, not a link. The storage
  // policy refuses a write outside your own folder, but this field arrives as
  // ordinary form data and is written to the participants row rather than to
  // storage, so without this check someone could point their row at another
  // person's photo, or at any text at all.
  if (patch.photo_url) {
    const mine = ["jpg", "png", "webp"].map(
      (ext) => participant.auth_user_id + "/avatar." + ext,
    );
    if (!participant.auth_user_id || !mine.includes(patch.photo_url)) {
      return {
        status: "error",
        message: "That photo could not be saved. Please upload it again.",
      };
    }
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("participants")
    .update(patch)
    .eq("id", participant.id);

  if (error) return { status: "error", message: error.message };

  revalidatePath("/profile");
  revalidatePath("/directory");
  return { status: "saved" };
}
