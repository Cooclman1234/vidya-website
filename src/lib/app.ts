/**
 * Where the product lives: the signed-in app in ./product, deployed on its own
 * subdomain (app.<your domain>). Set NEXT_PUBLIC_APP_URL to its address; it is
 * read when the site is built, so on a host it has to be a build variable. In
 * development it falls back to the product's dev server, in production to
 * app.tryvidya.tech, so the log-in and sign-up links never go missing.
 */
const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");

export const APP_URL: string | null =
  configured || (process.env.NODE_ENV === "development" ? "http://localhost:3100" : "https://app.tryvidya.tech");

/** The product's front door. It sends visitors who aren't signed in to its log-in page. */
export const LOG_IN_URL: string | null = APP_URL && `${APP_URL}/`;

/** Where a new learner makes an account. */
export const SIGN_UP_URL: string | null = APP_URL && `${APP_URL}/signup`;

/**
 * The waitlist, off.
 *
 * Closed rather than deleted: the form, its Brevo action, its copy in every
 * dictionary and the hand-drawn arrows that point at it are all still here.
 * While this is false, every place that asked people to join the list — the
 * nav, the hero, the end of each section, the closing band and the footer —
 * offers Sign up and Log in instead, both pointing at the product. Flip it to
 * `true` to put the waitlist back exactly as it was.
 */
export const WAITLIST_OPEN = false;
