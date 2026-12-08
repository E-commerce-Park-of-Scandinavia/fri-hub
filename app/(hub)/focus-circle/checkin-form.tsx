"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { saveCheckin, type CheckinState } from "./actions";
import { Button, Field, Notice, Select, Textarea } from "@/components/ui";
import { formatSessionDate } from "@/lib/format";
import {
  GOAL_OUTCOME_LABELS,
  NEED_TAG_LABELS,
  type FocusCircleCheckin,
  type GoalOutcome,
  type NeedTag,
} from "@/lib/types";

const TAGS = Object.keys(NEED_TAG_LABELS) as NeedTag[];
const OUTCOMES = Object.keys(GOAL_OUTCOME_LABELS) as GoalOutcome[];

function SubmitButton({ existing }: { existing: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : existing ? "Update my check-in" : "Submit check-in"}
    </Button>
  );
}

export default function CheckinForm({
  sessionId,
  existing,
  previous,
}: {
  sessionId: string;
  existing: FocusCircleCheckin | null;
  previous: { goal: string; roundDate: string; roundsAgo: number } | null;
}) {
  const [state, formAction] = useActionState<CheckinState, FormData>(saveCheckin, {
    status: "idle",
  });

  // They were away for a round or more, so the goal on screen is older than
  // a fortnight. Still worth asking about, but not worth blocking the whole
  // check-in over: being ill should not lock anyone out.
  const missedRounds = (previous?.roundsAgo ?? 1) > 1;

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="session_id" value={sessionId} />
      <input
        type="hidden"
        name="has_previous"
        value={previous && !missedRounds ? "yes" : "no"}
      />

      {/* Answer for the last commitment before making a new one. */}
      {previous ? (
        <div className="border-accent/30 bg-accent-soft border-l-4 p-4">
          <p className="text-muted text-xs font-bold tracking-widest uppercase">
            Last time you committed to
          </p>
          <p className="prose-plain mt-1 text-base font-semibold">{previous.goal}</p>
          <p className="text-muted mt-1 text-xs">
            Focus Circle, {formatSessionDate(previous.roundDate)}
          </p>

          <fieldset className="mt-4">
            <legend className="mb-2 block text-sm font-semibold">
              How did it go?
              {missedRounds ? (
                <span className="text-muted font-normal">
                  {" "}
                  &mdash; optional, it has been a while
                </span>
              ) : null}
            </legend>
            <div className="flex flex-wrap gap-2">
              {OUTCOMES.map((outcome) => (
                <label
                  key={outcome}
                  className="border-line bg-surface hover:border-accent flex cursor-pointer items-center gap-2 border px-3 py-2 text-sm font-semibold"
                >
                  <input
                    type="radio"
                    name="previous_outcome"
                    value={outcome}
                    defaultChecked={existing?.previous_outcome === outcome}
                    required={!missedRounds}
                  />
                  {GOAL_OUTCOME_LABELS[outcome]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-3">
            <Field label="Anything to add?" hint="Optional, one line.">
              <Textarea
                name="previous_outcome_note"
                rows={2}
                defaultValue={existing?.previous_outcome_note ?? ""}
              />
            </Field>
          </div>
        </div>
      ) : null}

      <Field
        label="Looking back"
        hint="What happened since the last Focus Circle? What did you actually get done?"
      >
        <Textarea
          name="look_back_notes"
          rows={4}
          defaultValue={existing?.look_back_notes ?? ""}
        />
      </Field>

      <Field
        label="A win from these two weeks"
        hint="Anything that went well, however small."
      >
        <Textarea name="win" rows={2} required defaultValue={existing?.win ?? ""} />
      </Field>

      <Field
        label="Focus for the next two weeks"
        hint="Where your attention is going before we meet again."
      >
        <Textarea
          name="focus_next_two_weeks"
          rows={3}
          defaultValue={existing?.focus_next_two_weeks ?? ""}
        />
      </Field>

      <div className="border-line border bg-paper p-4">
        <Field
          label="What do you need from the group?"
          hint="Something the others could help you with. The group sees this."
        >
          <Textarea name="need" rows={2} defaultValue={existing?.need ?? ""} />
        </Field>
        <div className="mt-3 max-w-xs">
          <Field label="What kind of help?">
            <Select name="need_tag" defaultValue={existing?.need_tag ?? "other"}>
              {TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {NEED_TAG_LABELS[tag]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>

      <Field
        label="The goal you are committing to"
        hint="One sentence the group can hold you to."
      >
        <Textarea
          name="committed_goal"
          rows={2}
          defaultValue={existing?.committed_goal ?? ""}
        />
      </Field>

      {state.status === "error" && state.message ? (
        <Notice tone="error">{state.message}</Notice>
      ) : null}
      {state.status === "saved" ? <Notice tone="success">Saved.</Notice> : null}

      <SubmitButton existing={existing !== null} />
    </form>
  );
}
