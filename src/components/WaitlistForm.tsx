"use client";

import { useState } from "react";
import { capture } from "@/lib/analytics";
import type { Content } from "@/lib/content/en";
import s from "./UI.module.css";

export function WaitlistForm({
  waitlist,
  ctaLabel,
  joinedLabel,
  centered = false,
}: {
  waitlist: Content["waitlist"];
  ctaLabel: string;
  joinedLabel: string;
  centered?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);

  return (
    <>
      <form
        className={`${s.form} ${centered ? s.formCentered : ""}`}
        onSubmit={(e) => {
          e.preventDefault();
          // No backend yet — the waitlist endpoint gets wired in here.
          if (email.trim()) {
            capture("waitlist_form_submitted", {
              placement: centered ? "cta_band" : "inline",
            });
            setJoined(true);
          }
        }}
      >
        <label className="visually-hidden" htmlFor="waitlist-email">
          {waitlist.emailLabel}
        </label>
        <input
          id="waitlist-email"
          className={s.input}
          type="email"
          required
          placeholder={waitlist.placeholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="btn btn--invert">
          {joined ? joinedLabel : ctaLabel}
        </button>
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
    </>
  );
}
