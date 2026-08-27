"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  localeNames,
  locales,
  switchLocalePath,
  type Locale,
} from "@/lib/locale";
import { capture } from "@/lib/analytics";
import s from "./LanguageMenu.module.css";

/**
 * The language picker: a pill that opens a list of the three languages.
 *
 * Built as a disclosure — a button with `aria-expanded` controlling a plain
 * list of links — rather than as a `role="menu"` widget. A real menu owes the
 * reader arrow-key roving focus, type-ahead and a focus trap; a disclosure owes
 * them Escape and nothing else, and Tab already walks the links. The simpler
 * contract is the one that stays correct.
 *
 * The options are ordinary anchors, so a language is still something you can
 * open in a new tab or copy. Search engines do not need them: the `hreflang`
 * alternates in the document head already declare all three, which is why it is
 * safe to leave the list unrendered while closed.
 */
export function LanguageMenu({
  lang,
  label,
  align = "end",
}: {
  lang: Locale;
  label: string;
  /** "start" in the mobile drawer, where the pill sits at the left edge. */
  align?: "start" | "end";
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();

  // A completed navigation is the end of the interaction.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      // Escape must put focus back where it came from, or a keyboard user is
      // dropped at the top of the document.
      button.current?.focus();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Open onto the language you are already reading, so the list starts where
  // you are rather than at the top of it.
  useEffect(() => {
    if (!open) return;
    list.current
      ?.querySelector<HTMLAnchorElement>('a[aria-current="true"]')
      ?.focus();
  }, [open]);

  return (
    <div className={s.root} ref={root}>
      <button
        ref={button}
        type="button"
        className={s.button}
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${label}: ${localeNames[lang]}`}
        onClick={() => setOpen((v) => !v)}
      >
        <GlobeIcon />
        <span className={s.current}>{lang.toUpperCase()}</span>
        <ChevronIcon />
      </button>

      {open && (
        <ul
          id={id}
          ref={list}
          className={`${s.menu} ${align === "start" ? s.menuStart : ""}`}
        >
          {locales.map((locale) => {
            const isCurrent = locale === lang;
            return (
              <li key={locale}>
                <Link
                  href={switchLocalePath(pathname, locale)}
                  className={`${s.item} ${isCurrent ? s.itemActive : ""}`}
                  hrefLang={locale}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => {
                    // Remember it, so the next visit to the bare domain lands
                    // here instead of back on the browser's own guess.
                    document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=${LOCALE_COOKIE_MAX_AGE};SameSite=Lax`;
                    if (!isCurrent) {
                      capture("language_changed", {
                        from_locale: lang,
                        to_locale: locale,
                      });
                    }
                    setOpen(false);
                  }}
                >
                  <span>{localeNames[locale]}</span>
                  {isCurrent && <CheckIcon />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* The three marks below are drawn rather than set as characters: an emoji
   globe renders as a different picture on every platform, and a "▾" inherits
   whatever the body font decides it is. */

function GlobeIcon() {
  return (
    <svg
      className={s.globe}
      width="13"
      height="13"
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden="true"
    >
      <circle cx="7" cy="7" r="5.6" />
      <ellipse cx="7" cy="7" rx="2.4" ry="5.6" />
      <path d="M1.6 5.2h10.8M1.6 8.8h10.8" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      className={s.chevron}
      width="9"
      height="9"
      viewBox="0 0 10 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 3.8 5 6.8l3-3" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className={s.check}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.2 6.4 4.6 8.8 9.8 3.4" />
    </svg>
  );
}
