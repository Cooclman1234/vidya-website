"use client";

import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Icon } from "./Icon";
import s from "./Dialog.module.css";

/**
 * The one pop-up in the system, built on the native <dialog> so focus
 * trapping, Escape and the backdrop come from the browser.
 *
 * When `onSubmit` is given the body is a form, so Enter submits and the
 * footer's primary button can be `type="submit"`.
 */
export function Dialog({
  open,
  onClose,
  eyebrow,
  title,
  children,
  footer,
  onSubmit,
  width = 560,
}: {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  onSubmit?: () => void;
  width?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit?.();
  };

  const Body = onSubmit ? "form" : "div";

  return (
    <dialog
      ref={ref}
      className={s.dialog}
      style={{ maxWidth: width }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the <dialog> itself.
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="dialog-title"
    >
      {open && (
        <Body className={s.body} onSubmit={onSubmit ? submit : undefined} noValidate>
          <header className={s.head}>
            <div>
              {eyebrow && <span className="eyebrow">{eyebrow}</span>}
              <h2 id="dialog-title" className={s.title}>
                {title}
              </h2>
            </div>
            <button type="button" className={s.close} onClick={onClose} aria-label="Close">
              <Icon name="close" size={18} />
            </button>
          </header>
          <div className={s.content}>{children}</div>
          {footer && <footer className={s.foot}>{footer}</footer>}
        </Body>
      )}
    </dialog>
  );
}
