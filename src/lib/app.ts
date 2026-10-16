/**
 * Where the product lives: the signed-in app in ./product, deployed on its own
 * subdomain (app.<your domain>). Set NEXT_PUBLIC_APP_URL to its address. In
 * development it falls back to the product's dev server; in production with
 * nothing set there is no address to send anyone to, so the link is hidden.
 */
const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");

export const APP_URL: string | null =
  configured || (process.env.NODE_ENV === "development" ? "http://localhost:3100" : null);

/** The product's front door. It sends visitors who aren't signed in to its log-in page. */
export const LOG_IN_URL: string | null = APP_URL && `${APP_URL}/`;
