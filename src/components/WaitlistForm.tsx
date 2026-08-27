"use client";

import { useEffect, useRef, useState } from "react";
import { capture } from "@/lib/analytics";
import { joinWaitlist } from "@/lib/waitlist";
import type { Content } from "@/lib/content/en";
import type { Locale } from "@/lib/locale";
import s from "./WaitlistForm.module.css";

export function WaitlistForm({
  waitlist,
  ctaLabel,
  joinedLabel,
  lang,
  centered = false,
}: {
  waitlist: Content["waitlist"];
  ctaLabel: string;
  joinedLabel: string;
  /** Sent with the sign-up, so the confirmation email is written in it. */
  lang: Locale;
  centered?: boolean;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [joined, setJoined] = useState(false);
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  const placement = centered ? "cta_band" : "inline";

  return (
    <>
      <form
        className={`${s.form} ${centered ? s.formCentered : ""}`}
        onSubmit={async (event) => {
          event.preventDefault();
          // A second submit while the first is in flight is how one person
          // ends up on the list twice.
          if (sending) return;

          setFailed(false);
          setSending(true);

          const result = await joinWaitlist({
            firstName,
            lastName,
            email,
            locale: lang,
          });

          setSending(false);

          if (!result.ok) {
            setFailed(true);
            capture("waitlist_form_failed", { placement, reason: result.reason });
            return;
          }

          setJoined(true);
          /* Emptied on success. The button now reads "you are on the list",
             and a form still holding the details of the person who just used
             it invites them to press it again — which is how one person ends
             up on the list twice. */
          setFirstName("");
          setLastName("");
          setEmail("");
          capture("waitlist_form_submitted", { placement });
          dialog.current?.showModal();
        }}
      >
        <div className={s.names}>
          <label className="visually-hidden" htmlFor="waitlist-first-name">
            {waitlist.firstNameLabel}
          </label>
          <input
            id="waitlist-first-name"
            className={s.input}
            type="text"
            name="firstName"
            autoComplete="given-name"
            required
            disabled={sending}
            placeholder={waitlist.firstNamePlaceholder}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />

          <label className="visually-hidden" htmlFor="waitlist-last-name">
            {waitlist.lastNameLabel}
          </label>
          <input
            id="waitlist-last-name"
            className={s.input}
            type="text"
            name="lastName"
            autoComplete="family-name"
            required
            disabled={sending}
            placeholder={waitlist.lastNamePlaceholder}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>

        <div className={s.line}>
          <label className="visually-hidden" htmlFor="waitlist-email">
            {waitlist.emailLabel}
          </label>
          <input
            id="waitlist-email"
            className={s.input}
            type="email"
            name="email"
            autoComplete="email"
            required
            disabled={sending}
            placeholder={waitlist.placeholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className="btn btn--invert" disabled={sending}>
            {joined ? joinedLabel : ctaLabel}
          </button>
        </div>

        {failed && (
          <p className={s.error} role="alert">
            {waitlist.error}
          </p>
        )}
      </form>

      <p
        style={{
          fontSize: 13,
          lineHeight: "26px",
          margin: "var(--s4) 0 0",
          color: "rgba(243,242,242,0.7)",
          maxWidth: "52ch",
          textAlign: centered ? "center" : "left",
          marginInline: centered ? "auto" : undefined,
        }}
      >
        {joined ? waitlist.noteJoined : waitlist.note}
      </p>

      <ThanksDialog ref={dialog} thanks={waitlist.thanks} />
    </>
  );
}

/**
 * The receipt.
 *
 * A native <dialog> opened with `showModal`, so focus moves into it, the page
 * behind is inert, Escape closes it and focus returns to the button that was
 * pressed — none of which is worth reimplementing. The one thing the element
 * does not give us is a click on the backdrop, because that click lands on the
 * dialog itself; the handler below is that, and nothing else.
 */
function ThanksDialog({
  ref,
  thanks,
}: {
  ref: React.RefObject<HTMLDialogElement | null>;
  thanks: Content["waitlist"]["thanks"];
}) {
  // The page must not scroll behind the dialog on a phone, where the address
  // bar makes the backdrop shorter than the document.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const lock = () => {
      document.body.style.overflow = "hidden";
    };
    const unlock = () => {
      document.body.style.overflow = "";
    };

    el.addEventListener("close", unlock);
    // `showModal` fires no event of its own, so the lock is applied by the
    // same observer that would notice it being opened from anywhere.
    const observer = new MutationObserver(() => {
      if (el.open) lock();
    });
    observer.observe(el, { attributes: true, attributeFilter: ["open"] });

    return () => {
      el.removeEventListener("close", unlock);
      observer.disconnect();
      unlock();
    };
  }, [ref]);

  return (
    <dialog
      ref={ref}
      className={s.dialog}
      aria-labelledby="waitlist-thanks-title"
      onClick={(event) => {
        // Only a click on the dialog's own box — i.e. the backdrop — closes it.
        if (event.target === event.currentTarget) ref.current?.close();
      }}
    >
      <div className={s.dialogInner}>
        <span className={s.dialogEyebrow}>Vidya</span>
        <h2 className={s.dialogTitle} id="waitlist-thanks-title">
          {thanks.title}
        </h2>
        <p className={s.dialogBody}>{thanks.body}</p>
        <button
          type="button"
          className={`btn btn--primary ${s.dialogClose}`}
          onClick={() => ref.current?.close()}
        >
          {thanks.close}
        </button>
      </div>
    </dialog>
  );
}
