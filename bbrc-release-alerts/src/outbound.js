import { BBRC } from "./config.js";

export function toE164(phone) {
  const d = String(phone || "").replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return null;
}

/** Allo SMS: POST https://api.withallo.com/v1/api/sms  (scope SMS_SEND) */
export async function sendAlloSms(env, fetchFn, to, message) {
  const res = await fetchFn(`${env.ALLO_API_BASE || "https://api.withallo.com"}/v1/api/sms`, {
    method: "POST",
    headers: { Authorization: env.ALLO_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ from: BBRC.alloFrom, to: toE164(to), message }),
  });
  if (!res.ok) throw new Error(`Allo SMS failed ${res.status}`);
  return res.json();
}

/** Gmail API send from bailbondreleasecenter@gmail.com, always CC the main inbox. */
export async function sendEmail(env, fetchFn, { to, subject, text }) {
  const tokenRes = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GMAIL_CLIENT_ID,
      client_secret: env.GMAIL_CLIENT_SECRET,
      refresh_token: env.GMAIL_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const { access_token } = await tokenRes.json();
  const mime =
    `From: Bail Bond Release Center <${BBRC.mainEmail}>\r\nTo: ${to}\r\nCc: ${BBRC.mainEmail}\r\n` +
    `Subject: ${subject}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${text}`;
  const raw = btoa(unescape(encodeURIComponent(mime))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const res = await fetchFn("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw }),
  });
  if (!res.ok) throw new Error(`Gmail send failed ${res.status}`);
}
