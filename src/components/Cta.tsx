import { getContent } from "@/lib/content";
import { LOG_IN_URL, SIGN_UP_URL, WAITLIST_OPEN } from "@/lib/app";
import { WaitlistCta } from "./WaitlistCta";

/**
 * The site's one ask, repeated wherever a section ends.
 *
 * Joining the waitlist while it is open (see `WAITLIST_OPEN`), otherwise the
 * two ways into the product: Sign up first, because that is the ask, and Log
 * in beside it for the people who already have an account. A fragment, so it
 * sits in whatever `.btn-row` the page already puts it in.
 *
 * Plain anchors: the product is a separate app on its own subdomain. With no
 * product address configured there is nowhere to send anyone, so nothing is
 * rendered rather than a button that goes nowhere.
 */
export async function Cta({ tone = "paper" }: { tone?: "paper" | "accent" }) {
  if (WAITLIST_OPEN) return <WaitlistCta />;

  const { ui } = await getContent();
  const onAccent = tone === "accent";

  return (
    <>
      {SIGN_UP_URL && (
        <a href={SIGN_UP_URL} className={`btn ${onAccent ? "btn--invert" : "btn--primary"}`}>
          {ui.signUp}
        </a>
      )}
      {LOG_IN_URL && (
        <a href={LOG_IN_URL} className={`btn ${onAccent ? "btn--outline-invert" : "btn--ghost"}`}>
          {ui.logIn}
        </a>
      )}
    </>
  );
}
