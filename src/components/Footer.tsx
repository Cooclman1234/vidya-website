import Link from "next/link";
import { Logo } from "./Logo";
import { SIGN_UP_URL, WAITLIST_OPEN } from "@/lib/app";
import { getContent, getLocale } from "@/lib/content";
import { localePath } from "@/lib/locale";

/**
 * The foot of the page runs straight on from the closing band — one unbroken
 * field of ultramarine from the sign-up down to the impressum, divided only by
 * hairlines in the paper colour.
 */
export async function Footer() {
  const c = await getContent();
  const lang = await getLocale();
  const { site, nav, ui } = c;

  const hairline = {
    height: 1,
    border: 0,
    margin: 0,
    background: "rgba(243, 242, 242, 0.32)",
  } as const;

  return (
    <footer className="band">
      <div className="wrap">
        <hr style={hairline} />

        <div
          style={{
            display: "flex",
            gap: "var(--s6)",
            flexWrap: "wrap",
            alignItems: "flex-start",
            paddingBlock: "var(--s7) var(--s6)",
          }}
        >
          <div style={{ display: "grid", gap: "var(--s2)" }}>
            <Logo
              size={20}
              withMark
              reversed
              href={localePath(lang, "/")}
              label={ui.logoHome}
            />
            <span style={{ fontSize: 13, color: "rgba(243, 242, 242, 0.72)" }}>
              {site.descriptor}
            </span>
          </div>

          <nav
            aria-label={ui.navFooter}
            style={{
              display: "flex",
              gap: "var(--s4)",
              flexWrap: "wrap",
              marginLeft: "auto",
              fontSize: 13,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            {nav.map((item) => (
              <Link key={item.href} href={localePath(lang, item.href)}>
                {item.label}
              </Link>
            ))}
            {WAITLIST_OPEN ? (
              <a href="#start">{site.ctaLabel}</a>
            ) : (
              SIGN_UP_URL && <a href={SIGN_UP_URL}>{ui.signUp}</a>
            )}
          </nav>
        </div>

        <hr style={hairline} />

        <p
          style={{
            paddingBlock: "var(--s3) var(--s5)",
            fontSize: 12.5,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "rgba(243, 242, 242, 0.78)",
          }}
        >
          © {new Date().getFullYear()} Vidya — {site.tagline}
        </p>
      </div>
    </footer>
  );
}
