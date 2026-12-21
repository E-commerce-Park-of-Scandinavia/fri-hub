import Link from "next/link";
import LoginForm from "./login-form";
import { Notice } from "@/components/ui";

const ERRORS: Record<string, string> = {
  "no-participant":
    "That address is not on the participant list. Check you used the address you were invited with, or contact info@ecommercepark.se.",
  "link-expired":
    "That sign-in link has expired or was already used. Request a new one below.",
  "session-expired":
    "You have been signed out because it had been a while. Sign in again to carry on.",
  "admin-reauth":
    "Admin pages need a recent sign-in, because they show everyone’s details. Sign in again to continue.",

};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/";
  const errorKey = typeof params.error === "string" ? params.error : null;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <div className="mb-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size brand mark */}
        <img
          src="/brand/logo-color.png"
          alt="E-commerce Park of Scandinavia"
          width={240}
          height={60}
          className="mb-6 h-12 w-auto"
        />
        <h1 className="text-3xl sm:text-4xl">Future Retail Incubator Hub</h1>
        <p className="text-muted mt-2 text-base">
          What&apos;s next, who&apos;s in your group, and where the material lives.
        </p>
      </div>

      {errorKey && ERRORS[errorKey] ? (
        <div className="mb-4">
          <Notice tone="error">{ERRORS[errorKey]}</Notice>
        </div>
      ) : null}

      <LoginForm next={next} />

      <p className="text-muted mt-8 text-xs">
        The hub is invite-only — there is no sign-up. If your address is not
        recognised, contact{" "}
        <a className="text-accent underline" href="mailto:info@ecommercepark.se">
          info@ecommercepark.se
        </a>
        .
      </p>

      <p className="text-muted mt-4 text-xs">
        <Link href="/privacy" className="underline">
          Privacy policy
        </Link>{" "}
        ·{" "}
        <Link href="/terms" className="underline">
          Terms of use
        </Link>
      </p>
    </main>
  );
}
