import { guardedFetch } from "./safe-http.js";

/** Same shape as the release-alerts email ingest: { from, subject, text }. */

export function gmailListQuery() {
  return 'newer_than:2d zelle "sent you"';
}

function decodeB64Url(data) {
  const pad = String(data).replace(/-/g, "+").replace(/_/g, "/");
  const padded = pad + "=".repeat((4 - (pad.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function headerValue(message, name) {
  const headers = (message && message.payload && message.payload.headers) || [];
  const row = headers.find((h) => String(h.name).toLowerCase() === name.toLowerCase());
  return row ? row.value : "";
}

export function plainTextFromGmail(message) {
  const parts = [];
  const walk = (part) => {
    if (!part) return;
    if (part.mimeType === "text/plain" && part.body && part.body.data) parts.push(decodeB64Url(part.body.data));
    for (const child of part.parts || []) walk(child);
  };
  walk(message && message.payload);
  if (!parts.length && message?.payload?.body?.data) parts.push(decodeB64Url(message.payload.body.data));
  return parts.join("\n");
}

export async function pollZelleMailbox(env, fetchFn, onMessage) {
  if (!env.GMAIL_CLIENT_ID || !env.GMAIL_CLIENT_SECRET || !env.GMAIL_REFRESH_TOKEN) {
    return { skipped: "no_gmail" };
  }
  const net = guardedFetch(fetchFn);
  const tokenRes = await net("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GMAIL_CLIENT_ID,
      client_secret: env.GMAIL_CLIENT_SECRET,
      refresh_token: env.GMAIL_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const tokenJson = await tokenRes.json();
  if (!tokenJson.access_token) return { skipped: "gmail_auth_failed" };
  const q = encodeURIComponent(gmailListQuery());
  const listRes = await net(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${q}&maxResults=20`,
    { headers: { Authorization: `Bearer ${tokenJson.access_token}` } },
  );
  const list = await listRes.json();
  let seen = 0;
  for (const item of list.messages || []) {
    const msgRes = await net(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${item.id}?format=full`,
      { headers: { Authorization: `Bearer ${tokenJson.access_token}` } },
    );
    const message = await msgRes.json();
    await onMessage({
      gmailId: item.id,
      from: headerValue(message, "From"),
      subject: headerValue(message, "Subject"),
      text: plainTextFromGmail(message),
    });
    seen += 1;
  }
  return { polled: seen };
}
