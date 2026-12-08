"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { saveRegister, type RegisterState } from "./actions";
import { Button, Input, Notice } from "@/components/ui";
import { ATTENDANCE_LABELS, ATTENDANCE_STATES } from "@/lib/attendance";
import type { AttendanceState, Participant, SessionAttendance } from "@/lib/types";

const IDLE: RegisterState = { status: "idle" };

/** Purple for here, orange for excused, plain dark for missed. No red: an
 *  absence is a fact to record, not an accusation. */
const STATE_STYLE: Record<AttendanceState, string> = {
  present: "has-[:checked]:border-accent has-[:checked]:bg-accent",
  excused: "has-[:checked]:border-highlight has-[:checked]:bg-highlight",
  missed: "has-[:checked]:border-ink has-[:checked]:bg-ink",
};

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
  existing,
}: {
  person: Participant;
  existing: SessionAttendance | undefined;
}) {
  const label = person.company_name ?? person.full_name;
  // Nobody is absent by default. Most people turn up, so the register is one
  // tap for the exceptions rather than thirteen taps for the rule.
  const current = existing?.state ?? "present";

  return (
    <li className="border-line flex flex-wrap items-center gap-x-4 gap-y-3 border-t px-4 py-3">
      <input type="hidden" name="participant_id" value={person.id} />
      <input type="hidden" name={`label_${person.id}`} value={label} />

      <span className="min-w-0 flex-1 basis-48">
        <span className="block text-sm font-bold">{label}</span>
        <span className="text-muted block truncate text-xs">
          {person.full_name}
        </span>
      </span>

      <span className="flex gap-1.5">
        {ATTENDANCE_STATES.map((state) => (
          <label
            key={state}
            className={`border-line bg-surface hover:border-accent cursor-pointer border px-3 py-1.5 text-sm font-semibold select-none has-[:checked]:text-white ${STATE_STYLE[state]}`}
          >
            <input
              type="radio"
              name={`state_${person.id}`}
              value={state}
              defaultChecked={current === state}
              className="sr-only"
            />
            {ATTENDANCE_LABELS[state]}
          </label>
        ))}
      </span>

      <span className="basis-full sm:basis-56">
        <Input
          name={`note_${person.id}`}
          defaultValue={existing?.note ?? ""}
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
  const total = groups.reduce((n, g) => n + g.people.length, 0);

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
                  existing={existing[person.id]}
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
        <Save />
        <span className="text-muted ml-3 text-xs">{total} in the room</span>
      </div>
    </form>
  );
}
