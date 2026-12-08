// One-off: the attendance columns of "Deltagarförteckning inkubatorn 2023-2026"
// as they stood on 8 December 2026, imported into session_attendance.
//
// The grid below is kept verbatim in the spreadsheet's own notation so the
// import can be checked against the sheet by eye:
//
//   "1"          present
//   "1 <note>"   present, with a note ("left early")
//   "x <reason>" away and said why  -> excused, never counts against them
//   "x"          away, no reason in the sheet -> missed
//   ""           cell was blank -> no row at all, nothing is assumed
//
// Two rows of the sheet are not imported: CampingShop (Daniela Suhrborg) and
// Ateljé Amanda (Amanda Fransson) both dropped out and are no longer
// participants in the hub.
//
// Run from the repo root:  node supabase/backfill/0015_attendance_from_sheet.js
// Safe to run twice: rows are upserted on (session_id, participant_id).

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(ROOT, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);

const URL = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const H = {
  apikey: KEY,
  Authorization: "Bearer " + KEY,
  "Content-Type": "application/json",
};

// The eight session dates that are columns in the sheet, in sheet order.
const DATES = [
  "2026-09-08",
  "2026-09-22",
  "2026-10-06",
  "2026-10-20",
  "2026-11-03",
  "2026-11-17",
  "2026-12-01",
];

// Keyed by company_name exactly as it is stored in participants.
const SHEET = {
  "ByMarton": ["1", "1", "1", "1", "", "1", "x holiday"],
  "High and Low": ["x sick", "1", "1", "x sick", "", "1", "1"],
  "Elisabet Prag": ["1", "1", "1", "1", "", "1", "1"],
  "ABV Games": ["1 left early", "1", "1", "1", "x Amsterdam", "1", "1"],
  // The sheet had a bare x for 3 and 17 Nov; Sylvia supplied both reasons
  // afterwards, so neither is an unexplained absence.
  "Pokexclusive": ["x sick", "1", "1", "1", "x conference", "x preparation of the incubator", "1"],
  "Holisté": ["1", "x holiday", "1", "1", "x company", "1", "1"],
  "DTK Greenhouse": ["1 left early", "x car problem", "1", "1", "", "1", "1"],
  "Kristallthornet": ["1", "1", "1", "x at trade fair", "1", "1", "1"],
  "TellMeYourStories": ["1", "1", "1", "1", "", "1", "1"],
  "Holistisk Livskraft": ["1", "1", "x exam", "1", "1", "1", "x school exam"],
  "Studio Minerva jewellery": ["x freelance job", "1", "1", "1", "1", "1", "x sick"],
  "Evelinas": ["1", "x sick", "1", "1", "1", "1", "x sick"],
  "Fermeni": ["1", "1", "1", "1 two attended", "1", "1", "x argentina"],
};

function parseCell(cell) {
  const value = cell.trim();
  if (!value) return null;

  const [first, ...rest] = value.split(/\s+/);
  const note = rest.join(" ") || null;

  if (first.toLowerCase() === "x") {
    // A reason in the sheet is what makes an absence excused. A bare x is an
    // absence nobody explained, and only those count towards the nudge.
    return { state: note ? "excused" : "missed", note };
  }
  return { state: "present", note };
}

const get = (p) => fetch(URL + "/rest/v1/" + p, { headers: H }).then((r) => r.json());

(async () => {
  const sessions = await get("sessions?select=id,date");
  const people = await get("participants?select=id,company_name,full_name");
  const admin = await get("participants?select=id&email=eq.sylvia@ecommercepark.se");

  const sessionByDate = new Map(sessions.map((s) => [s.date, s.id]));
  const personByCompany = new Map(
    people.filter((p) => p.company_name).map((p) => [p.company_name, p.id]),
  );
  const recordedBy = admin[0] ? admin[0].id : null;

  const rows = [];
  const tally = { present: 0, excused: 0, missed: 0, blank: 0 };

  for (const [company, cells] of Object.entries(SHEET)) {
    const participantId = personByCompany.get(company);
    if (!participantId) {
      console.error("  !! no participant for company: " + company);
      process.exitCode = 1;
      continue;
    }
    cells.forEach((cell, i) => {
      const parsed = parseCell(cell);
      if (!parsed) {
        tally.blank += 1;
        return;
      }
      const sessionId = sessionByDate.get(DATES[i]);
      if (!sessionId) {
        console.error("  !! no session on " + DATES[i]);
        process.exitCode = 1;
        return;
      }
      tally[parsed.state] += 1;
      rows.push({
        session_id: sessionId,
        participant_id: participantId,
        state: parsed.state,
        note: parsed.note,
        recorded_at: new Date().toISOString(),
        recorded_by: recordedBy,
      });
    });
  }

  if (process.exitCode) {
    console.error("\n  nothing written — fix the mismatches above first");
    return;
  }

  const res = await fetch(
    URL + "/rest/v1/session_attendance?on_conflict=session_id,participant_id",
    {
      method: "POST",
      headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(rows),
    },
  );
  if (!res.ok) {
    console.error(res.status, (await res.text()).slice(0, 400));
    process.exitCode = 1;
    return;
  }

  console.log("  companies   " + Object.keys(SHEET).length);
  console.log("  rows        " + rows.length);
  console.log("  present     " + tally.present);
  console.log("  excused     " + tally.excused);
  console.log("  missed      " + tally.missed);
  console.log("  left blank  " + tally.blank + " (no register recorded)");
})();
