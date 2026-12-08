import { Card } from "@/components/ui";
import { attendanceRatio, type AttendanceSummary } from "@/lib/attendance";

/**
 * What a participant sees about their own attendance, and nobody else does.
 * A count, not a grade: no percentage in large type, no red, no warning
 * triangle. The second line only appears when there is something to say.
 */
export function AttendanceSummaryCard({
  summary,
  contactEmail,
}: {
  summary: AttendanceSummary;
  contactEmail: string;
}) {
  if (summary.recorded === 0) return null;

  const asides: string[] = [];
  if (summary.excused > 0) {
    asides.push(
      `${summary.excused} excused — ${summary.excused === 1 ? "that does" : "those do"} not count against you`,
    );
  }
  if (summary.missed > 0 && !summary.needsAWord) {
    asides.push(`${summary.missed} missed`);
  }

  return (
    <Card className="mb-8">
      <p className="text-muted text-xs font-bold tracking-widest uppercase">
        Your attendance
      </p>
      <p className="mt-1 text-lg font-extrabold">
        At {attendanceRatio(summary)} sessions so far
      </p>
      {asides.length > 0 ? (
        <p className="text-muted mt-1 text-sm">
          {asides.join(" · ")}
        </p>
      ) : null}

      {summary.needsAWord ? (
        <p className="border-line text-muted mt-3 border-t pt-3 text-sm">
          You have missed {summary.missed} sessions with no reason recorded. If
          something is getting in the way,{" "}
          <a href={`mailto:${contactEmail}`} className="text-accent underline">
            say so
          </a>
          {" "}— most of what the programme gives you happens in the room.
        </p>
      ) : null}
    </Card>
  );
}
