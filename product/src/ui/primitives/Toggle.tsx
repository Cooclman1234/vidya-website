"use client";

import { useId, type ReactNode } from "react";
import s from "./Toggle.module.css";

/** A labelled on/off switch. Square, like everything else. */
export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: ReactNode;
}) {
  const id = useId();
  return (
    <div className={`${s.row} ${checked ? s.rowOn : ""}`}>
      <div className={s.text}>
        <label htmlFor={id} className={s.label}>
          {label}
        </label>
        {description && <p className={s.description}>{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        className={s.switch}
        onClick={() => onChange(!checked)}
      >
        <span className={s.knob} />
        <span className="visually-hidden">{checked ? "On" : "Off"}</span>
      </button>
    </div>
  );
}
