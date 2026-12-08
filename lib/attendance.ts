import type { AttendanceState, Session, SessionAttendance } from "@/lib/types";

export const ATTENDANCE_STATES: AttendanceState[] = [
  "present",
  "excused",
  "missed",
];

export const ATTENDANCE_LABELS: Record<AttendanceState, string> = {
  present: "Here",
  excused: "Excused",
  missed: "Missed",
};

/**
 * Co-working days are drop-in and have never been registered. Everything else
 * is a session someone is expected at, which is exactly the eight columns the
 * old spreadsheet had.
 */
export function isRegisteredSession(session: Session) {
  return session.session_type !== "co_working";
}

/** More than two unexplained absences is the point worth noticing. */
export const UNEXCUSED_LIMIT = 2;

export type AttendanceSummary = {
  /** Sessions where a register was taken for this person. The denominator. */
  recorded: number;
  present: number;
  excused: number;
  missed: number;
  /** Past the limit on unexplained absences — worth a quiet word, not a telling-off. */
  needsAWord: boolean;
};

export function summarise(rows: SessionAttendance[]): AttendanceSummary {
  const count = (state: AttendanceState) =>
    rows.filter((r) => r.state === state).length;

  const missed = count("missed");
  return {
    recorded: rows.length,
    present: count("present"),
    excused: count("excused"),
    missed,
    // Excused absences never count here. That is the whole reason the third
    // state exists: being ill must not put anyone over a line.
    needsAWord: missed > UNEXCUSED_LIMIT,
  };
}

/** "5 of 7" — never a bare percentage, which reads as a grade. */
export function attendanceRatio(summary: AttendanceSummary) {
  return `${summary.present} of ${summary.recorded}`;
}
