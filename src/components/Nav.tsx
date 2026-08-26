"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import type { Content } from "@/lib/content/en";
import { localePath, type Locale } from "@/lib/locale";
import { LanguageMenu } from "./LanguageMenu";
import s from "./Nav.module.css";

/**
 * A Client Component, so it cannot read `next/root-params` — the locale and the
 * words it needs are handed down from the root layout instead.
 */
export function Nav({
  lang,
  nav,
  ui,
  ctaLabel,
}: {
  lang: Locale;
  nav: Content["nav"];
  ui: Content["ui"];
  ctaLabel: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the drawer whenever the route changes.
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className={s.nav}>
      <div className="wrap">
        <div className={s.inner}>
          <Logo size={20} withMark href={localePath(lang, "/")} label={ui.logoHome} />

          <nav className={s.links} aria-label={ui.navPrimary}>
            {nav.map((item) => {
              const href = localePath(lang, item.href);
              return (
                <Link
                  key={item.href}
                  href={href}
                  className={`${s.link} ${pathname === href ? s.linkActive : ""}`}
                >
                  {item.label}
                </Link>
              );
            })}
            <LanguageMenu lang={lang} label={ui.languageLabel} />
            <a href="#start" className="btn btn--primary">
              {ctaLabel}
            </a>
          </nav>

          <button
            type="button"
            className={s.toggle}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? ui.menuClose : ui.menuOpen}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-nav" className={s.drawer}>
          <div className="wrap">
            {/* First thing in the drawer. Someone who opened the menu because
                the site is in the wrong language should not have to read four
                links in that language to find the way out of it. */}
            <div className={s.drawerLanguages}>
              <LanguageMenu
                lang={lang}
                label={ui.languageLabel}
                align="start"
              />
            </div>

            {nav.map((item) => {
              const href = localePath(lang, item.href);
              return (
                <Link
                  key={item.href}
                  href={href}
                  className={`${s.drawerLink} ${
                    pathname === href ? s.drawerLinkActive : ""
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className={s.drawerCta}>
              {/* An in-page anchor does not change the route, so the effect
                  that closes on navigation never fires — close it by hand. */}
              <a
                href="#start"
                className="btn btn--primary"
                style={{ display: "block", width: "100%", textAlign: "center" }}
                onClick={() => setOpen(false)}
              >
                {ctaLabel}
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
