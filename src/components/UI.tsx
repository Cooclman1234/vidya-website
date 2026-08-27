import type { ReactNode } from "react";
import s from "./UI.module.css";

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="eyebrow">{children}</span>;
}

/** The standard opening of an inner page: eyebrow, display heading, lede. */
export function PageHeader({
  eyebrow,
  title,
  lede,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  lede?: string;
  aside?: ReactNode;
}) {
  return (
    <div className={s.pageHead}>
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="display h2" style={{ marginTop: "var(--s3)" }}>
          {title}
        </h1>
      </div>
      <div>
        {lede && (
          <p className="body body--muted" style={{ maxWidth: "48ch" }}>
            {lede}
          </p>
        )}
        {aside}
      </div>
    </div>
  );
}

/**
 * The row of figures. Half of them are the bill and half are what it becomes,
 * so the ones that describe Vidya are set in the accent — the same rule the
 * compare block uses. Without it the four read as one series and the reader
 * tries to relate "4h+" to "1".
 */
export function Stats({
  items,
}: {
  items: readonly { figure: string; label: string; accent?: boolean }[];
}) {
  return (
    <div className={s.stats}>
      {items.map((item) => (
        <div key={item.label}>
          <p
            className={s.statFigure}
            style={item.accent ? { color: "var(--accent)" } : undefined}
          >
            {item.figure}
          </p>
          <p className={s.statLabel}>{item.label}</p>
        </div>
      ))}
    </div>
  );
}

export function Points({
  items,
  tone = "accent",
}: {
  items: readonly string[];
  /** "muted" draws the dash used for the column you are arguing against. */
  tone?: "accent" | "muted";
}) {
  const swatch = ["var(--depth-0)", "var(--depth-1)", "var(--depth-2)", "var(--depth-1)"];
  return (
    <ul className={s.points} style={tone === "muted" ? { color: "var(--ink-70)" } : undefined}>
      {items.map((text, i) => (
        <li key={text} className={s.point}>
          {tone === "muted" ? (
            <span className={s.bulletMuted} />
          ) : (
            <span className={s.bullet} style={{ background: swatch[i % swatch.length] }} />
          )}
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

export function Compare({
  left,
  right,
  withoutLabel,
  withLabel,
}: {
  left: { title: string; points: readonly string[] };
  right: { title: string; points: readonly string[] };
  withoutLabel: string;
  withLabel: string;
}) {
  return (
    <div className={s.compare}>
      <div className={s.side}>
        <span className={s.chip}>{withoutLabel}</span>
        <h3 className="h4" style={{ fontSize: 22, lineHeight: "28px", marginBottom: "var(--s4)" }}>
          {left.title}
        </h3>
        <Points items={left.points} tone="muted" />
      </div>

      <div className={`${s.side} ${s.sideVidya}`}>
        <span className={`${s.chip} ${s.chipVidya}`}>{withLabel}</span>
        <h3 className="h4" style={{ fontSize: 22, lineHeight: "28px", marginBottom: "var(--s4)" }}>
          {right.title}
        </h3>
        <Points items={right.points} />
      </div>
    </div>
  );
}

/**
 * The numbered list every long page is built out of: a figure, a title and a
 * paragraph, ruled top and bottom.
 *
 * Three columns on a wide screen, one on a phone — the collapse lives in
 * UI.module.css so it can carry a media query, which is the whole reason this
 * is a shared component rather than a grid written inline on each page. The
 * for-anyone list used to do exactly that and had no phone layout at all: its
 * three tracks stayed side by side down to 375px, which left the prose a
 * column one word wide running off the right edge of the screen.
 */
export function NumberedRows({
  items,
  headingLevel = 3,
}: {
  items: readonly { n: string; title: string; body: string; detail?: string }[];
  /** 2 where the rows are the page's own top-level list, under its <h1>. */
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <div className={s.rows}>
      {items.map((item) => (
        <div key={item.n} className={s.row}>
          <p className={s.rowN}>{item.n}</p>
          <Heading className="h4" style={{ fontSize: 24, lineHeight: "28px" }}>
            {item.title}
          </Heading>
          <div>
            <p className="body body--muted" style={{ maxWidth: "52ch" }}>
              {item.body}
            </p>
            {item.detail && (
              <p className="small" style={{ marginTop: 12, maxWidth: "52ch" }}>
                {item.detail}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The three audiences, as cells of the hairline grid rather than bare columns. */
export function AudienceCards({
  items,
}: {
  items: readonly { tag: string; title: string; body: string }[];
}) {
  const ramp = ["var(--depth-0)", "var(--depth-1)", "var(--depth-2)"];

  return (
    <div className={s.cards}>
      {items.map((item, i) => (
        <article key={item.title} className={s.card}>
          <div className={s.cardHead} style={{ background: ramp[i % ramp.length] }}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <span>{item.tag}</span>
          </div>
          <div className={s.cardBody}>
            <h3 className={s.cardTitle}>{item.title}</h3>
            <p className="small">{item.body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

export function Split({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  return <div className={`${s.split} ${wide ? s.splitWide : ""}`}>{children}</div>;
}
