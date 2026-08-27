"use server";

/**
 * The waitlist sign-up, server side.
 *
 * A Server Action rather than a route handler, for two reasons: the Brevo key
 * never leaves the server without an endpoint existing that could be posted to
 * from anywhere, and `proxy.ts` does not have to learn about a path that must
 * not be redirected into a locale.
 *
 * Two calls to Brevo, in this order:
 *
 *  1. The contact is created or updated. THIS is the sign-up — if it succeeds
 *     the person is on the list, and the action reports success.
 *  2. A confirmation email is sent to them. This is a courtesy, so a failure
 *     here is logged and swallowed: telling somebody their sign-up failed, and
 *     inviting them to submit again, because a receipt did not send would be
 *     both untrue and a way to end up with duplicates.
 */

import { contentFor, type Content } from "@/lib/content";
import { defaultLocale, isLocale, type Locale } from "@/lib/locale";

/** What the form gets back. `reason` is for the log, not for the reader. */
export type WaitlistResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "unconfigured" | "failed" };

const BREVO = "https://api.brevo.com/v3";

/* The email's palette, as literals.

   The page reads these from CSS custom properties, which an email cannot: no
   stylesheet is loaded and half the clients strip <style> anyway, so every
   colour has to be written into the markup where it is used. Keep them in step
   with globals.css by hand — there is no way to share them. */
const PAPER = "#ffffff";
const PAPER_2 = "#f3f2f2";
const INK = "#201e1d";
const MUTED = "rgba(32, 30, 29, 0.7)";
const RULE = "#a8a5a4";
/** The depth ramp, palest first — the mark reads top-down as it does on the page. */
const DEPTH = ["#a3b2f7", "#5b73ef", "#1f3ce0"];

/* Hanken Grotesk is a webfont, and a webfont in an email is a coin toss. The
   stack names it for the clients that can, then falls through to whatever the
   reader's system uses for everything else. */
const FONT =
  "font-family:'Hanken Grotesk',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;";

/* Deliberately loose. The only thing worth rejecting here is input that cannot
   be an address at all; anything stricter starts turning away real people with
   unusual addresses, and Brevo does the authoritative check anyway. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Long enough for any real name, short enough that the field is not a payload. */
const MAX_NAME = 100;
const MAX_EMAIL = 254;

export async function joinWaitlist(input: {
  firstName: string;
  lastName: string;
  email: string;
  /** The language the form was read in; the receipt is written in it. */
  locale: string;
}): Promise<WaitlistResult> {
  const firstName = input.firstName.trim().slice(0, MAX_NAME);
  const lastName = input.lastName.trim().slice(0, MAX_NAME);
  const email = input.email.trim().slice(0, MAX_EMAIL).toLowerCase();

  /* Re-checked here even though the form marks all three required. `required`
     and `type="email"` are a convenience for the person typing; they are not a
     control, because nothing stops a POST that never went near the form. */
  if (!firstName || !lastName || !EMAIL.test(email)) {
    return { ok: false, reason: "invalid" };
  }

  const key = process.env.BREVO_API_KEY;
  if (!key) {
    console.error(
      "BREVO_API_KEY is not set, so the waitlist sign-up was dropped.",
    );
    return { ok: false, reason: "unconfigured" };
  }

  const listId = Number.parseInt(process.env.BREVO_LIST_ID ?? "", 10);

  try {
    const response = await fetch(`${BREVO}/contacts`, {
      method: "POST",
      headers: {
        "api-key": key,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        email,
        /* The attribute names are the ones defined on the Brevo account, not
           names of our choosing: Brevo validates them and rejects a contact
           carrying any it does not know. This account was created in German,
           so its two name columns are VORNAME and NACHNAME rather than the
           FIRSTNAME and LASTNAME an English account would have. Check with
           `GET /v3/contacts/attributes` before changing these. */
        attributes: { VORNAME: firstName, NACHNAME: lastName },
        ...(Number.isFinite(listId) ? { listIds: [listId] } : {}),
        /* Somebody signing up twice is a person who forgot, not an error —
           their name is updated and they stay on the list once. */
        updateEnabled: true,
      }),
    });

    if (!response.ok) {
      console.error(
        `Brevo rejected the contact (${response.status}): ${await response.text()}`,
      );
      return { ok: false, reason: "failed" };
    }
  } catch (error) {
    console.error("Brevo could not be reached:", error);
    return { ok: false, reason: "failed" };
  }

  /* Narrowed here rather than trusted: `locale` arrives from the client like
     everything else, and an unknown one would index the dictionary map with
     undefined. */
  const locale: Locale = isLocale(input.locale) ? input.locale : defaultLocale;

  await sendConfirmation({ firstName, email, key, locale });

  return { ok: true };
}

/**
 * The receipt. Skipped entirely when no sender is configured — Brevo will only
 * send from an address verified on the account, so there is no default worth
 * guessing, and a site that has not set one should still be able to collect
 * sign-ups.
 */
async function sendConfirmation({
  firstName,
  email,
  key,
  locale,
}: {
  firstName: string;
  email: string;
  key: string;
  locale: Locale;
}) {
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!senderEmail) return;

  const senderName = process.env.BREVO_SENDER_NAME ?? "Vidya";
  const copy = contentFor(locale).waitlist.email;

  try {
    const response = await fetch(`${BREVO}/smtp/email`, {
      method: "POST",
      headers: {
        "api-key": key,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email }],
        subject: copy.subject,
        htmlContent: confirmationHtml({ copy, firstName, email, locale }),
      }),
    });

    if (!response.ok) {
      console.error(
        `Brevo rejected the confirmation email (${response.status}): ${await response.text()}`,
      );
    }
  } catch (error) {
    console.error("The confirmation email could not be sent:", error);
  }
}

/** Escaped: a name is typed by a stranger and this is going into HTML. */
function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * The confirmation email.
 *
 * Built out of nested tables with `bgcolor` cells rather than CSS and images,
 * because that is the only layout every mail client agrees on — Outlook still
 * renders with Word's engine, which supports neither flexbox nor grid nor a
 * background on a div.
 *
 * The mark is drawn the same way: three coloured table cells, not a hosted
 * PNG. An image would need a public URL that survives every deploy, and half
 * of all clients block remote images by default, so the logo would simply be
 * missing for those readers. Cells always render.
 */
function confirmationHtml({
  copy,
  firstName,
  email,
  locale,
}: {
  copy: Content["waitlist"]["email"];
  firstName: string;
  email: string;
  locale: Locale;
}) {
  const heading = copy.heading.replace("{name}", escapeHtml(firstName));
  const sentTo = copy.sentTo.replace("{email}", escapeHtml(email));

  return `<!doctype html>
<html lang="${locale}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(copy.subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:${PAPER};">
    <!-- Preheader: the line a client shows next to the subject in the inbox.
         Hidden in the message itself, or it would read as a stray first line. -->
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(copy.intro)}</div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background:${PAPER};">
      <tr>
        <td align="center" style="padding:40px 20px;">

          <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;width:100%;max-width:560px;">

            <!-- the mark -->
            <tr>
              <td align="center" style="padding:0 0 36px 0;">${mark(128)}</td>
            </tr>

            <!-- the greeting -->
            <tr>
              <td align="center" style="${FONT}font-size:30px;line-height:1.2;font-weight:800;letter-spacing:-0.02em;color:${INK};padding:0 0 28px 0;">
                ${heading}
              </td>
            </tr>

            <!-- what happens next -->
            <tr>
              <td style="${FONT}font-size:16px;line-height:28px;color:${INK};padding:0 0 32px 0;">
                ${escapeHtml(copy.intro)}
              </td>
            </tr>

            <tr>
              <td style="padding:0 0 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                  <tr><td height="2" bgcolor="${RULE}" style="height:2px;font-size:0;line-height:0;">&nbsp;</td></tr>
                </table>
              </td>
            </tr>

            <!-- the invitation to reply -->
            <tr>
              <td style="${FONT}font-size:16px;line-height:28px;color:${INK};padding:0 0 44px 0;">
                ${escapeHtml(copy.thanks)}
              </td>
            </tr>

            <!-- signature -->
            <tr>
              <td style="padding:0 0 12px 0;">${mark(72)}</td>
            </tr>
            <tr>
              <td style="${FONT}font-size:15px;line-height:24px;font-weight:800;color:${INK};padding:0 0 16px 0;">
                Vidya.
              </td>
            </tr>

            <tr>
              <td style="${FONT}font-size:13px;line-height:22px;color:${MUTED};">
                ${sentTo}<br />${escapeHtml(copy.why)}
              </td>
            </tr>

          </table>

        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * The Vidya mark: three bars narrowing upward, on the paper square. Same
 * geometry and the same solid depth-ramp tints as app/icon.svg — the favicon
 * uses solid colours rather than opacity for the same reason this does, that
 * a tint of the accent at 28% all but disappears at small sizes.
 *
 * `size` is the side of the square in px; everything else is a proportion of
 * it, so the signature mark is the header mark scaled down.
 */
function mark(size: number) {
  const pad = Math.round(size * 0.1875);
  const bar = Math.round(size * 0.172);
  const gap = Math.round(size * 0.047);
  const widths = [0.234, 0.4375, 0.625].map((w) => Math.round(size * w));

  const rows = [
    { w: widths[0], fill: DEPTH[0] },
    { w: widths[1], fill: DEPTH[1] },
    { w: widths[2], fill: DEPTH[2] },
  ]
    .map(
      ({ w, fill }, i) => `
                  <tr>
                    <td style="padding:${i === 0 ? 0 : gap}px 0 0 0;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                        <tr><td width="${w}" height="${bar}" bgcolor="${fill}" style="width:${w}px;height:${bar}px;font-size:0;line-height:0;">&nbsp;</td></tr>
                      </table>
                    </td>
                  </tr>`,
    )
    .join("");

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
              <tr>
                <td bgcolor="${PAPER_2}" style="padding:${pad}px;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${rows}
                  </table>
                </td>
              </tr>
            </table>`;
}

