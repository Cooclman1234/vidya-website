import { Band } from "./Section";
import { Cta } from "./Cta";
import { WaitlistForm } from "./WaitlistForm";
import { WAITLIST_OPEN } from "@/lib/app";
import { getContent, getLocale } from "@/lib/content";
import s from "./CtaBand.module.css";

/**
 * The wobble that makes a vector stroke look like a hand did it.
 *
 * feTurbulence generates smooth noise and feDisplacementMap pushes the rendered
 * pixels around by it, so the line thickens, thins and drifts the way a marker
 * does on paper. Rendered once and referenced by both arrows.
 */
function PencilFilter() {
  return (
    <svg
      width="0"
      height="0"
      style={{ position: "absolute" }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="vidya-pencil" x="-25%" y="-25%" width="150%" height="150%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.022"
            numOctaves="3"
            seed="11"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="6"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

/* ---------------------------------------------------------------------------
   The curved shapes on the site, all pointing at the one field that matters.

   Scrawled the way you would in a margin: sweeps that do not repeat, a second
   pass where the hand went back over a stretch, and lopsided two-barb heads
   that over-run on one side. Four of them, no two the same shape — the pair
   either side of the field are two separate drawings, not one flipped, so the
   eye does not read them as a single stamped ornament.

   On that pair the tip sits at 52% of the box height, which is what the CSS
   anchors to the input.
   ------------------------------------------------------------------------ */

/** Comes up from under the field on the left and points right into it. */
function CurledArrow({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 280 200"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g filter="url(#vidya-pencil)">
        {/* The long sweep: down the outside, round the bottom, up to the tip. */}
        <path
          d="M26 18 C 2 64, 0 130, 46 162 C 98 198, 182 184, 224 142 C 238 128, 251 115, 262 104"
          strokeWidth="5"
        />
        {/* The second pass, where the hand went back over the opening stretch. */}
        <path
          d="M33 27 C 12 68, 9 124, 49 154"
          strokeWidth="3"
          opacity="0.75"
        />
        {/* Arrowhead — the long barb runs past the tip, the short one stops at it. */}
        <path d="M228 109 C 240 107, 253 105, 262 104" strokeWidth="5" />
        <path d="M250 143 C 256 129, 261 114, 265 101" strokeWidth="5" />
      </g>
    </svg>
  );
}

/**
 * The right-hand one. Deliberately not the left arrow mirrored: it comes up the
 * outside, hooks over the top and drops into the field from above, so the two
 * reach the input from different angles instead of reading as one shape twice.
 *
 * Same box and the same tip height (16, 104 of 280x200 — 52% down) so the CSS
 * anchors it to the input exactly as it does the left one.
 */
function HookArrow({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 280 200"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g filter="url(#vidya-pencil)">
        {/* The long sweep: up the outside, over the top, down to the tip. */}
        <path
          d="M252 188 C 276 142, 264 72, 214 42 C 164 12, 94 24, 54 62 C 38 78, 25 93, 16 104"
          strokeWidth="5"
        />
        {/* The second pass, where the hand went back over the opening stretch. */}
        <path
          d="M243 181 C 264 139, 253 80, 210 52"
          strokeWidth="3"
          opacity="0.75"
        />
        {/* Arrowhead — the long barb stops at the tip, the short one over-runs. */}
        <path d="M55 95 C 42 98, 26 101, 16 104" strokeWidth="5" />
        <path d="M25 60 C 21 76, 17 92, 14 107" strokeWidth="5" />
      </g>
    </svg>
  );
}

/** A loop-the-loop, coming in from the left and pointing down at the field. */
function LoopArrow({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 300 180"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g filter="url(#vidya-pencil)">
        <path
          d="M10 44 C 62 8, 152 10, 210 46 C 242 66, 246 96, 224 106 C 204 115, 188 94, 208 82 C 234 66, 270 84, 288 110"
          strokeWidth="4.5"
        />
        <path d="M283 76 C 285 89, 287 101, 288 110" strokeWidth="4.5" />
        <path d="M252 92 C 265 98, 279 105, 288 110" strokeWidth="4.5" />
      </g>
    </svg>
  );
}

/** A wavy one, running back across from the right. */
function WavyArrow({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 300 140"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g filter="url(#vidya-pencil)">
        <path
          d="M292 38 C 258 18, 236 62, 206 46 C 176 30, 156 76, 124 60 C 92 44, 70 88, 34 74"
          strokeWidth="4.5"
        />
        <path d="M57 100 C 49 92, 40 82, 34 74" strokeWidth="4.5" />
        <path d="M72 65 C 58 69, 44 73, 34 74" strokeWidth="4.5" />
      </g>
    </svg>
  );
}

/** The closing banner. Identical on every page — it is the one loud surface. */
export async function CtaBand({ id = "start" }: { id?: string }) {
  const { waitlist, site, ui } = await getContent();
  const lang = await getLocale();

  return (
    <Band id={id} className={s.band}>
      <PencilFilter />
      <div className={s.inner}>
        <LoopArrow className={`${s.aside} ${s.asideLoop}`} />
        <WavyArrow className={`${s.aside} ${s.asideWavy}`} />
        <h2 className={`display ${s.heading}`}>
          {waitlist.lines.map((line) => (
            <span key={line} style={{ display: "block" }}>
              {line}
            </span>
          ))}
        </h2>

        {WAITLIST_OPEN ? (
          <div className={s.row}>
            <CurledArrow className={`${s.arrow} ${s.arrowLeft}`} />
            <WaitlistForm
              waitlist={waitlist}
              ctaLabel={site.ctaLabel}
              joinedLabel={ui.joined}
              lang={lang}
              centered
            />
            <HookArrow className={`${s.arrow} ${s.arrowRight}`} />
          </div>
        ) : (
          /* The two arrows either side are drawn to land on the form's email
             field, so they go with it; the pair in the corners stays. */
          <>
            <div className={`btn-row ${s.buttons}`}>
              <Cta tone="accent" />
            </div>
            <p className={s.note}>{waitlist.note}</p>
          </>
        )}
      </div>
    </Band>
  );
}
