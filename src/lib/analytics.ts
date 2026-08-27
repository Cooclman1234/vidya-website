"use client";

/**
 * PostHog, kept off the critical path.
 *
 * The library is 82KB gzipped — rrweb, the session recorder, is bundled into
 * it — which was more than a third of the JavaScript this site loaded before
 * it could show anything. Imported statically from five components, it also
 * landed in the first chunk the browser had to parse, so every visitor paid
 * for it before the page they came for was interactive.
 *
 * Nothing here changes what is measured. The module is fetched on the first
 * idle moment after the page is up (or on the first thing the visitor does,
 * whichever comes first), and every call made before it arrives is queued on
 * the same promise rather than dropped.
 *
 * The one real cost: a visitor who leaves inside the first second or two is
 * gone before init runs, so they are not counted. If that matters more than
 * the load time, raise IDLE_TIMEOUT or go back to a static import.
 */

type PostHog = typeof import("posthog-js").default;

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

/** How long to wait for a genuinely idle moment before loading anyway. */
const IDLE_TIMEOUT = 2000;

let pending: Promise<PostHog | null> | null = null;

/**
 * Load and initialise, once. Every caller shares the one promise, so an event
 * fired during the load simply resolves after init rather than racing it.
 */
function load(): Promise<PostHog | null> {
  if (pending) return pending;

  if (!token || !host) {
    if (process.env.NODE_ENV === "development") {
      const missing = !token
        ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"
        : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(
        `${missing} is missing, so analytics events are being dropped. This warning stops once ${missing} is configured.`,
      );
    }
    pending = Promise.resolve(null);
    return pending;
  }

  pending = import("posthog-js").then(({ default: posthog }) => {
    posthog.init(token, {
      api_host: host,
      defaults: "2026-01-30",
      capture_exceptions: true,
      // Was `NODE_ENV === "development"`, which printed the entire resolved
      // config to the console on every page of every dev session.
      debug: false,
    });
    return posthog;
  });

  return pending;
}

/** Record an event. Safe to call before the library has finished loading. */
export function capture(event: string, properties?: Record<string, unknown>) {
  void load().then((posthog) => posthog?.capture(event, properties));
}

/** Record a thrown error. Same queueing as `capture`. */
export function captureException(error: unknown) {
  void load().then((posthog) => posthog?.captureException(error));
}

/**
 * Begin loading in the background. Called once from instrumentation-client.
 *
 * Two triggers, whichever fires first: the browser going idle, and the visitor
 * doing anything at all. The second matters because `requestIdleCallback` does
 * not fire in a background tab, and a tab restored from the back/forward cache
 * or opened in the background would otherwise never start.
 */
export function startAnalytics() {
  if (typeof window === "undefined") return;

  let started = false;
  const begin = () => {
    if (started) return;
    started = true;
    for (const type of INTERACTIONS) {
      window.removeEventListener(type, begin);
    }
    void load();
  };

  for (const type of INTERACTIONS) {
    window.addEventListener(type, begin, { once: true, passive: true });
  }

  // Safari only shipped requestIdleCallback recently; a timer is the fallback.
  const idle = window.requestIdleCallback;
  if (typeof idle === "function") idle(begin, { timeout: IDLE_TIMEOUT });
  else window.setTimeout(begin, IDLE_TIMEOUT);
}

const INTERACTIONS = ["pointerdown", "keydown", "scroll"] as const;
