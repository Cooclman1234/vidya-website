/**
 * The divider.
 *
 * Two rules, both structural:
 *
 * 1. It carries no margin of its own — every bit of its air comes from the
 *    equal `--space-section` padding on the sections either side of it. Never
 *    space a rule, space the sections.
 * 2. It sits in the same column as the type rather than bleeding to the edges
 *    of the screen, so every rule down the page starts and ends on the same two
 *    vertical lines as the text above it.
 */
export function Rule({
  variant = "default",
}: {
  variant?: "default" | "hair" | "accent";
}) {
  const cls =
    variant === "hair" ? "rule rule--hair" : variant === "accent" ? "rule rule--accent" : "rule";
  return (
    <div className="rule-bed">
      <hr className={cls} />
    </div>
  );
}
