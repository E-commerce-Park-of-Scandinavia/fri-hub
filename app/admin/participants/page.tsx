import ParticipantsAdmin from "./participants-admin";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { Cohort, Participant } from "@/lib/types";

export default async function AdminParticipantsPage() {
  await requireAdmin();
  const supabase = await createClient();

  const [{ data: participants }, { data: cohorts }, { data: memberships }] =
    await Promise.all([
      supabase.from("participants").select("*").order("full_name"),
      supabase.from("cohorts").select("*").order("start_date", { ascending: false }),
      supabase.from("cohort_members").select("participant_id, cohort_id"),
    ]);

  // participant id → every cohort they can see, not just their intake.
  const cohortsByParticipant: Record<string, string[]> = {};
  for (const m of (memberships as { participant_id: string; cohort_id: string }[] | null) ?? []) {
    (cohortsByParticipant[m.participant_id] ??= []).push(m.cohort_id);
  }

  return (
    <>
      <PageHeader
        title="Participants"
        lead="Adding someone here is what lets them sign in. There is no public sign-up. While two intakes overlap, add people to both cohorts so they can see each other."
      />
      <ParticipantsAdmin
        participants={(participants as Participant[] | null) ?? []}
        cohorts={(cohorts as Cohort[] | null) ?? []}
        cohortsByParticipant={cohortsByParticipant}
      />
    </>
  );
}
