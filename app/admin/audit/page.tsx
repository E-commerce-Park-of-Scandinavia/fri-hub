import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/data";
import { AUDIT_LABELS, record, type AuditEntry } from "@/lib/audit";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 200;

/**
 * "Who looked at this, and when." Nobody can edit or delete from here — the
 * table has a read policy and no write policy at all, so even an admin can
 * only read it. Opening this page is itself logged.
 */
export default async function AdminAuditPage({
  searchParams,
}: PageProps<"/admin/audit">) {
  await requireAdmin();
  const params = await searchParams;
  const actor = typeof params.actor === "string" ? params.actor : null;

  await record("view_audit");

  const supabase = await createClient();
  let query = supabase
    .from("audit_log")
    .select("*")
    .order("at", { ascending: false })
    .limit(PAGE_SIZE);
  if (actor) query = query.eq("actor_participant_id", actor);

  const { data, error } = await query;
  const entries = (data as AuditEntry[] | null) ?? [];

  const actors = new Map<string, string>();
  for (const e of entries) {
    if (e.actor_participant_id) actors.set(e.actor_participant_id, e.actor_label);
  }

  return (
    <>
      <PageHeader
        title="Audit log"
        lead={
          error
            ? "The audit table is not installed yet — run migration 0016."
            : `The last ${PAGE_SIZE} things anyone did that touched someone else's details. Append-only: nobody, including you, can edit or delete it.`
        }
      />

      {actors.size > 1 ? (
        <nav className="mb-6 flex flex-wrap gap-2">
          <Link
            href="/admin/audit"
            className={`border px-3 py-1.5 text-sm font-semibold ${
              actor
                ? "border-line bg-surface text-muted hover:text-ink"
                : "border-accent bg-accent text-white"
            }`}
          >
            Everyone
          </Link>
          {[...actors].map(([id, label]) => (
            <Link
              key={id}
              href={`/admin/audit?actor=${id}`}
              className={`border px-3 py-1.5 text-sm font-semibold ${
                actor === id
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      ) : null}

      {entries.length === 0 ? (
        <EmptyState>
          {error
            ? "Nothing to show until the migration has been run."
            : "Nothing recorded yet."}
        </EmptyState>
      ) : (
        <div className="border-line bg-surface overflow-x-auto border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-paper text-muted text-xs tracking-widest uppercase">
                <th className="px-4 py-2 text-left font-bold">When</th>
                <th className="px-4 py-2 text-left font-bold">Who</th>
                <th className="px-4 py-2 text-left font-bold">Did what</th>
                <th className="px-4 py-2 text-left font-bold">To whom</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-line border-t align-top">
                  <td className="text-muted px-4 py-2 whitespace-nowrap">
                    {formatDateTime(e.at)}
                  </td>
                  <td className="px-4 py-2 font-semibold">{e.actor_label}</td>
                  <td className="px-4 py-2">
                    {AUDIT_LABELS[e.action] ?? e.action}
                    {e.action === "change_role" && e.detail?.from ? (
                      <span className="text-muted">
                        {" "}
                        ({String(e.detail.from)} → {String(e.detail.to)})
                      </span>
                    ) : null}
                  </td>
                  <td className="text-muted px-4 py-2">
                    {e.subject_label ??
                      (typeof e.detail?.email === "string" ? e.detail.email : "—")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
