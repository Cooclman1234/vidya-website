import type { ReactNode } from "react";

/**
 * A page section. Identical vertical padding top and bottom, always — so that
 * any two sections meeting at a <Rule /> give it the same air on both sides.
 */
export function Section({
  id,
  lead = false,
  label,
  children,
  className,
}: {
  id?: string;
  /** First section on a page: one extra step of air on top, no rule above it. */
  lead?: boolean;
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      className={[
        "section",
        lead ? "section--lead" : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="wrap">{children}</div>
    </section>
  );
}

/** A section whose background bleeds full width; the content still sits in the column. */
export function Band({
  id,
  tone = "accent",
  className,
  children,
}: {
  id?: string;
  tone?: "accent" | "ink";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={[tone === "ink" ? "band-ink" : "band", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="wrap" style={{ paddingBlock: "var(--space-section)" }}>
        {children}
      </div>
    </section>
  );
}
