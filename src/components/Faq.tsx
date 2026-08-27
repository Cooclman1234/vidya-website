"use client";

import { useState } from "react";
import { capture } from "@/lib/analytics";
import s from "./UI.module.css";

export function Faq({ items }: { items: readonly { q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);

  return (
    <div className={s.faq}>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className={s.faqItem}>
            <button
              type="button"
              className={s.faqButton}
              aria-expanded={isOpen}
              aria-controls={`faq-answer-${i}`}
              onClick={() => {
                const nextOpen = isOpen ? -1 : i;
                capture("faq_item_toggled", { is_open: nextOpen === i });
                setOpen(nextOpen);
              }}
            >
              <span style={{ flex: 1 }}>{item.q}</span>
              {/* Two bars. The upright one scales to nothing on open, so the
                  plus becomes a minus by moving rather than by being swapped
                  for a different character. */}
              <span
                className={s.faqSign}
                data-open={isOpen}
                aria-hidden="true"
              />
            </button>

            {/* Always mounted. The answer used to be conditionally rendered,
                which is why it appeared instantly and out of nowhere — there
                is no height to transition from when the element did not exist
                a frame ago. The 0fr/1fr grid row is the one way to animate to
                a height that is not known in advance. */}
            <div
              id={`faq-answer-${i}`}
              className={s.faqPanel}
              data-open={isOpen}
              aria-hidden={!isOpen}
            >
              <div className={s.faqPanelInner}>
                <p className={s.faqAnswer}>{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
