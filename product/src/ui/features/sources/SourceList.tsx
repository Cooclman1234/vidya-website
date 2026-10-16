"use client";

import type { Source } from "@/core/source/Source";
import { Icon } from "../../primitives/Icon";
import { formatShortDate } from "../../format";
import { presenterFor } from "./presenters";
import s from "./SourceList.module.css";

/** The ruled list of sources used on the folder page. */
export function SourceList({
  sources,
  empty,
  onOpen,
  onRemove,
}: {
  sources: readonly Source[];
  empty: string;
  onOpen: (source: Source) => void;
  onRemove?: (source: Source) => void;
}) {
  if (sources.length === 0) return <p className={s.empty}>{empty}</p>;

  return (
    <ul className={s.list}>
      {sources.map((source) => {
        const p = presenterFor(source);
        return (
          <li key={source.id} className={s.row}>
            <button type="button" className={s.open} onClick={() => onOpen(source)}>
              <span className={s.icon} title={p.label}>
                <Icon name={p.icon} size={16} />
              </span>
              <span className={s.text}>
                <span className={s.title}>{source.title}</span>
                <span className={s.detail}>{source.detail}</span>
              </span>
              <span className={s.date}>{formatShortDate(source.addedAt)}</span>
            </button>
            {onRemove && (
              <button
                type="button"
                className={s.remove}
                onClick={() => onRemove(source)}
                aria-label={`Remove ${source.title}`}
                title="Remove"
              >
                <Icon name="trash" size={16} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
