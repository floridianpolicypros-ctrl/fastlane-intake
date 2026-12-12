import { BBRC, INVITE_WINDOW } from "./config.js";
import { isBbrcPlace } from "./gbp.js";
import { matchReviewer, normalizeName } from "./match.js";
import { inviteSms, releaseSms, releaseEmail, carlosExceptionSms } from "./messages.js";
import { ADAPTERS, parseVineEmail } from "./custody.js";
import { toE164 } from "./outbound.js";

/*
 ctx = {
   store,                 // MemoryStore (tests) or D1Store (production)
   fetch,                 // safeFetch: BailBooks blocked
   now: () => ms,
   sms: (to, msg) => Promise,
   email: ({to, subject, text}) => Promise,
 }
*/

function inInviteWindow(ms) {
  const h = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: INVITE_WINDOW.tz }).format(ms)
  ) % 24;
  return h >= INVITE_WINDOW.startHour && h < INVITE_WINDOW.endHour;
}

// Exceptions only, once per key. Text to Carlos, email FYI to the main inbox.
async function alertCarlos(ctx, kind, key, detail) {
  if (await ctx.store.wasAlerted(key)) return;
  await ctx.store.markAlerted(key, ctx.now());
  await ctx.sms(BBRC.carlosCell, carlosExceptionSms(kind, detail));
  await ctx.email({ to: BBRC.mainEmail, subject: `BBRC bot exception: ${kind}`, text: detail });
}

// ---------- 1-3: Review -> match -> invite ----------
export async function handleReview(ctx, review) {
  if (!review || !isBbrcPlace(review.place_id)) return { result: "IGNORED_OTHER_PLACE" };
  if (await ctx.store.hasReview(review.review_id)) return { result: "DUPLICATE" };
  await ctx.store.saveReview({ ...review, received_at: new Date(ctx.now()).toISOString() });

  const clients = await ctx.store.listClients();
  const m = matchReviewer(review.reviewer_display_name, clients, ctx.now());

  if (m.status !== "MATCHED") {
    await ctx.store.addQueue({
      timestamp: new Date(ctx.now()).toISOString(),
      review_id: review.review_id,
      display_name: review.reviewer_display_name,
      star_rating: review.star_rating,
      status: "NEEDS_MANUAL_MATCH",
      reason: m.reason,
      candidates: JSON.stringify(m.candidates || []),
    });
    await alertCarlos(
      ctx,
      "NEEDS_MANUAL_MATCH",
      `review:${review.review_id}`,
      `Review by "${review.reviewer_display_name}" (${review.star_rating} stars) could not be matched (${m.reason}). No text was sent. Check the Review-to-Alert Queue.`
    );
    return { result: "NEEDS_MANUAL_MATCH", reason: m.reason };
  }

  const phone = toE164(m.client.phone);
  if (await ctx.store.isOptedIn(phone)) {
    await ctx.store.addQueue({
      timestamp: new Date(ctx.now()).toISOString(), review_id: review.review_id,
      display_name: review.reviewer_display_name, star_rating: review.star_rating, status: "ALREADY_OPTED_IN",
    });
    return { result: "ALREADY_OPTED_IN" };
  }
  if (await ctx.store.isOptedOut(phone)) return { result: "OPTED_OUT_SKIP" };
  if (await ctx.store.wasInvited(phone)) return { result: "ALREADY_INVITED_SKIP" }; // one invite per number, ever

  const firstName = m.client.full_name.split(/\s+/)[0];
  await ctx.store.addInvite({ phone, first_name: firstName, review_id: review.review_id, status: "PENDING" });
  if (inInviteWindow(ctx.now())) await sendPendingInvites(ctx);
  return { result: "INVITE_QUEUED_OR_SENT" };
}

export async function sendPendingInvites(ctx) {
  if (!inInviteWindow(ctx.now())) return 0;
  let n = 0;
  for (const inv of await ctx.store.listPendingInvites()) {
    if (await ctx.store.isOptedOut(inv.phone) || await ctx.store.isOptedIn(inv.phone)) {
      await ctx.store.updateInvite(inv.phone, { status: "CANCELLED" });
      continue;
    }
    await ctx.sms(inv.phone, inviteSms(inv.first_name));
    await ctx.store.updateInvite(inv.phone, { status: "SENT", sent_at: new Date(ctx.now()).toISOString() });
    await ctx.store.addQueue({
      timestamp: new Date(ctx.now()).toISOString(), review_id: inv.review_id,
      display_name: inv.first_name, status: "OPT_IN_INVITE_SENT",
    });
    n++;
  }
  return n;
}

// ---------- 4a: Opt-in ingestion ----------
// Sentence written by bbrc/functions/api/release-alerts.js under "Consent Text:".
// The public checkbox (and BBRC.consentText) also says "court and jail updates".
const LIVE_EMAIL_CONSENT_TEXT =
  "I consent to automated text and email alerts about my release status, including jail updates, sent by Bail Bond Release Center.";

function readField(text, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = String(text ?? "").match(new RegExp(`^\\s*${escaped}\\s*[:\\-]\\s*(.*)$`, "im"));
  return m ? m[1].trim() : null;
}

function field(text, label) {
  return readField(text, label) ?? "";
}

// Live form emails use "Release Alert Consent:". Older fixtures use "Consent:".
// "Consent Text:" is a different field and must not satisfy either label.
function consentAnswer(text) {
  const live = readField(text, "Release Alert Consent");
  if (live !== null) return live;
  return readField(text, "Consent") ?? "";
}

function hasConsentStatement(text) {
  const flat = String(text ?? "").replace(/\s+/g, " ");
  return flat.includes(BBRC.consentText) || flat.includes(LIVE_EMAIL_CONSENT_TEXT);
}

export async function ingestOptInEmail(ctx, { from, subject = "", text = "" }) {
  if (!subject.includes(BBRC.optInSubjectTag)) return { result: "IGNORED_NOT_OPTIN" };
  const consentLine = consentAnswer(text);
  const consentOk = hasConsentStatement(text) && /^(yes|checked|true|\[x\])/i.test(consentLine);
  if (!consentOk) {
    await alertCarlos(ctx, "OPTIN_NO_CONSENT", `optin:${subject}:${field(text, "Subscriber Phone")}`,
      `Release-alert signup without verified consent was rejected. Subject: ${subject}`);
    return { result: "REJECTED_NO_CONSENT" };
  }
  const sub = {
    subscriber_name: field(text, "Subscriber Name"),
    phone: toE164(field(text, "Subscriber Phone")),
    email: field(text, "Subscriber Email") || null,
    defendant_name: field(text, "Defendant Name"),
    county: (field(text, "County") || "PALM_BEACH").toUpperCase().replace(/[^A-Z]+/g, "_").replace(/_COUNTY$/, ""),
    booking_number: field(text, "Booking Number") || null,
    consent_at: new Date(ctx.now()).toISOString(),
  };
  if (!sub.phone || !sub.defendant_name) {
    await alertCarlos(ctx, "OPTIN_INCOMPLETE", `optin-incomplete:${subject}`, `Signup missing phone or defendant. Subject: ${subject}`);
    return { result: "REJECTED_INCOMPLETE" };
  }
  await ctx.store.addSubscription(sub);
  await ctx.store.addWatch({
    phone: sub.phone, email: sub.email, subscriber_name: sub.subscriber_name,
    defendant_name: sub.defendant_name, defendant_key: normalizeName(sub.defendant_name),
    county: sub.county, booking_number: sub.booking_number,
    state: "ACTIVE_WATCH", last_status: null, seen_in_custody: 0, last_checked_at: null,
  });
  return { result: "ACTIVE_WATCH" };
}

// ---------- 4b: Status transitions (shared by poller + VINE) ----------
export async function applyStatus(ctx, watch, status, source) {
  const nowIso = new Date(ctx.now()).toISOString();
  if (watch.state !== "ACTIVE_WATCH") return "NOT_ACTIVE";

  if (status === "IN_CUSTODY") {
    await ctx.store.updateWatch(watch.id, { last_status: "IN_CUSTODY", seen_in_custody: 1, last_checked_at: nowIso });
    return "SILENT";
  }
  if (status === "RELEASED" || status === "NOT_FOUND") {
    if (!watch.seen_in_custody) {
      // Never confirmed in custody (usually: already out before signing up). Do NOT text the client.
      await ctx.store.updateWatch(watch.id, { state: "NOT_IN_CUSTODY_AT_SIGNUP", last_checked_at: nowIso });
      await alertCarlos(ctx, "NOT_IN_CUSTODY_AT_SIGNUP", `watch:${watch.id}:nic`,
        `${watch.defendant_name} (${watch.county}) was not found in custody after signup via ${source}. No release text sent.`);
      return "STOPPED_NOT_IN_CUSTODY";
    }
    if (status === "NOT_FOUND" && source !== "vine") {
      // A roster dropping a name is not proof of release. Hold and ask Carlos.
      await ctx.store.updateWatch(watch.id, { last_checked_at: nowIso });
      await alertCarlos(ctx, "ROSTER_DROPPED", `watch:${watch.id}:drop`,
        `${watch.defendant_name} no longer shows on the ${watch.county} roster. Not confirmed as a release, so no text was sent.`);
      return "HELD";
    }
    await ctx.sms(watch.phone, releaseSms(watch.defendant_name));
    if (watch.email) await ctx.email({ to: watch.email, ...releaseEmail(watch.subscriber_name, watch.defendant_name) });
    await ctx.store.updateWatch(watch.id, { state: "RELEASED_NOTIFIED", last_status: "RELEASED", last_checked_at: nowIso, notified_at: nowIso });
    return "RELEASED_NOTIFIED";
  }
  if (status === "BLOCKED") {
    await ctx.store.updateWatch(watch.id, { last_checked_at: nowIso });
    await alertCarlos(ctx, "SOURCE_BLOCKED", `blocked:${watch.county}`,
      `${watch.county} roster blocks automated lookups (CAPTCHA). Watches there rely on VINE notices only.`);
    return "BLOCKED";
  }
  await ctx.store.updateWatch(watch.id, { last_checked_at: nowIso }); // UNKNOWN: silent
  return "SILENT";
}

// ---------- 4c: Every-5-minute poller ----------
export async function pollOnce(ctx, adapters = ADAPTERS) {
  await sendPendingInvites(ctx);
  const results = [];
  for (const w of await ctx.store.listActiveWatches()) {
    const adapter = adapters[w.county];
    const r = adapter ? await adapter.check(w, ctx.fetch) : { status: "UNKNOWN" };
    results.push(await applyStatus(ctx, w, r.status, w.county));
  }
  return results;
}

// ---------- VINE email ingestion ----------
export async function ingestVineEmail(ctx, mail) {
  const v = parseVineEmail(mail);
  if (!v) return { result: "IGNORED" };
  const key = normalizeName(v.defendant.includes(",") ? v.defendant.split(",").reverse().join(" ") : v.defendant);
  const watches = (await ctx.store.listActiveWatches()).filter((w) => w.defendant_key === key);
  if (watches.length === 0) return { result: "NO_WATCH" };
  const out = [];
  for (const w of watches) out.push(await applyStatus(ctx, w, v.status, "vine"));
  return { result: out };
}

// ---------- Allo inbound: STOP handling ----------
export async function handleAlloInbound(ctx, { from, text }) {
  if (/^\s*(stop|unsubscribe|cancel|end|quit|stopall)\s*$/i.test(text || "")) {
    const phone = toE164(from);
    await ctx.store.addOptOut(phone, new Date(ctx.now()).toISOString());
    await ctx.store.deactivateByPhone(phone);
    return { result: "OPTED_OUT" };
  }
  return { result: "IGNORED" };
}
