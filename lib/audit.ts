import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type AuditEntry = {
  id: number;
  at: string;
  actor_participant_id: string | null;
  actor_label: string;
  action: string;
  subject_type: string | null;
  subject_id: string | null;
  subject_label: string | null;
  detail: Record<string, unknown>;
};

/** Plain English for the viewer. Unknown actions fall back to the raw key. */
export const AUDIT_LABELS: Record<string, string> = {
  view_profile: "Opened a profile",
  view_kpis: "Looked at monthly numbers",
  view_focus_circle: "Opened the Focus Circle round sheet",
  view_attendance: "Opened the attendance register",
  view_retention: "Opened the retention page",
  anonymise_participant: "Anonymised a former participant",
  view_audit: "Read this log",
  create_participant: "Added a participant",
  update_participant: "Edited a participant",
  delete_participant: "Removed a participant",
  change_role: "Changed someone's role",
  send_invite: "Sent an invite email",
  set_cohorts: "Changed cohort access",
  save_attendance: "Saved an attendance register",
};

/**
 * Write one line to the audit log.
 *
 * Never throws. A page that cannot be rendered because the logging failed
 * would be a worse outcome than a gap in the log, and the gap is visible.
 */
export async function record(
  action: string,
  subject?: {
    type?: string;
    id?: string | null;
    label?: string | null;
    detail?: Record<string, unknown>;
  },
) {
  try {
    // Next prefetches on hover. Logging those would record visits that never
    // happened, and an audit log that overstates is worse than none.
    const headerList = await headers();
    if (headerList.get("next-router-prefetch")) return;

    const supabase = await createClient();
    await supabase.rpc("record_audit", {
      p_action: action,
      p_subject_type: subject?.type ?? null,
      p_subject_id: subject?.id ?? null,
      p_subject_label: subject?.label ?? null,
      p_detail: subject?.detail ?? {},
    });
  } catch {
    // Deliberately swallowed; see above.
  }
}
