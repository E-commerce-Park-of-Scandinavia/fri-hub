# FRI Hub — setup

Everything here is a one-time job. Once it is done, running the hub is just
adding people and sessions in `/admin`.

Steps 1–3 must be done by a person, not by Claude Code: they involve creating
accounts and entering passwords.

---

## 1. Accounts (do this first)

The point of this step is that **no account is tied to Sylvia's personal login**.
Each service gets an organisation/team owned by `info@ecommercepark.se`, with
named colleagues invited as members.

### GitHub — an Organization, not a personal repo

1. Sign in to GitHub (or create an account using `info@ecommercepark.se`).
2. Go to **Settings → Organizations → New organization** and pick the **Free** plan.
3. Organization name: `ecommerce-park-scandinavia` (or similar).
   Contact email: `info@ecommercepark.se`.
4. Inside the org: **New repository** → name `fri-hub` → **Private**.
5. **People → Invite member** for each colleague who should be able to maintain
   this. Give at least one other person the **Owner** role, so the account is not
   a single point of failure.

Then push this project to it:

```bash
git remote add origin https://github.com/YOUR-ORG/fri-hub.git
```

```bash
git push -u origin main
```

### Vercel — a Team, not a personal account

1. Go to vercel.com and **Sign up with GitHub**, using the account that owns the org.
2. Create a **Team** (Hobby plan is free). Name it after the organisation.
3. **Settings → General → Team Email**: `info@ecommercepark.se`.
4. **Settings → Members**: invite the same colleagues.
5. **Add New → Project** → import the `fri-hub` repo from the GitHub org.
   Do **not** deploy yet — it needs the environment variables from step 2.

### Supabase — an Organization

1. Go to supabase.com and sign up.
2. Create an **Organization** (Free plan), billing email `info@ecommercepark.se`.
3. **New project** inside it: name `fri-hub`, region **Frankfurt (eu-central-1)** —
   closest to Helsingborg, and keeps participant data inside the EU.
4. Save the database password somewhere safe (a password manager, not a document).
5. **Organization Settings → Team → Invite** the same colleagues.

---

## 2. Environment variables

In Supabase: **Project Settings → API**. Copy:

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **service_role key** → `SUPABASE_SERVICE_ROLE_KEY`

Locally, copy `.env.example` to `.env.local` and fill those in. `.env.local` is
git-ignored and must never be committed.

In Vercel, add these under **Settings → Environment Variables**:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | from Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from Supabase |
| `NEXT_PUBLIC_SITE_URL` | your real domain, e.g. `https://hub.ecommercepark.se` — no trailing slash |
| `SUPABASE_SERVICE_ROLE_KEY` | from Supabase — **never** rename this with a `NEXT_PUBLIC_` prefix |

The service_role key bypasses all security rules. It is used in exactly one place
(`lib/supabase/admin.ts`, for sending invite emails) and never reaches the browser.

---

## 3. Create the database

In Supabase: **SQL Editor → New query**. Run these three files in order, pasting
the contents of each and clicking **Run**:

1. `supabase/migrations/0001_schema.sql` — tables
2. `supabase/migrations/0002_rls.sql` — the access rules
3. `supabase/seed.sql` — the programme, both cohorts, and the Sept–Dec 2026 sessions

Optionally, `supabase/seed_demo_participants.sql` adds six fake participants so
the directory has something in it while you are testing. Delete them before launch:

```sql
delete from participants where email like '%@example.test';
```

### Then fix the placeholders

The seed contains deliberate `REPLACE-ME` values. Set them in `/admin` once you
can log in, or directly in the SQL editor:

- **Sylvia's admin email** — the seed uses `sylvia@ecommercepark.se`. If that is
  not the real address, change it before doing anything else, or nobody can reach
  `/admin`:
  ```sql
  update participants set email = 'your.real@ecommercepark.se' where role = 'admin';
  ```
- **Slack links** — the workspace invite URL on the programme, and the channel URL
  on each cohort (`/admin/programmes` and `/admin/cohorts`).
- **Cohort dates** — Spring 2026's start date and Autumn 2026's expected end date
  are assumptions. See the comment at the top of `seed.sql`.

---

## 4. Auth settings

In Supabase: **Authentication → URL Configuration**

- **Site URL**: your production domain.
- **Redirect URLs**: add both
  - `http://localhost:3000/**`
  - `https://your-domain/**`

In **Authentication → Providers → Email**: turn **Confirm email** on, and leave
**Enable email signups** as is — the app passes `shouldCreateUser: false`, so an
address that has not been invited cannot create an account regardless.

---

## 4a. Sign-in: the email link, and only the email link

Sign-in is a one-time link sent to the address on the participant's row.
There is no password, no Google button and no other provider.

Google sign-in was built in December 2026 and removed before launch. It was
a decision about what the hub should depend on, not a technical failure:
publishing a Google consent screen requires a privacy policy, terms of
service and a verified domain, and leaving it unpublished shows every
participant a "Google hasn't verified this app" warning. Adding it back means
accepting that paperwork — see `docs/privacy-policy.md`, which was written for
it and is worth having regardless.

### What stops an uninvited address

`sendMagicLink` passes `shouldCreateUser: false`, so Supabase will not create
an account for an address that has not been invited. The form answers the same
way either way, so it cannot be used to find out who is on the programme.

`app/auth/confirm/route.ts` is the second gate: being signed in is not
membership here. An auth user with no `participants` row is signed straight
back out. Nothing in the hub is readable without that row.

**People are matched on email address**, lower-cased. Someone invited as
`info@theircompany.se` cannot sign in with a different address — correctly,
but confusingly. Add the address they actually use.

### Getting back in if the admins are gone

The worry this answers: someone leaves, someone is off sick, and nobody can
sign in to run the programme.

**The hub is not the way back in.** Whoever has access to the Supabase
project can make anyone an admin, with no hub login involved at all. In the
SQL Editor:

```sql
update participants
   set role = 'admin'
 where email = 'theirname@ecommercepark.se';
```

If they have no row yet, create one first with their name and email, then
invite them from the Participants page — or have an existing admin do it.

So the thing to protect is **access to the Supabase project**, not a login to
the hub. Keep at least two people on the Supabase organisation, and keep the
Vercel team and GitHub organisation owned by `info@ecommercepark.se` rather
than by an individual.

**On the shared `info@ecommercepark.se` admin account.** It exists as a
safety net and has never been signed in. Two things worth knowing about it:
anyone who can read that mailbox can sign themselves in as an admin, because
sign-in is a link to the mailbox; and the audit log will record whatever they
do as "E-commerce Park (shared admin)", so there is no way to tell afterwards
which person it was. Named admins do not have either problem.

There are currently three named admins who have all signed in, which already
covers illness and holidays. The shared account is insurance against everyone
leaving at once — a situation the SQL above also covers, without the mailbox.

---

### Email sending — already configured

**This is done.** Custom SMTP has been live since 15 September 2026:

| | |
|---|---|
| Host | `smtp.gmail.com` |
| Username | `info@ecommercepark.se` |
| Authentication | a Google Workspace app password named *Supabase FRI Hub* |

Under **Authentication → Emails → SMTP Settings** in the Supabase dashboard,
not under Project Settings, where this file used to send people.

Why it matters: Supabase's own email service is rate-limited to a handful of
messages an hour and meant for testing. A cohort's worth of invites would hit
that on the first run, and the failure is silent — people simply never receive
a link, and nothing in the hub says so.

**Do not delete the app password** at
`myaccount.google.com/apppasswords`. It looks like leftover clutter and it is
the thing sending every sign-in email. Removing it stops logins with no error
anywhere in the hub; it would look like links had simply stopped arriving.

Limits on this route: 2,000 messages a day, 100 recipients per message. The
programme sends roughly one message per person per sign-in.

If it ever has to be replaced, Resend's free tier covers 3,000 a month. Its
SPF record must be **merged** into the existing one, never replace it —
`ecommercepark.se` publishes `v=spf1 include:_spf.google.com ~all` and runs on
Google Workspace, so overwriting that line would break all company email, not
just the hub's.

---

## 5. Run it locally

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. You will land on `/login`. Enter the admin email from
the seed, then click the link in the email.

---

## 6. Deploy — and the domain, as it actually stands

Push to `main`; Vercel builds and deploys automatically.

### The live address

**`https://hub.ecommercepark.eu`** — live since 21 December 2026, served by
Vercel from Frankfurt.

`fri-hub.vercel.app` still works and is harmless to leave in place.

### The DNS record, for whoever has to find it again

The domain is at **Loopia**, under the account for `ecommercepark.se`
(customer number on the invoice). DNS records are edited at
**customerzone.loopia.se → Domännamn → ecommercepark.eu → DNS-editor**, the
pink button near the bottom of the panel.

| Name | Type | Data |
|---|---|---|
| `hub` | CNAME | `dc9435f7fc09e930.vercel-dns-017.com` |

Two things about that zone are worth knowing before touching it:

- There is a **wildcard `*` record** pointing at Loopia. It makes any
  subdomain appear to resolve, so `hub.` looked alive long before it worked.
  A missing CNAME therefore does not look like a missing CNAME — it looks
  like a certificate error. Do not delete the wildcard; the specific record
  wins over it automatically.
- The same panel has a **Konfigurering** radio list with an option called
  **DNS**. It is not the DNS records screen. It repoints the whole domain,
  and saving it would take the ecommercepark.eu website offline. It must stay
  on *Hemsida hos Loopia*.

Step-by-step instructions, written to be handed to someone without context,
are in [`docs/loopia-dns-instructions.md`](docs/loopia-dns-instructions.md).

### After the domain changes, two settings must follow

Sign-in breaks quietly if either is missed — the email still arrives, the
link just goes somewhere wrong.

1. **Vercel → Settings → Environment Variables**: set
   `NEXT_PUBLIC_SITE_URL` to `https://hub.ecommercepark.eu` for Production,
   then redeploy. Without it the app falls back to whichever domain Vercel
   considers primary, which is right by accident rather than by intent.
2. **Supabase → Authentication → URL Configuration**: set the Site URL and
   add `https://hub.ecommercepark.eu/**` to the Redirect URLs. Supabase
   refuses to redirect anywhere not on that list, so a sign-in link that is
   otherwise perfect will silently land on the wrong page.

Then request a sign-in link on the new domain and check the link inside the
email points at it. That is the only test that covers both settings.

---

## 7. Day-to-day: how the pieces work

**Inviting someone.** `/admin/participants` → add them (name, email, cohort) →
expand their row → **Send invite email**. Creating the row is what makes their
address eligible to log in; there is no public sign-up. Once they click the link,
the database attaches their login to the row automatically.

**Making someone an alumni.** Expand their row, set Status to Alumni. They keep
permanent read access to their own cohort's schedule, directory and knowledge hub;
they simply have nothing left to check into.

**Adding slides.** In Google Slides: **File → Share → Publish to web → Embed**.
Copy the URL out of the `src="..."` attribute and paste it into the session's
Slides URL field. It then renders inside the session page. Only `docs.google.com`
URLs are embedded — anything else is shown as a plain link, on purpose.

**A session both cohorts attend.** Tick both cohorts on the session. That is the
whole mechanism: each cohort sees the day on their own schedule, and neither can
see the other's directory.

**Knowledge Hub items.** Leave "Visible to" on *All cohorts* unless it is genuinely
cohort-specific. Title convention: `DDMMMYYYY - Topic`, e.g. `22SEP2026 - Fotbutiken visit notes`.

---

## 8. What this costs

Nothing, at this scale:

- **Vercel Hobby** — free. (Note: Vercel's Hobby plan is for non-commercial use.
  A team account for a funded programme may need the Pro plan at $20/user/month;
  worth checking with Vercel if that matters to you.)
- **Supabase Free** — 500 MB database, 50,000 monthly active users. Two cohorts of
  40 is nowhere near it. Free projects pause after a week with no activity and
  resume on the next request.
- **Resend Free** — 3,000 emails/month, if you use it for SMTP.

Nothing in the app requires a paid tier.

---

## 9. Still to confirm

- **Spring 2026 start date** and **Autumn 2026 end date** — assumed in the seed.
- **UI language** — English only, as scoped. Swedish would mean translating roughly
  60 strings across the pages; no framework for it is in place yet.
- **One cohort per participant** — assumed throughout, including in the security
  rules. If someone can ever belong to two cohorts at once, that is a schema change,
  not a settings change.
