import Link from "next/link";
import s from "./StatusBlock.module.css";

/** Loading and not-found states, so every page says the same thing the same way. */
export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div className={s.block} role="status" aria-live="polite">
      <span className={s.bars} aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className="eyebrow">{label}</span>
    </div>
  );
}

export function NotFound({ title, body }: { title: string; body: string }) {
  return (
    <div className={s.block}>
      <span className="eyebrow">Not found</span>
      <h1 className="display h2">{title}</h1>
      <p className="body muted">{body}</p>
      <Link href="/" className="btn btn--ghost" style={{ marginTop: "var(--s2)" }}>
        Back to the dashboard
      </Link>
    </div>
  );
}
