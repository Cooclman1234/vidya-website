/**
 * The Vidya logo as the brand sheet specifies it: Hanken Grotesk 700,
 * letter-spacing -0.035em, ultramarine on paper. Same as the landing site.
 */
export function Logo({ size = 20, withMark = true }: { size?: number; withMark?: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: `${Math.round(size * 0.45)}px`,
        fontWeight: 700,
        fontSize: `${size}px`,
        letterSpacing: "-0.035em",
        lineHeight: 1,
        color: "var(--accent)",
      }}
    >
      {withMark && <Mark size={Math.round(size * 1.05)} />}
      <span>Vidya.</span>
    </span>
  );
}

/** "Strata" — three bars narrowing upward. */
export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" aria-hidden="true" focusable="false" style={{ flex: "none" }}>
      <rect x="0" y="38" width="52" height="14" fill="#1f3ce0" />
      <rect x="0" y="20" width="36" height="14" fill="#1f3ce0" opacity="0.55" />
      <rect x="0" y="2" width="20" height="14" fill="#1f3ce0" opacity="0.28" />
    </svg>
  );
}
