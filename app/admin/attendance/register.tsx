"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { saveRegister, type RegisterState } from "./actions";
import { Button, Input, Notice } from "@/components/ui";
import { ATTENDANCE_LABELS, ATTENDANCE_STATES } from "@/lib/attendance";
import type { AttendanceState, Participant, SessionAttendance } from "@/lib/types";

const IDLE: RegisterState = { status: "idle" };

/** Purple for here, orange for excused, plain dark for missed. No red: an
 *  absence is a fact to record, not an accusation. */
const STATE_STYLE: Record<AttendanceState, string> = {
  present: "border-accent bg-accent text-white",
  excused: "border-highlight bg-highlight text-white",
  missed: "border-ink bg-ink text-white",
};

type Mark = { state: AttendanceState; note: string };

function Save() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save register"}
    </Button>
  );
}

function Row({
  person,
  mark,
  onChange,
}: {
  person: Participant;
  mark: Mark;
  onChange: (next: Mark) => void;
}) {
  const label = person.company_name ?? person.full_name;

  return (
    <li className="border-line flex flex-wrap items-center gap-x-4 gap-y-3 border-t px-4 py-3">
      <input type="hidden" name="participant_id" value={person.id} />
      <input type="hidden" name={`label_${person.id}`} value={label} />
      <input type="hidden" name={`state_${person.id}`} value={mark.state} />

      <span className="min-w-0 flex-1 basis-48">
        <span className="block text-sm font-bold">{label}</span>
        <span className="text-muted block truncate text-xs">
          {person.full_name}
        </span>
      </span>

      <span className="flex gap-1.5">
        {ATTENDANCE_STATES.map((state) => (
          <button
            key={state}
            type="button"
            aria-pressed={mark.state === state}
            onClick={() => onChange({ ...mark, state })}
            className={`cursor-pointer border px-3 py-1.5 text-sm font-semibold ${
              mark.state === state
                ? STATE_STYLE[state]
                : "border-line bg-surface hover:border-accent"
            }`}
          >
            {ATTENDANCE_LABELS[state]}
          </button>
        ))}
      </span>

      <span className="basis-full sm:basis-56">
        <Input
          name={`note_${person.id}`}
          value={mark.note}
          onChange={(e) => onChange({ ...mark, note: e.target.value })}
          placeholder="sick, holiday, left early…"
          aria-label={`Note for ${label}`}
        />
      </span>
    </li>
  );
}

export default function Register({
  sessionId,
  groups,
  existing,
}: {
  sessionId: string;
  groups: { cohortName: string; people: Participant[] }[];
  existing: Record<string, SessionAttendance>;
}) {
  const [state, action] = useActionState(saveRegister, IDLE);

  // Held in state rather than left to the DOM. React resets an uncontrolled
  // form once its action returns, so a register rejected for a missing reason
  // would throw away every other change made on the way down the list.
  //
  // Nobody is absent by default: most people turn up, so taking the register
  // is a tap or two for the exceptions rather than fifteen for the rule.
  const [marks, setMarks] = useState<Record<string, Mark>>(() =>
    Object.fromEntries(
      groups.flatMap((g) =>
        g.people.map((p) => [
          p.id,
          {
            state: existing[p.id]?.state ?? ("present" as AttendanceState),
            note: existing[p.id]?.note ?? "",
          },
        ]),
      ),
    ),
  );

  const setMark = (id: string, next: Mark) =>
    setMarks((all) => ({ ...all, [id]: next }));

  const total = groups.reduce((n, g) => n + g.people.length, 0);
  const away = Object.values(marks).filter((m) => m.state !== "present").length;

  return (
    <form action={action}>
      <input type="hidden" name="session_id" value={sessionId} />

      <div className="border-line bg-surface border">
        {groups.map((group) => (
          <section key={group.cohortName}>
            {groups.length > 1 ? (
              <h3 className="bg-paper text-muted border-line border-t px-4 py-2 text-xs font-bold tracking-widest uppercase">
                {group.cohortName}
              </h3>
            ) : null}
            <ul>
              {group.people.map((person) => (
                <Row
                  key={person.id}
                  person={person}
                  mark={marks[person.id] ?? { state: "present", note: "" }}
                  onChange={(next) => setMark(person.id, next)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {state.status !== "idle" && state.message ? (
          <Notice tone={state.status === "error" ? "error" : "success"}>
            {state.message}
          </Notice>
        ) : null}
        <p className="text-muted text-xs">
          Everyone starts as Here — change only the people who were not. An
          excused absence needs a reason, and never counts against anyone.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Save />
          <span className="text-muted text-xs">
            {total} in the room
            {away > 0 ? ` · ${away} away` : ""}
          </span>
        </div>
      </div>
    </form>
  );
}
