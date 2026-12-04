"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { Container } from "@/components/ui/Container";
import { LocaleSwitcher } from "./LocaleSwitcher";

const links = [
  { href: "/", key: "home" },
  { href: "/properties", key: "properties" },
  { href: "/about", key: "about" },
] as const;

export function Header() {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Escape closes the mobile menu and returns focus to its button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const navLinks = (
    <ul className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
      {links.map(({ href, key }) => (
        <li key={key}>
          <Link
            href={href}
            onClick={() => setOpen(false)}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-control px-3 text-sm font-semibold transition-colors duration-200",
              isActive(href) ? "text-forest underline decoration-2 underline-offset-8" : "text-charcoal hover:bg-sand/40",
            )}
          >
            {t(key)}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-heading font-bold tracking-tight text-forest">
          <span aria-hidden="true" className="h-6 w-1.5 shrink-0 rounded-full bg-brand" />
          <span className="text-base leading-tight sm:text-xl">{tc("siteName")}</span>
        </Link>

        <nav aria-label={t("label")} className="hidden md:block">
          {navLinks}
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t("closeMenu") : t("openMenu")}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-control border border-line md:hidden"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </Container>

      {open ? (
        <nav id="mobile-nav" aria-label={t("label")} className="border-t border-line bg-ivory md:hidden">
          <Container className="py-3">{navLinks}</Container>
        </nav>
      ) : null}
    </header>
  );
}
