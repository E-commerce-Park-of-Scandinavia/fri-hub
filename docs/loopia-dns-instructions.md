# Adding `hub.ecommercepark.eu` — instructions for Loopia

**What this is for:** the Future Retail Incubator Hub currently lives at a
temporary address (`fri-hub.vercel.app`). This points `hub.ecommercepark.eu` at
it instead, so participants get a link on our own domain.

**What it changes:** nothing about the website at `ecommercepark.eu`, and
nothing about email. Only the one subdomain `hub.`

**Who does what:** the DNS record below is the only part that needs Loopia
access. Sylvia does the rest.

**Roughly 10 minutes, plus waiting.**

---

## Before you start

You need the login for **Loopia Customer Zone** (`customerzone.loopia.se`) for
the domain `ecommercepark.eu`.

You also need one value from Sylvia, which Vercel gives her:

> **The CNAME target** — it looks like `cname.vercel-dns.com`

Ask her for it before you begin. If what she sends you looks different from
that, **use what she sends** — Vercel sometimes gives a slightly different
address, and it must be copied exactly.

---

## Step 1 — Open the DNS settings

1. Sign in at **customerzone.loopia.se**
2. Find **ecommercepark.eu** in the domain list and click it
3. Click **DNS-inställningar** (DNS settings)

You will see a list of existing records. **Do not change or delete any of
them.** We are only adding one.

---

## Step 2 — Check for an existing `hub` record

Look down the list for a subdomain called **hub**.

- **It is not there** → good, go to step 3.
- **It is there** → tell Sylvia before changing anything, and wait. Something
  else may be using it.

You may also see a record called **\*** (just an asterisk). That is a wildcard,
and it is why `hub.ecommercepark.eu` already appears to work today. **Leave it
alone.** The record we are adding is more specific, so it takes priority
automatically.

---

## Step 3 — Add the subdomain

1. Find the field for adding a new subdomain — **Lägg till subdomän**
2. Type: `hub`
3. Confirm

The subdomain `hub.ecommercepark.eu` now appears in the list with no records
under it.

---

## Step 4 — Add the CNAME record

Under the new `hub` subdomain:

1. Choose record type **CNAME**
2. In the value field, paste the address Sylvia gave you —
   `cname.vercel-dns.com` or whatever she sent, **exactly as written**
3. Leave TTL at whatever Loopia suggests (usually 3600)
4. Save

### Two things that catch people out

- **No trailing dot and no `https://`** — just the plain address.
- **CNAME only.** If Loopia will not let you add a CNAME here and offers only
  an A record, stop and tell Sylvia. An A record would need an IP address
  instead, and that is a different instruction.

---

## Step 5 — Tell Sylvia it is done

That is everything on the Loopia side. Send her a message saying the CNAME is
added and roughly what time.

It usually works within a few minutes, but DNS can take up to a few hours to
settle everywhere. Nothing is broken during that wait — the old address keeps
working the whole time.

---

## If something goes wrong

Nothing here can break the website or email: the only record touched is one
subdomain that is not currently used for anything.

If it needs undoing, delete the `hub` CNAME record and everything returns to
how it was.

Any question, send Sylvia a screenshot of the DNS settings page rather than
guessing — it is much easier to answer from the picture.
