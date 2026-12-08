"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { setNeedState, type CheckinState } from "./actions";
import { Button } from "@/components/ui";

function Pending({ resolved }: { resolved: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" tone="secondary" disabled={pending} className="px-4 py-2 text-sm">
      {pending
        ? "Saving…"
        : resolved
          ? "Reopen this need"
          : "Mark this need as resolved"}
    </Button>
  );
}

/** Only shown on your own check-in — the action also checks ownership. */
export default function ResolveNeedButton({
  id,
  resolved,
}: {
  id: string;
  resolved: boolean;
}) {
  const [, action] = useActionState<CheckinState, FormData>(setNeedState, {
    status: "idle",
  });

  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="resolve" value={resolved ? "false" : "true"} />
      <Pending resolved={resolved} />
    </form>
  );
}
