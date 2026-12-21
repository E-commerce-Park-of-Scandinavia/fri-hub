"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { anonymiseParticipant, type RetentionState } from "./actions";
import { Button, Notice } from "@/components/ui";

function Confirm({ name }: { name: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" tone="danger" disabled={pending}>
      {pending ? "Removing…" : `Yes, anonymise ${name}`}
    </Button>
  );
}

/**
 * Two steps on purpose. This cannot be undone, and the difference between a
 * record that still names someone and one that does not is exactly the thing
 * the policy promised, so it should not be one stray click away.
 */
export function AnonymiseButton({ id, name }: { id: string; name: string }) {
  const [asking, setAsking] = useState(false);
  const [state, formAction] = useActionState<RetentionState, FormData>(
    anonymiseParticipant,
    { status: "idle" },
  );

  if (state.status === "done") {
    return <Notice tone="success">{state.message}</Notice>;
  }

  if (!asking) {
    return (
      <div>
        {state.status === "error" && state.message ? (
          <div className="mb-2">
            <Notice tone="error">{state.message}</Notice>
          </div>
        ) : null}
        <Button type="button" onClick={() => setAsking(true)}>
          Anonymise
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm">
        This removes {name}&rsquo;s name, contact details, photo, what they wrote
        about their business, their Focus Circle notes and their questionnaire
        answers. Attendance and monthly figures stay, with no name attached.
        <strong> It cannot be undone.</strong>
      </p>
      <div className="flex flex-wrap gap-2">
        <Confirm name={name} />
        <Button type="button" tone="secondary" onClick={() => setAsking(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
