import type { Metadata } from "next";
import { H2, H3, LegalPage, Ul } from "../legal-layout";
import { RETENTION_YEARS } from "@/lib/retention";

export const metadata: Metadata = {
  title: "Privacy policy — Future Retail Incubator Hub",
  description:
    "What the Future Retail Incubator Hub holds about participants, who can see it, where it is kept and how long for.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="21 December 2026">
      <H2>Who is responsible</H2>
      <p>
        E-commerce Park of Scandinavia is the data controller for the Future
        Retail Incubator Hub (&ldquo;the hub&rdquo;), the participant portal
        for the Future Retail Incubator programme.
      </p>
      <p>
        Questions, or any request described under <em>Your rights</em> below:{" "}
        <a className="text-accent underline" href="mailto:info@ecommercepark.se">
          info@ecommercepark.se
        </a>
        .
      </p>

      <H2>Who this covers</H2>
      <p>
        People taking part in the Future Retail Incubator programme, and the
        staff who run it. The hub is invite-only — there is no public sign-up,
        and nobody outside the programme has an account.
      </p>

      <H2>What the hub holds</H2>

      <H3>Your account and profile</H3>
      <p>
        Your name, email address, phone number, company name and website, links
        to your company&rsquo;s Instagram, TikTok and Facebook pages, a profile
        photo if you upload one, and which intake group you belong to.
      </p>

      <H3>What you write about your business</H3>
      <p>
        The profile questions: what your company does, why you started it, what
        you are proud of, your biggest challenge, what you are good at, and what
        you hope to get from the group.
      </p>

      <H3>Focus Circle check-ins</H3>
      <p>
        Your reflections on the past fortnight, what you are focusing on next,
        and the goal you commit to. These are visible to the others in your
        Focus Circle group — that is the point of the exercise — and to
        programme staff.
      </p>

      <H3>Business performance figures</H3>
      <p>
        Monthly sales totals, order counts, website sessions and any notes you
        add. This is commercially sensitive and is visible only to you and to
        programme staff. It is never shown to other participants.
      </p>

      <H3>Attendance</H3>
      <p>
        Whether you attended each session, and where an absence was recorded as
        excused, the reason noted by staff. Attendance is visible only to you
        and to programme staff — never to other participants.
      </p>

      <H3>Questionnaire answers</H3>
      <p>Your responses to any questionnaires the programme runs.</p>

      <H3>A record of who looked at what</H3>
      <p>
        When a member of staff opens someone&rsquo;s profile, business figures,
        Focus Circle notes or attendance, the hub records who did it and when.
        This exists to protect participants: it means access to your information
        can be accounted for. The record cannot be edited or deleted by anyone,
        including staff.
      </p>

      <H2>What the hub deliberately does not do</H2>
      <Ul>
        <li>
          <strong>No tracking.</strong> There is no Google Analytics, no
          advertising pixels and no third-party trackers of any kind. Nothing
          about your behaviour is sold, shared or profiled.
        </li>
        <li>
          <strong>No cookie banner, because there is nothing to consent to.</strong>{" "}
          The hub sets one cookie, which keeps you signed in. It is strictly
          necessary and is removed when you sign out.
        </li>
        <li>
          <strong>No documents.</strong> Programme material lives in Google
          Drive and conversation in Slack. The hub links out to both and stores
          nothing from either.
        </li>
      </Ul>

      <H2>Who can see what</H2>
      <Ul>
        <li>
          <strong>Other participants in your own intake group</strong> see your
          directory entry: your name, company, photo, links, and what you wrote
          about your business. They do <strong>not</strong> see your phone
          number, your business figures, or your attendance.
        </li>
        <li>
          <strong>Your Focus Circle group</strong> additionally sees your
          check-ins.
        </li>
        <li>
          <strong>Programme staff</strong> see everything, and every time they
          open your details it is recorded.
        </li>
        <li>
          <strong>Nobody else.</strong> The hub is not public and is not indexed
          by search engines.
        </li>
      </Ul>
      <p>
        Profile photos follow the same rule as the rest of your profile: they
        are stored privately and shown only to people who are allowed to see
        your entry. A photo cannot be opened by anyone who is not signed in.
      </p>

      <H2>Where your information is kept</H2>
      <p>Everything is stored and processed inside the European Union.</p>
      <Ul>
        <li>
          <strong>Supabase</strong> — the database, profile photos and sign-in.
          Frankfurt, Germany.
        </li>
        <li>
          <strong>Vercel</strong> — runs the hub. Frankfurt, Germany.
        </li>
        <li>
          <strong>Google Workspace</strong> — sends the sign-in emails.
        </li>
      </Ul>
      <p>
        Supabase and Vercel are United States companies hosting within the EU
        under standard data processing agreements.
      </p>
      <p>
        Signing in is by a one-time link sent to your email address. There is no
        password, and no sign-in through Google, Facebook or any other account.
      </p>

      <H2>How long it is kept</H2>
      <p>
        We keep what is in the hub while you are on the programme, and for{" "}
        <strong>
          {RETENTION_YEARS === 1 ? "one year" : `${RETENTION_YEARS} years`}
        </strong>{" "}
        after your programme ends. After that your details are removed.
      </p>
      <p>
        The one thing that outlives it is <strong>programme statistics with
        the names taken off</strong> — how many businesses took part, how they
        grew in total, how many are still trading. These are no longer about an
        identifiable person, so they are not personal data, and they are kept
        for reporting on the programme.
      </p>
      <p>
        If you ask us to remove your information sooner, we will do it within{" "}
        <strong>30 days</strong>, unless the law requires us to keep a specific
        record — an invoice, for example, which Swedish bookkeeping rules make
        us keep for seven years. That is an accounting record held elsewhere,
        not your profile in the hub.
      </p>

      <H2>Your rights</H2>
      <p>
        You can ask us to show you everything the hub holds about you, correct
        anything wrong, remove your information, give you a copy in a portable
        format, or stop a particular use of it. You can withdraw consent for
        anything given on that basis, such as your photo, at any time.
      </p>
      <p>
        Write to{" "}
        <a className="text-accent underline" href="mailto:info@ecommercepark.se">
          info@ecommercepark.se
        </a>
        . We will respond within one month.
      </p>
      <p>
        If you are unhappy with how we have handled it, you can complain to the
        Swedish Authority for Privacy Protection
        (Integritetsskyddsmyndigheten, IMY),{" "}
        <a
          className="text-accent underline"
          href="https://www.imy.se"
          target="_blank"
          rel="noreferrer noopener"
        >
          imy.se
        </a>
        .
      </p>

      <H2>Security</H2>
      <p>
        Access is by invitation only. Signing in is by a single-use link sent to
        your email address — there are no passwords to steal, reuse or leak.
        Sessions end automatically after thirty days, and staff must sign in
        again every day before reaching any page that shows other
        people&rsquo;s information. Who may see what is enforced in the database
        itself, not only in the pages you see. Access by staff to personal
        details is recorded in a log that cannot be altered.
      </p>

      <H2>Changes</H2>
      <p>
        If this policy changes in a way that affects you, we will tell
        participants by email rather than quietly updating this page.
      </p>
    </LegalPage>
  );
}
