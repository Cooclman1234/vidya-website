import Link from "next/link";

type Props = {
  /** Wordmark size in px. The mark scales with it. */
  size?: number;
  /** On an accent or ink field, the mark reverses out to paper. */
  reversed?: boolean;
  /** Show the "Strata" mark beside the wordmark. */
  withMark?: boolean;
  /** Already locale-prefixed by the caller — see lib/locale localePath. */
  href?: string | null;
  /** Accessible name for the home link, in the reader's language. */
  label?: string;
  className?: string;
};

/**
 * The Vidya logo, exactly as specified in the brand sheet:
 * Hanken Grotesk 700, letter-spacing -0.035em, ultramarine on paper.
 * Legible down to 11px — do not set it smaller.
 *
 * "Vidya." is the product name and is never translated.
 */
export function Logo({
  size = 20,
  reversed = false,
  withMark = false,
  href = "/",
  label = "Vidya — home",
  className,
}: Props) {
  const colour = reversed ? "var(--paper)" : "var(--accent)";

  const inner = (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: `${Math.round(size * 0.45)}px`,
        fontWeight: 700,
        fontSize: `${size}px`,
        letterSpacing: "-0.035em",
        lineHeight: 1,
        color: colour,
        textDecoration: "none",
      }}
    >
      {withMark && <Mark size={Math.round(size * 1.05)} reversed={reversed} />}
      <span>Vidya.</span>
    </span>
  );

  if (!href) return inner;

  return (
    <Link href={href} aria-label={label} style={{ textDecoration: "none" }}>
      {inner}
    </Link>
  );
}

/** "Strata" — three bars narrowing upward. The ground-up idea, at favicon size. */
export function Mark({ size = 24, reversed = false }: { size?: number; reversed?: boolean }) {
  const fill = reversed ? "#f3f2f2" : "#1f3ce0";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 52 52"
      aria-hidden="true"
      focusable="false"
      style={{ flex: "none" }}
    >
      <rect x="0" y="38" width="52" height="14" fill={fill} />
      <rect x="0" y="20" width="36" height="14" fill={fill} opacity="0.55" />
      <rect x="0" y="2" width="20" height="14" fill={fill} opacity="0.28" />
    </svg>
  );
}
