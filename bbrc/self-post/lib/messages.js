import { BBRC } from "../../../bbrc-release-alerts/src/config.js";
import { formatUsd } from "./money.js";
import { RATE_COPY } from "./money.js";
import { zelleConfig } from "./zelle.js";
import { warrantAgeRule, COSIGNER_MESSAGE } from "./warrant-age.js";

/** Human search page only. Nothing in this flow fetches the Clerk. */
export const ECASEVIEW_SEARCH_URL = "https://appsgp.mypalmbeachclerk.com/eCaseView/Search";

export const DIRECTIONS =
  "Take the stairs, cross the catwalk, enter the lobby, ask for your agent. No phones inside.";

export const KEEP_FILLING = "This takes a minute. Keep filling out the form.";

export function warrantAgentMessage({ fullName, dob, taskUrl }) {
  return [
    `Warrant check for ${fullName}, DOB ${dob}.`,
    "eCaseView blocks automation. Open the Clerk search yourself and do not send this link to the defendant:",
    ECASEVIEW_SEARCH_URL,
    `Then enter the case number, charge, and bond amount here: ${taskUrl}`,
  ].join("\n");
}

export function offerSms(offer) {
  const lines = ["Bail Bond Release Center: reply with a number to book your walkthrough."];
  for (const slot of offer) lines.push(`${slot.number}) ${slot.label}`);
  lines.push("Reply STOP to cancel, HELP for help.");
  return lines.join("\n");
}

/** One text: Google Maps pin and the door photo together. Chosen option in the location mockup. */
export function confirmationText({ whenLabel, mapsUrl, photoUrl }) {
  const lines = [`Your walkthrough is at ${whenLabel} at the release entrance.`];
  if (mapsUrl) lines.push(`Tap for directions: ${mapsUrl}`);
  else lines.push("The map pin is not on file yet. Call (561) 833-4388 if you need the door.");
  if (photoUrl) lines.push(`Photo of the door: ${photoUrl}`);
  lines.push(DIRECTIONS);
  lines.push("Reply HERE when you arrive. Reply STOP to cancel, HELP for help.");
  return lines.join("\n");
}

export function reminderText(args) {
  return `Reminder for tomorrow.\n${confirmationText(args)}`;
}

export function helpText() {
  return `Bail Bond Release Center, ${BBRC.office}. Call ${BBRC.phone}. Msg and data rates may apply. Reply STOP to cancel.`;
}

export function stopText() {
  return "You are unsubscribed from Bail Bond Release Center texts. No more messages will be sent. Call 561-833-4388 if you still need help.";
}

export function zelleReceivedText(amountCents) {
  return `Bail Bond Release Center: we received your Zelle payment of ${formatUsd(amountCents)}. Carlos has to approve it before we text you a walkthrough time. Reply STOP to cancel, HELP for help.`;
}

export function paymentApprovedText() {
  return "Bail Bond Release Center: your payment is approved. We are texting walkthrough times now.";
}

export function zelleInstructions(env, app) {
  const cfg = zelleConfig(env);
  const memo = `${app.full_name} ${app.zelle_code}`.trim();
  return {
    configured: !!(cfg.recipient && cfg.name),
    recipient: cfg.recipient,
    recipientDisplay: cfg.recipientDisplay,
    recipientName: cfg.name,
    bank: cfg.bank,
    amountCents: app.premium_cents,
    amountLabel: formatUsd(app.premium_cents),
    memo,
    code: app.zelle_code,
    rateCopy: RATE_COPY,
    note: `Send exactly ${formatUsd(app.premium_cents)} with Zelle to ${cfg.name} at ${cfg.recipientDisplay} (${cfg.bank}). Put this in the memo: ${memo}`,
  };
}

export function coSignerStaffFlag(app, now = new Date()) {
  return warrantAgeRule(app && app.warrant_issue_date, now).flag || "";
}

export function arrivalText(app, now = new Date()) {
  const when = app.booked_slot ? app.booked_slot.label : "the booked time";
  const flag = coSignerStaffFlag(app, now);
  const base = `${app.full_name} says they are at the release door for ${when}. DOB ${app.dob}. Mobile ${app.mobile}. No phones inside the jail.`;
  return flag ? `${base}\n${flag}` : base;
}

export function bookedStaffText(app, now = new Date()) {
  const when = app.booked_slot ? app.booked_slot.label : "a walkthrough";
  const flag = coSignerStaffFlag(app, now);
  const base = `Walkthrough booked: ${app.full_name}, DOB ${app.dob}, ${when}. Mobile ${app.mobile}.`;
  return flag ? `${base}\n${flag}` : base;
}

export function packetText(app, refs, links) {
  const v = app.vehicle || {};
  const e = app.employment || {};
  const lines = [
    "Self-post walkthrough packet",
    `Name: ${app.full_name}`,
    `DOB: ${app.dob}`,
    `Mobile: ${app.mobile}`,
    `Case: ${app.case_number || "(none)"}`,
    `Charge: ${app.charge || "(none)"}`,
    `Warrant issue date: ${app.warrant_issue_date || "(unknown)"}`,
    `Co-signer rule: ${coSignerStaffFlag(app) || "not required"}`,
    app.cosigner_name ? `Co-signer: ${app.cosigner_name}, ${app.cosigner_relationship}, ${app.cosigner_mobile}, ${app.cosigner_email}` : "Co-signer: (none)",
    app.cosigner_signed_at ? `Co-signer signature: ${app.cosigner_signature_name} at ${app.cosigner_signed_at}` : "",
    `Bond cents: ${app.bond_amount_cents ?? "(blank)"}`,
    `Premium cents: ${app.premium_cents ?? "(none)"}`,
    `Receipt: ${app.receipt_no || "(none)"}`,
    `Payment: ${app.payment_status}`,
    `Vehicle: ${JSON.stringify(v)}`,
    `Employment: ${JSON.stringify(e)}`,
    "References:",
    ...(refs || []).map((r) => `${r.slot}. ${r.name} (${r.relationship}) ${r.mobile} ${r.address}`),
    "Private file links (expire in 24 hours; the bucket is not public):",
    ...(links.length ? links : ["(no files)"]),
    "Full co-signer paperwork: https://www.24hourbailbondsnearme.com/indemnitor",
    warrantAgeRule(app.warrant_issue_date).status === "required" ? COSIGNER_MESSAGE : "",
    "Florida 501.171: this packet is sensitive personal information. Do not forward it to a public inbox.",
  ];
  return lines.filter(Boolean).join("\n");
}
