"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type NavItem = { href: string; label: string };

function isActive(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * One header for every width. Ten-odd destinations are too many for a single row,
 * so above 1024px the account links fold into a menu behind the person's name,
 * and below it everything collapses behind one button — rather than wrapping
 * into four rows, which ate a third of a phone screen before any content.
 */
export function SiteHeader({
  name,
  cohortName,
  isAdmin,
  items,
  eyebrow,
}: {
  name: string;
  cohortName: string | null;
  isAdmin: boolean;
  items: NavItem[];
  eyebrow?: string;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  // Closing happens on the click that navigates (see closeAll below) rather
  // than by watching the path, which would set state during a render pass.
  const closeAll = () => {
    setMenuOpen(false);
    setAccountOpen(false);
  };

  // A click outside the account menu, or Escape, closes it.
  useEffect(() => {
    if (!accountOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAccountOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  const accountItems: NavItem[] = [
    { href: "/profile", label: "My profile" },
    ...(isAdmin ? [{ href: "/admin/participants", label: "Admin" }] : []),
  ];

  return (
    <header className="border-line bg-surface sticky top-0 z-40 border-b">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" onClick={closeAll} className="flex shrink-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size brand mark */}
          <img
            src="/brand/logo-color.png"
            alt="E-commerce Park of Scandinavia"
            width={140}
            height={35}
            className="h-7 w-auto sm:h-8"
          />
          <span className="border-line hidden border-l pl-2.5 text-base font-extrabold sm:inline">
            Future Retail Incubator
          </span>
          {eyebrow ? (
            <span className="bg-accent-soft text-accent px-1.5 py-0.5 text-[10px] font-bold tracking-widest uppercase">
              {eyebrow}
            </span>
          ) : null}
        </Link>

        {/* Desktop: the destinations themselves. The admin side has eleven,
            which does not fit one row until about 1470px, so the row wraps
            rather than pushing the page sideways. */}
        <nav className="ml-auto hidden min-w-0 flex-wrap items-center justify-end lg:flex">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeAll}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={`border-b-2 px-2.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                isActive(pathname, item.href)
                  ? "border-accent text-accent"
                  : "hover:text-ink border-transparent text-muted hover:border-line"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop: who you are, and everything about your account. */}
        <div ref={accountRef} className="relative ml-3 hidden lg:block">
          <button
            type="button"
            onClick={() => setAccountOpen((v) => !v)}
            aria-expanded={accountOpen}
            aria-haspopup="menu"
            className="hover:bg-paper flex items-center gap-2 px-2 py-1.5 text-left"
          >
            <span className="leading-tight">
              <span className="block text-sm font-semibold whitespace-nowrap">{name}</span>
              <span className="text-muted block text-xs whitespace-nowrap">
                {cohortName ?? "No cohort"}
              </span>
            </span>
            <span className="text-muted text-xs" aria-hidden>
              ▾
            </span>
          </button>

          {accountOpen ? (
            <div
              role="menu"
              className="border-line bg-surface absolute right-0 z-50 mt-1 w-52 border shadow-lg"
            >
              {accountItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeAll}
                  role="menuitem"
                  className="hover:bg-paper block px-4 py-3 text-sm font-semibold"
                >
                  {item.label}
                </Link>
              ))}
              <form action="/auth/signout" method="post" className="border-line border-t">
                <button
                  type="submit"
                  role="menuitem"
                  className="hover:bg-paper block w-full px-4 py-3 text-left text-sm font-semibold"
                >
                  Sign out
                </button>
              </form>
            </div>
          ) : null}
        </div>

        {/* Phone and tablet: one button for the lot. */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="main-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="border-line hover:bg-paper ml-auto flex h-11 w-11 shrink-0 items-center justify-center border lg:hidden"
        >
          <span className="relative block h-4 w-5" aria-hidden>
            <span
              className={`bg-ink absolute left-0 block h-0.5 w-5 transition-transform ${menuOpen ? "top-2 rotate-45" : "top-0"}`}
            />
            <span
              className={`bg-ink absolute top-2 left-0 block h-0.5 w-5 transition-opacity ${menuOpen ? "opacity-0" : "opacity-100"}`}
            />
            <span
              className={`bg-ink absolute left-0 block h-0.5 w-5 transition-transform ${menuOpen ? "top-2 -rotate-45" : "top-4"}`}
            />
          </span>
        </button>
      </div>

      {menuOpen ? (
        <nav id="main-menu" className="border-line border-t lg:hidden">
          <div className="border-line bg-paper border-b px-4 py-3 sm:px-6">
            <p className="text-sm font-bold">{name}</p>
            <p className="text-muted text-xs">{cohortName ?? "No cohort"}</p>
          </div>

          {[...items, ...accountItems].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={closeAll}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={`border-line flex min-h-12 items-center border-b border-l-4 px-4 py-3 text-base font-semibold sm:px-6 ${
                isActive(pathname, item.href)
                  ? "border-l-accent text-accent bg-accent-soft"
                  : "text-ink border-l-transparent"
              }`}
            >
              {item.label}
            </Link>
          ))}

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="text-muted flex min-h-12 w-full items-center px-4 py-3 text-left text-base font-semibold sm:px-6"
            >
              Sign out
            </button>
          </form>
        </nav>
      ) : null}
    </header>
  );
}
