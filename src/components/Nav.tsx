"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { LOG_IN_URL, SIGN_UP_URL, WAITLIST_OPEN } from "@/lib/app";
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
            {/* The product is a separate app on its own subdomain, so plain links. */}
            {LOG_IN_URL && (
              <a href={LOG_IN_URL} className={s.link}>
                {ui.logIn}
              </a>
            )}
            {WAITLIST_OPEN ? (
              <a href="#start" className="btn btn--primary">
                {ctaLabel}
              </a>
            ) : (
              SIGN_UP_URL && (
                <a href={SIGN_UP_URL} className="btn btn--primary">
                  {ui.signUp}
                </a>
              )
            )}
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

            {LOG_IN_URL && (
              <a href={LOG_IN_URL} className={s.drawerLink}>
                {ui.logIn}
              </a>
            )}

            <div className={s.drawerCta}>
              {WAITLIST_OPEN ? (
                /* An in-page anchor does not change the route, so the effect
                   that closes on navigation never fires — close it by hand. */
                <a
                  href="#start"
                  className="btn btn--primary"
                  style={{ display: "block", width: "100%", textAlign: "center" }}
                  onClick={() => setOpen(false)}
                >
                  {ctaLabel}
                </a>
              ) : (
                SIGN_UP_URL && (
                  <a
                    href={SIGN_UP_URL}
                    className="btn btn--primary"
                    style={{ display: "block", width: "100%", textAlign: "center" }}
                  >
                    {ui.signUp}
                  </a>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
