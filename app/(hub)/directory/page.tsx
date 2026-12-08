import Link from "next/link";
import { Avatar } from "@/components/participant-profile";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import {
  getCohortNames,
  getDirectory,
  getMyCohorts,
  requireParticipant,
} from "@/lib/data";

export default async function DirectoryPage() {
  const me = await requireParticipant();
  const [people, myCohorts, cohortNames] = await Promise.all([
    getDirectory(),
    getMyCohorts(),
    getCohortNames(),
  ]);

  const visible = people.filter((p) => p.role !== "admin" || p.id === me.id);

  // Two intakes overlap for half of every year and sit in the same room, so
  // this is one list. The intake label is what tells you who is halfway
  // through their year and who has just arrived.
  const showIntake = myCohorts.length > 1;

  return (
    <>
      <PageHeader
        title="Directory"
        lead={
          me.role === "admin"
            ? `${visible.length} people across every cohort. Click a name to read their profile.`
            : myCohorts.length === 0
              ? "You are not assigned to a cohort yet, so there is nobody to show."
              : `${visible.length} ${visible.length === 1 ? "person" : "people"} across ${myCohorts
                  .map((c) => c.name)
                  .join(" and ")}. Click a name to read their profile.`
        }
      />

      {visible.length === 0 ? (
        <EmptyState>No one else has been added yet.</EmptyState>
      ) : (
        <ul className="border-line bg-surface divide-line divide-y border">
          {visible.map((person) => (
            <li
              key={person.id}
              className="hover:bg-paper flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
            >
              <Link
                href={`/directory/${person.id}`}
                className="group flex min-w-0 flex-1 items-center gap-4"
              >
                <Avatar person={person} size={44} />
                <span className="min-w-0">
                  <span className="group-hover:text-accent flex flex-wrap items-center gap-2 text-sm font-bold">
                    {person.full_name}
                    {person.id === me.id ? (
                      <span className="text-muted font-normal">(you)</span>
                    ) : null}
                    {showIntake && person.home_cohort_id ? (
                      <Badge>{cohortNames.get(person.home_cohort_id) ?? ""}</Badge>
                    ) : null}
                  </span>
                  <span className="text-muted block truncate text-sm">
                    {person.company_name ?? "—"}
                  </span>
                </span>
              </Link>

              <span className="flex min-w-0 flex-col items-start gap-0.5 text-sm sm:items-end">
                <a
                  href={`mailto:${person.email}`}
                  className="text-accent max-w-full truncate underline"
                >
                  {person.email}
                </a>
                {person.phone ? (
                  <a
                    href={`tel:${person.phone.replace(/\s+/g, "")}`}
                    className="text-muted"
                  >
                    {person.phone}
                  </a>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
