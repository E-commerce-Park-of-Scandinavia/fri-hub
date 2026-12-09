"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/data";
import { record } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { ATTENDANCE_STATES } from "@/lib/attendance";
import type { AttendanceState } from "@/lib/types";

export type RegisterState = { status: "idle" | "saved" | "error"; message?: string };

export async function saveRegister(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const admin = await requireAdmin();
  const sessionId = String(formData.get("session_id") ?? "");
  if (!sessionId) return { status: "error", message: "No session chosen." };

  const ids = formData.getAll("participant_id").map(String);
  const rows = [];
  const missingReason: string[] = [];

  for (const id of ids) {
    const state = String(formData.get(`state_${id}`) ?? "");
    if (!ATTENDANCE_STATES.includes(state as AttendanceState)) continue;

    const note = String(formData.get(`note_${id}`) ?? "").trim();

    // Excused is the state that protects someone, so it has to say from what.
    // Without this the register drifts back to ticks and blanks.
    if (state === "excused" && !note) {
      missingReason.push(String(formData.get(`label_${id}`) ?? "Someone"));
    }

    rows.push({
      session_id: sessionId,
      participant_id: id,
      state: state as AttendanceState,
      note: note || null,
      recorded_at: new Date().toISOString(),
      recorded_by: admin.id,
    });
  }

  if (missingReason.length > 0) {
    return {
      status: "error",
      message: `Give a reason for ${missingReason.join(", ")} — an excused absence needs to say why.`,
    };
  }

  if (rows.length === 0) {
    return { status: "error", message: "Nobody to record for this session." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("session_attendance")
    .upsert(rows, { onConflict: "session_id,participant_id" });

  if (error) return { status: "error", message: error.message };

  await record("save_attendance", {
    type: "session",
    id: sessionId,
    detail: {
      people: rows.length,
      away: rows.filter((r) => r.state !== "present").length,
    },
  });

  revalidatePath("/admin/attendance");
  revalidatePath("/schedule");
  return {
    status: "saved",
    message: `Register saved for ${rows.length} ${rows.length === 1 ? "person" : "people"}.`,
  };
}
