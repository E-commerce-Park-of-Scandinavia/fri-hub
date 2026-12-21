import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The shell for the two public documents. Deliberately outside the (hub)
 * group: these have to be readable by someone who has not signed in and may
 * be deciding whether to.
 */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
      <Link href="/login" className="text-muted mb-8 inline-block text-sm underline">
        ← Back to sign in
      </Link>

      <h1 className="mb-2 text-3xl font-extrabold">{title}</h1>
      <p className="text-muted mb-10 text-sm">Last updated {updated}</p>

      <div className="legal space-y-5 text-[15px] leading-relaxed">{children}</div>

      <footer className="border-line text-muted mt-14 border-t pt-6 text-sm">
        <p>
          Future Retail Incubator · E-commerce Park of Scandinavia, Helsingborg
          ·{" "}
          <a className="text-accent underline" href="mailto:info@ecommercepark.se">
            info@ecommercepark.se
          </a>
        </p>
        <p className="mt-2">
          <Link href="/privacy" className="underline">
            Privacy policy
          </Link>{" "}
          ·{" "}
          <Link href="/terms" className="underline">
            Terms of use
          </Link>
        </p>
      </footer>
    </main>
  );
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="pt-6 text-xl font-extrabold">{children}</h2>;
}

export function H3({ children }: { children: ReactNode }) {
  return <h3 className="pt-4 text-base font-extrabold">{children}</h3>;
}

export function Ul({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5">{children}</ul>;
}
