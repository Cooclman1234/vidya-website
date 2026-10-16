"use client";

import { useId } from "react";
import s from "./ChoiceCards.module.css";

export interface Choice {
  id: string;
  label: string;
  summary: string;
}

/** A radio group drawn as side-by-side cells of the hairline grid. */
export function ChoiceCards({
  legend,
  choices,
  value,
  onChange,
}: {
  legend: string;
  choices: readonly Choice[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const name = useId();
  return (
    <fieldset className={s.set}>
      <legend className={s.legend}>{legend}</legend>
      <div className={s.grid} style={{ gridTemplateColumns: `repeat(${choices.length}, minmax(0, 1fr))` }}>
        {choices.map((choice, i) => (
          <label key={choice.id} className={`${s.card} ${value === choice.id ? s.cardOn : ""}`}>
            <input
              type="radio"
              name={name}
              value={choice.id}
              checked={value === choice.id}
              onChange={() => onChange(choice.id)}
              className="visually-hidden"
            />
            <span className={s.head}>
              <span className={s.n}>{String(i + 1).padStart(2, "0")}</span>
              <span className={s.dot} aria-hidden="true" />
            </span>
            <span className={s.label}>{choice.label}</span>
            <span className={s.summary}>{choice.summary}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
