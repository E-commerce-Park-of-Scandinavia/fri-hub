import type { Metadata } from "next";
import Link from "next/link";
import { H2, LegalPage, Ul } from "../legal-layout";
import { RETENTION_YEARS } from "@/lib/retention";

export const metadata: Metadata = {
  title: "Terms of use — Future Retail Incubator Hub",
  description:
    "The terms for using the Future Retail Incubator Hub, the private participant portal run by E-commerce Park of Scandinavia.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="21 December 2026">
      <H2>What this is</H2>
      <p>
        The Future Retail Incubator Hub is a private portal for participants in
        the Future Retail Incubator programme, run by E-commerce Park of
        Scandinavia. It shows what is coming up, who else is in your group, and
        where programme material lives.
      </p>
      <p>It is provided as part of the programme, at no separate cost.</p>

      <H2>Who may use it</H2>
      <p>
        Only people invited by E-commerce Park as part of the programme. There
        is no public sign-up. Your access is personal to you — please do not
        share your sign-in link or let anyone else use your account.
      </p>
      <p>
        Access ends{" "}
        {RETENTION_YEARS === 1 ? "one year" : `${RETENTION_YEARS} years`} after
        your programme finishes, which is also when what the hub holds about you
        is removed — see the{" "}
        <Link href="/privacy" className="text-accent underline">
          privacy policy
        </Link>
        . You can ask us to close your account sooner at any time.
      </p>

      <H2>What we ask of you</H2>
      <p>
        The hub works because people are open with each other about their
        businesses. That depends on some basic good faith:
      </p>
      <Ul>
        <li>
          <strong>Keep what you read here to yourself.</strong> Other
          participants&rsquo; figures, challenges and Focus Circle reflections
          are shared in confidence within the programme. Please do not repeat
          them outside it.
        </li>
        <li>
          <strong>Do not copy the directory.</strong> It is there so you can
          find and help each other, not as a list to export, sell or market to.
        </li>
        <li>
          <strong>Write things that are true.</strong> Other people make
          decisions based on what you share, and so does the programme.
        </li>
        <li>
          <strong>Be decent to each other.</strong> Anything abusive, harassing
          or discriminatory will end your access.
        </li>
      </Ul>

      <H2>What you write stays yours</H2>
      <p>
        Everything you put into the hub — your profile, your check-ins, your
        figures — remains yours. By putting it in, you let E-commerce Park show
        it to the people described in the{" "}
        <Link href="/privacy" className="text-accent underline">
          privacy policy
        </Link>{" "}
        and use it to run and evaluate the programme. We do not claim ownership
        of it, and we do not sell it.
      </p>
      <p>
        Programme material in the hub, in Google Drive and in sessions belongs
        to E-commerce Park or to the speakers who made it. It is for your own
        use on the programme — please do not republish it.
      </p>

      <H2>What we can promise, and what we cannot</H2>
      <p>
        We will look after the hub and the information in it with care. But it
        is a small tool supporting a programme, not a bank:
      </p>
      <Ul>
        <li>We cannot promise it will always be available or free of faults.</li>
        <li>
          It is not a system of record for your business.{" "}
          <strong>Keep your own copies of anything that matters</strong> — your
          figures in particular.
        </li>
        <li>
          Guidance in the hub, from staff or from other participants, is exactly
          that. It is not professional, financial or legal advice, and acting on
          it is your own decision.
        </li>
      </Ul>
      <p>
        To the extent the law allows, E-commerce Park is not liable for business
        losses arising from use of the hub. It costs nothing on its own, and
        nothing here changes whatever has been agreed in your programme
        contract, which takes precedence if the two ever conflict.
      </p>

      <H2>Ending access</H2>
      <p>
        You can ask us to close your account at any time:{" "}
        <a className="text-accent underline" href="mailto:info@ecommercepark.se">
          info@ecommercepark.se
        </a>
        . We can suspend or end access if these terms are broken, or when your
        time on the programme comes to an end.
      </p>
      <p>
        What happens to what you wrote is covered in the{" "}
        <Link href="/privacy" className="text-accent underline">
          privacy policy
        </Link>
        .
      </p>

      <H2>Changes</H2>
      <p>
        If these terms change in a way that affects you, we will tell
        participants by email rather than quietly updating this page.
      </p>

      <H2>Law</H2>
      <p>
        These terms are governed by Swedish law, and Swedish courts have
        jurisdiction.
      </p>
    </LegalPage>
  );
}
