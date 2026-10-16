"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import s from "./Field.module.css";

type Common = {
  label: string;
  /** Shown after the label, e.g. "optional". */
  tag?: string;
  hint?: ReactNode;
  /** Shows a live count against this limit. */
  max?: number;
};

function Frame({
  id,
  label,
  tag,
  hint,
  max,
  length,
  children,
}: Common & { id: string; length: number; children: ReactNode }) {
  return (
    <div className={s.field}>
      <div className={s.labelRow}>
        <label htmlFor={id} className={s.label}>
          {label}
          {tag && <span className={s.tag}>{tag}</span>}
        </label>
        {max !== undefined && (
          <span className={`${s.count} ${length > max ? s.countOver : ""}`}>
            {length}/{max}
          </span>
        )}
      </div>
      {children}
      {hint && <p className={s.hint}>{hint}</p>}
    </div>
  );
}

export function TextField({
  label,
  tag,
  hint,
  max,
  value,
  ...input
}: Common & Omit<InputHTMLAttributes<HTMLInputElement>, "value"> & { value: string }) {
  const id = useId();
  return (
    <Frame id={id} label={label} tag={tag} hint={hint} max={max} length={value.length}>
      <input id={id} className={s.input} value={value} {...input} />
    </Frame>
  );
}

export function TextArea({
  label,
  tag,
  hint,
  max,
  value,
  rows = 3,
  ...input
}: Common & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value"> & { value: string }) {
  const id = useId();
  return (
    <Frame id={id} label={label} tag={tag} hint={hint} max={max} length={value.length}>
      <textarea id={id} className={`${s.input} ${s.area}`} rows={rows} value={value} {...input} />
    </Frame>
  );
}
