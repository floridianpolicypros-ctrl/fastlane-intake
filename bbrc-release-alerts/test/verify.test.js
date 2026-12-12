import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MemoryStore } from "../src/store.js";
import { handleReview, ingestOptInEmail, pollOnce, ingestVineEmail, handleAlloInbound, sendPendingInvites } from "../src/engine.js";
import { makeSafeFetch } from "../src/safeFetch.js";
import { BBRC } from "../src/config.js";
import { pbsoAdapter } from "../src/custody.js";

const DAY_10AM_ET = Date.parse("2026-12-12T15:00:00Z");
const NIGHT_11PM_ET = Date.parse("2026-12-13T04:00:00Z");

function harness(now = DAY_10AM_ET) {
  const store = new MemoryStore();
  store.clients.push(
    { full_name: "Jose Martínez", phone: "5615550101", source: "allo", last_activity_at: "2026-12-01T00:00:00Z" },
    { full_name: "Tanya Brooks", phone: "5615550102", source: "clover", last_activity_at: "2026-11-20T00:00:00Z" },
    { full_name: "Mike Johnson", phone: "5615550103", source: "allo", last_activity_at: "2026-12-05T00:00:00Z" },
    { full_name: "Mike Johnson", phone: "5615550104", source: "clover", last_activity_at: "2026-12-06T00:00:00Z" },
  );
  const sms = [], emails = [];
  const ctx = {
    store, now: () => now,
    fetch: makeSafeFetch(async () => { throw new Error("no network in tests"); }),
    sms: async (to, msg) => sms.push({ to, msg }),
    email: async (m) => emails.push(m),
  };
  return { ctx, store, sms, emails };
}
const review = (o) => ({ place_id: BBRC.placeId, review_id: "r1", reviewer_display_name: "Jose Martinez", star_rating: 5, review_text: "", ...o });

test("matched, not opted in -> one opt-in SMS from the release-alert link", async () => {
  const { ctx, sms } = harness();
  const r = await handleReview(ctx, review({ star_rating: 1 })); // low rating still invited: never gated on stars
  assert.equal(r.result, "INVITE_QUEUED_OR_SENT");
  assert.equal(sms.length, 1);
  assert.equal(sms[0].to, "+15615550101");
  assert.match(sms[0].msg, /release-alerts/);
  assert.match(sms[0].msg, /Reply STOP to opt out/);
});

test("accent/case/punctuation normalized: 'JOSÉ  martinez.' matches", async () => {
  const { ctx, sms } = harness();
  await handleReview(ctx, review({ reviewer_display_name: "JOSÉ  martinez." }));
  assert.equal(sms.length, 1);
});

test("already opted in -> ALREADY_OPTED_IN, no SMS", async () => {
  const { ctx, store, sms } = harness();
  store.subs.push({ phone: "+15615550101", active: true });
  const r = await handleReview(ctx, review());
  assert.equal(r.result, "ALREADY_OPTED_IN");
  assert.equal(sms.length, 0);
  assert.equal(store.queue.at(-1).status, "ALREADY_OPTED_IN");
});

test("nickname 'Pippy' -> zero client SMS, queued NEEDS_MANUAL_MATCH, Carlos alerted", async () => {
  const { ctx, store, sms } = harness();
  const r = await handleReview(ctx, review({ reviewer_display_name: "Pippy" }));
  assert.equal(r.result, "NEEDS_MANUAL_MATCH");
  assert.equal(sms.filter((s) => s.to !== BBRC.carlosCell).length, 0);
  assert.equal(sms.filter((s) => s.to === BBRC.carlosCell).length, 1);
  const q = store.queue.at(-1);
  assert.equal(q.status, "NEEDS_MANUAL_MATCH");
  assert.equal(q.display_name, "Pippy");
  assert.ok(q.timestamp && q.star_rating === 5);
});

test("initials and ambiguous duplicates go to manual queue", async () => {
  const { ctx, sms } = harness();
  assert.equal((await handleReview(ctx, review({ review_id: "a", reviewer_display_name: "Tanya B." }))).result, "NEEDS_MANUAL_MATCH");
  const amb = await handleReview(ctx, review({ review_id: "b", reviewer_display_name: "Mike Johnson" }));
  assert.equal(amb.reason, "ambiguous_multiple_matches");
  assert.equal(sms.filter((s) => s.to !== BBRC.carlosCell).length, 0);
});

test("wrong Place ID -> ignored entirely", async () => {
  const { ctx, store, sms } = harness();
  const r = await handleReview(ctx, review({ place_id: "ChIJ_some_other_business" }));
  assert.equal(r.result, "IGNORED_OTHER_PLACE");
  assert.equal(sms.length + store.queue.length + store.reviews.size, 0);
});

test("duplicate review_id -> processed once", async () => {
  const { ctx, sms } = harness();
  await handleReview(ctx, review());
  assert.equal((await handleReview(ctx, review())).result, "DUPLICATE");
  assert.equal(sms.length, 1);
});

test("invite at 11pm is held until the 8am-8pm window", async () => {
  const { ctx, sms } = harness(NIGHT_11PM_ET);
  await handleReview(ctx, review());
  assert.equal(sms.length, 0);
  ctx.now = () => DAY_10AM_ET + 86400000;
  assert.equal(await sendPendingInvites(ctx), 1);
});

const optinMail = (o = {}) => ({
  from: "forms@24hourbailbondsnearme.com",
  subject: "[BBRC Release Alerts] New signup",
  text: [
    "Subscriber Name: Ana Ruiz", "Subscriber Phone: (561) 555-0199", "Subscriber Email: ana@example.com",
    "Defendant Name: Carlos Ruiz", "County: Palm Beach County", `Consent: ${o.consent ?? "Yes"}`,
    o.consentText ?? BBRC.consentText,
  ].join("\n"),
});

test("opt-in without the checked consent statement is rejected", async () => {
  const { ctx, store } = harness();
  assert.equal((await ingestOptInEmail(ctx, optinMail({ consent: "No" }))).result, "REJECTED_NO_CONSENT");
  assert.equal(store.watches.length, 0);
});

// Exact body produced by bbrc/functions/api/release-alerts.js, including
// "Release Alert Consent: Yes" and that file's shorter Consent Text sentence.
test("live Pages sign-up email becomes an active watch", async () => {
  const { ctx, store } = harness();
  const defendantName = "Carlos Ruiz";
  const county = "Palm Beach County";
  const mail = {
    from: "Bail Bond Release Center <onboarding@resend.dev>",
    subject: `[BBRC Release Alerts] ${defendantName} - ${county}`,
    text: [
      "Signup Type: Release Alerts",
      `Defendant Name: ${defendantName}`,
      "DOB: 1988-04-12",
      "Booking Number: 2026-001234",
      `County: ${county}`,
      "Subscriber Name: Ana Ruiz",
      "Subscriber Phone: (561) 555-0199",
      "Subscriber Email: ana@example.com",
      "Release Alert Consent: Yes",
      "Consent Text: I consent to automated text and email alerts about my release status, including jail updates, sent by Bail Bond Release Center.",
      "Marketing Opt-In: No",
      "Source Page: https://www.24hourbailbondsnearme.com/release-alerts",
      "Signup IP: 203.0.113.10",
      "User Agent: Mozilla/5.0",
      "Submitted Timestamp ET: 12/12/2026, 10:00:00 AM ET",
    ].join("\n"),
  };
  assert.equal((await ingestOptInEmail(ctx, mail)).result, "ACTIVE_WATCH");
  const w = store.watches[0];
  assert.equal(w.phone, "+15615550199");
  assert.equal(w.email, "ana@example.com");
  assert.equal(w.subscriber_name, "Ana Ruiz");
  assert.equal(w.defendant_name, defendantName);
  assert.equal(w.county, "PALM_BEACH");
  assert.equal(w.booking_number, "2026-001234");
  assert.equal(w.state, "ACTIVE_WATCH");
  assert.equal(store.subs[0].phone, "+15615550199");
});

test("5-min poller: silent while in custody, instant SMS + email on RELEASED, then polling stops", async () => {
  const { ctx, store, sms, emails } = harness();
  assert.equal((await ingestOptInEmail(ctx, optinMail())).result, "ACTIVE_WATCH");
  let next = "IN_CUSTODY";
  const fake = { PALM_BEACH: { async check() { return { status: next }; } } };

  for (let i = 0; i < 3; i++) assert.deepEqual(await pollOnce(ctx, fake), ["SILENT"]);
  assert.equal(sms.length + emails.length, 0);                 // zero texts/emails on no-change
  assert.ok(store.watches[0].last_checked_at);                  // but last_checked_at updated

  next = "RELEASED";
  assert.deepEqual(await pollOnce(ctx, fake), ["RELEASED_NOTIFIED"]);
  assert.equal(sms.length, 1);
  assert.equal(sms[0].to, "+15615550199");
  assert.match(sms[0].msg, /RELEASED/);
  assert.match(sms[0].msg, /48 hours/);
  assert.match(sms[0].msg, /800 S\. Congress/);
  assert.match(sms[0].msg, /indemnitor/);
  assert.equal(emails.length, 1);
  assert.doesNotMatch(emails[0].text, /https?:|www\./);         // no links in emails
  assert.equal(store.watches[0].state, "RELEASED_NOTIFIED");

  assert.deepEqual(await pollOnce(ctx, fake), []);              // no longer polled
  assert.equal(sms.length, 1);
});

test("already out before signup -> no false 'released' text, Carlos alerted", async () => {
  const { ctx, store, sms } = harness();
  await ingestOptInEmail(ctx, optinMail());
  const fake = { PALM_BEACH: { async check() { return { status: "RELEASED" }; } } };
  assert.deepEqual(await pollOnce(ctx, fake), ["STOPPED_NOT_IN_CUSTODY"]);
  assert.equal(sms.filter((s) => s.to !== BBRC.carlosCell).length, 0);
  assert.equal(store.watches[0].state, "NOT_IN_CUSTODY_AT_SIGNUP");
});

test("VINE release email drives the alert", async () => {
  const { ctx, store, sms } = harness();
  await ingestOptInEmail(ctx, optinMail());
  store.watches[0].seen_in_custody = 1;
  const r = await ingestVineEmail(ctx, { from: "notifications@vinelink.com", subject: "Custody status change", text: "Offender: RUIZ, CARLOS\nStatus: Released" });
  assert.deepEqual(r.result, ["RELEASED_NOTIFIED"]);
  assert.equal(sms[0].to, "+15615550199");
});

test("STOP reply opts out and ends the watch", async () => {
  const { ctx, store } = harness();
  await ingestOptInEmail(ctx, optinMail());
  await handleAlloInbound(ctx, { from: "5615550199", text: "STOP" });
  assert.equal(store.watches[0].state, "OPTED_OUT");
  assert.equal(await store.isOptedIn("+15615550199"), false);
});

test("PBSO CAPTCHA is reported as BLOCKED, never bypassed", async () => {
  const fetchFn = async () => ({ text: async () => "<b>** Verify you are not a robot.</b>" });
  assert.equal((await pbsoAdapter.check({}, fetchFn)).status, "BLOCKED");
});

test("ZERO BailBooks access: runtime block + source scan", async () => {
  const sf = makeSafeFetch(async () => ({ ok: true }));
  await assert.rejects(sf("https://app.bailbooks.com/api/defendants"), /BLOCKED/);
  await assert.rejects(sf("https://bailbooks.net/x"), /BLOCKED/);
  const dir = new URL("../src/", import.meta.url).pathname;
  for (const f of readdirSync(dir)) {
    const src = readFileSync(join(dir, f), "utf8");
    // The only allowed mention is the block pattern itself and comments.
    const urls = src.match(/https?:\/\/[^\s"'`]+/g) || [];
    assert.ok(!urls.some((u) => /bailbooks/i.test(u)), `${f} contains a BailBooks URL`);
  }
});
