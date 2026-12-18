import { sendAlloSms, sendEmail } from "../../../bbrc-release-alerts/src/outbound.js";
import { canSendEmail, canSendSms } from "./flags.js";
import { guardedFetch } from "./safe-http.js";
import { assertSingleRecipient } from "./sms.js";

/**
 * One recipient per call. A comma or an array is refused before anything is sent.
 * Test mode writes the message to outbound_log and does not call Allo or Gmail.
 */
export async function deliver(repo, env, items, fetchFn = fetch, now = new Date()) {
  const net = guardedFetch(fetchFn);
  const results = [];
  for (const item of items) {
    if (item.channel === "sms" || item.channel === "email") assertSingleRecipient(item.to);
    const row = {
      application_id: item.applicationId || null,
      channel: item.channel,
      to_addr: item.to ? String(item.to) : "",
      subject: item.subject || "",
      body: item.body || "",
      created_at: now.toISOString(),
      status: "suppressed",
      reason: item.reason || "",
    };
    try {
      if (!item.to) {
        row.reason = row.reason || "missing_destination";
      } else if (item.channel === "sms" && canSendSms(env)) {
        await sendAlloSms(env, net, item.to, item.body);
        row.status = "sent";
        row.reason = "";
      } else if (item.channel === "email" && canSendEmail(env)) {
        await sendEmail(env, net, { to: item.to, subject: item.subject || "Bail Bond Release Center", text: item.body });
        row.status = "sent";
        row.reason = "";
      } else if (!row.reason) {
        row.reason = "test_mode";
      }
    } catch (err) {
      row.status = "failed";
      row.reason = String((err && err.message) || err).slice(0, 300);
    }
    await repo.addOutbound(row);
    results.push(row);
  }
  return results;
}
