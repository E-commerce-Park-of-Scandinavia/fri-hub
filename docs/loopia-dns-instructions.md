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

## Step 1 — Open the DNS editor

1. Sign in at **customerzone.loopia.se**
2. Under **Domännamn**, click **ecommercepark.eu**
3. A panel opens titled *Vad vill du göra?*
4. Scroll down to the pink buttons under *Fler inställningar för
   ecommercepark.eu* and click **DNS-editor**

You will see a warning in red saying that changing the zone can break the
domain configuration. That is expected. We are adding one new name and
touching nothing else.

### ⚠️ Do not use the "DNS" option higher up the same panel

Near the top, under **Konfigurering**, there is a list of radio buttons:
*Hemsida hos Loopia*, *Loopia Sitebuilder*, *Vidarebefordra*, **DNS**, *Inga
inställningar*.

**Leave that alone.** It must stay on **Hemsida hos Loopia**. It controls
where the whole domain points, and switching it to DNS and saving would take
the ecommercepark.eu website offline. It is not the setting we want, despite
being called DNS.

---

## Step 2 — Look at what is already there

The editor lists the existing records, grouped by name. You should see
roughly:

| Name | Records |
|---|---|
| `@` | the website, the Loopia nameservers, a Google verification record |
| `www` | the www version of the website |
| `*` | a wildcard |

**Do not change or delete any of them.** In particular leave the `*`
wildcard alone — it is why `hub.ecommercepark.eu` already seems to resolve
today. The record we are adding is more specific, so it wins automatically.

If you see a name called **hub** already, stop and tell Sylvia before
changing anything.

---

## Step 3 — Add the subdomain

1. Click **Lägg till subdomän**
2. Type `hub` — just that word, not `hub.ecommercepark.eu`
3. Confirm

A new `hub` section appears in the list with no records under it.

---

## Step 4 — Add the CNAME record

On the new `hub` row, click **Lägg till record** and fill in:

| Field | Value |
|---|---|
| **Typ** | `CNAME` |
| **TTL** | `3600` |
| **Data** | the address Sylvia sent you, pasted exactly |

Save.

### Three things that catch people out

- **No `https://` and no trailing dot** — just the plain address.
- **CNAME, not A.** If the editor will not offer CNAME and gives only A or
  AAAA, stop and tell Sylvia. An A record needs a different value and that
  has to come from Vercel.
- **Nothing else gets edited.** If you find yourself changing an existing
  row, something has gone wrong — close without saving and ask.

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
