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

/** What the form gets back. `reason` is for the log, not for the reader. */
export type WaitlistResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "unconfigured" | "failed" };

const BREVO = "https://api.brevo.com/v3";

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

  await sendConfirmation({ firstName, email, key });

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
}: {
  firstName: string;
  email: string;
  key: string;
}) {
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!senderEmail) return;

  const senderName = process.env.BREVO_SENDER_NAME ?? "Vidya";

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
        subject: "You are on the Vidya waitlist",
        htmlContent: confirmationHtml(firstName),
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

function confirmationHtml(firstName: string) {
  return `<!doctype html>
<html>
  <body style="margin:0;background:#f3f2f2;color:#201e1d;font-family:'Hanken Grotesk',system-ui,-apple-system,sans-serif;">
    <div style="max-width:560px;margin:0 auto;padding:40px 24px;">
      <p style="font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:rgba(32,30,29,0.7);margin:0 0 20px;">Vidya</p>
      <h1 style="font-size:28px;line-height:1.15;letter-spacing:-0.02em;margin:0 0 20px;">You are on the waitlist.</h1>
      <p style="font-size:15.5px;line-height:28px;margin:0 0 16px;">Hello ${escapeHtml(firstName)},</p>
      <p style="font-size:15.5px;line-height:28px;margin:0 0 16px;">Thank you for joining. We will write again when there is something for you to try — not before.</p>
      <p style="font-size:15.5px;line-height:28px;margin:0 0 28px;">When that day comes, bring one lecture you have already given up on. That is the fair test.</p>
      <hr style="height:2px;border:0;background:rgba(32,30,29,0.4);margin:0 0 16px;" />
      <p style="font-size:12.5px;line-height:20px;color:rgba(32,30,29,0.7);margin:0;">You are receiving this because you signed up at vidya.study.</p>
    </div>
  </body>
</html>`;
}
