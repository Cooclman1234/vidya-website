import { FoundationViz } from "./three/Viz";
import { getContent, getLocale } from "@/lib/content";
import { localePath } from "@/lib/locale";
import s from "./Hero.module.css";

export async function Hero() {
  const { home, site } = await getContent();
  const lang = await getLocale();

  return (
    <div className={s.hero}>
      <h1 className={`display ${s.headline}`}>
        <span style={{ display: "block" }}>{home.hero.line}</span>
        {/* One chunk per line the accent is allowed to break into on a phone,
            joined by a plain space on anything wider. Where a language is
            short enough to hold one line at any width — German and Dutch both
            are — its array has a single entry and no break is rendered at all.
            The break point is a property of the words, so it belongs to the
            translation rather than to this component. */}
        <span className={s.headlineAccent}>
          {home.hero.lineAccentParts.map((part, i) => (
            <span key={part}>
              {i > 0 && <br className={s.accentBreak} />}
              {i > 0 ? " " : null}
              {part}
            </span>
          ))}
        </span>
      </h1>

      <div className={s.say}>
        <p className={s.lede}>{home.hero.lede}</p>

        <div className={s.actions}>
          <div className="btn-row">
            <a href="#start" className="btn btn--primary">
              {site.ctaLabel}
            </a>
            <a href={localePath(lang, "/how-it-works")} className="btn btn--ghost">
              {home.hero.secondaryCta}
            </a>
          </div>
          <p className={s.actionsNote}>{home.hero.note}</p>
        </div>
      </div>

      <div className={s.strip}>
        <FoundationViz />
      </div>
    </div>
  );
}
