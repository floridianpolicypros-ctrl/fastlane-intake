import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { CONSENT_TEXT, validateEmployment, validateIdentity, validateReferences, validateSocial, validateUpload, validateVehicle } from "../lib/validate.js";
import { quotePremium, RATE_COPY, SAMPLE_BOND_CENTS, SAMPLE_PREMIUM_CENTS, dollarsToCents } from "../lib/money.js";
import { checkoutPayload, findReceipt } from "../lib/clover.js";
import { assertAllowedOutbound } from "../lib/safe-http.js";
import { flowEnabled, liveApproved, canSendSms, canChargeClover } from "../lib/flags.js";
import { parsePncZelleAlert, parseChaseZelleAlert, parseZelleAlert, matchZellePayment, zelleConfig, ZELLE_DEFAULTS } from "../lib/zelle.js";
import { displayPhone, agentPhone, agentById } from "../lib/roster.js";
import { zelleInstructions } from "../lib/messages.js";
import { parseSmsReply, assertSingleRecipient } from "../lib/sms.js";
import { LOUIS_STARTS, LOUIS_WINDOW, upcomingSlots, bookFromOffer, isDayBefore, formatStart } from "../lib/booking.js";
import { confirmationText, DIRECTIONS } from "../lib/messages.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("text consent is required and names STOP and HELP", () => {
  assert.match(CONSENT_TEXT, /STOP/);
  assert.match(CONSENT_TEXT, /HELP/);
  const bad = validateIdentity({ fullName: "Jane Defendant", dob: "1990-04-02", mobile: "5615550109", smsConsent: false });
  assert.equal(bad.ok, false);
  const good = validateIdentity({ fullName: "Jane Defendant", dob: "1990-04-02", mobile: "(561) 555-0109", smsConsent: true });
  assert.equal(good.ok, true);
  assert.equal(good.value.mobile, "+15615550109");
  assert.equal(validateIdentity({ fullName: "Jane", dob: "1990-04-02", mobile: "5615550109", smsConsent: true }).ok, false);
  assert.equal(validateIdentity({ fullName: "Jane Defendant", dob: "2015-01-01", mobile: "5615550109", smsConsent: true }).ok, false);
});

test("three references must be different and cannot match the defendant", () => {
  const defendant = "+15615550109";
  const refs = [
    { name: "Ann Reference", relationship: "sister", mobile: "5615550111", address: "1 Main Street" },
    { name: "Bob Reference", relationship: "friend", mobile: "5615550112", address: "2 Main Street" },
    { name: "Cara Reference", relationship: "aunt", mobile: "5615550113", address: "3 Main Street" },
  ];
  assert.equal(validateReferences(refs, defendant).ok, true);
  assert.equal(validateReferences(refs.slice(0, 2), defendant).ok, false);
  const same = refs.map((r, i) => i === 2 ? { ...r, mobile: "5615550109" } : r);
  assert.match(validateReferences(same, defendant).error, /cannot use your mobile/);
  const dup = refs.map((r, i) => i === 2 ? { ...r, mobile: "5615550111" } : r);
  assert.match(validateReferences(dup, defendant).error, /different mobile/);
});

test("vehicle, employment, and social rules", () => {
  assert.equal(validateVehicle({ mode: "none" }).ok, true);
  assert.equal(validateVehicle({ mode: "photo" }).ok, true);
  assert.equal(validateVehicle({ mode: "typed", plate: "ABC12", plateState: "FL", make: "Ford", model: "F150", color: "white" }).ok, true);
  assert.equal(validateVehicle({ mode: "typed", plate: "ABC12", plateState: "FL", make: "Ford", model: "F150" }).ok, false);
  assert.equal(validateEmployment({ mode: "unemployed" }).ok, true);
  assert.equal(validateEmployment({ mode: "self_employed" }).ok, true);
  assert.equal(validateEmployment({ mode: "employed", employer: "Shop", address: "9 Ocean Ave", phone: "5615550199", title: "Clerk", supervisor: "Pat Lee", tenure: "2 years", paySchedule: "weekly" }).ok, true);
  assert.equal(validateEmployment({ mode: "employed", employer: "Shop" }).ok, false);
  assert.equal(validateSocial({ noSocial: true }).ok, true);
  assert.equal(validateSocial({ profiles: [] }).ok, false);
  assert.equal(validateSocial({ profiles: [{ profileName: "jane.d", profileUrl: "https://example.com/jane" }] }).ok, true);
  const jpeg = new Uint8Array(16);
  jpeg[0] = 0xff; jpeg[1] = 0xd8; jpeg[2] = 0xff;
  assert.equal(validateUpload({ kind: "id_front", type: "image/jpeg", size: jpeg.byteLength, bytes: jpeg }).ok, true);
  assert.equal(validateUpload({ kind: "id_front", type: "application/pdf", size: 16, bytes: new Uint8Array(16) }).ok, false);
});

test("premium is 10 percent with no card surcharge, and the blocked bond is not offered", () => {
  const quote = quotePremium(SAMPLE_BOND_CENTS);
  assert.equal(quote.ok, true);
  assert.equal(quote.premiumCents, SAMPLE_PREMIUM_CENTS);
  assert.equal(quote.chargeCents, SAMPLE_PREMIUM_CENTS);
  assert.equal(quote.cardSurchargeCents, 0);
  assert.match(RATE_COPY, /\$2,000/);
  assert.match(RATE_COPY, /\$200/);
  const blocked = quotePremium(dollarsToCents("1000"));
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, "not_offered");
  assert.doesNotMatch(blocked.error, /1,?000/);
  const payload = checkoutPayload({ fullName: "Jane Defendant", mobile: "+15615550109", premiumCents: 20000, receiptNo: "BBRC-P-000001" });
  assert.equal(payload.shoppingCart.lineItems.length, 1);
  assert.equal(payload.shoppingCart.lineItems[0].price, 20000);
  assert.equal(JSON.stringify(payload).toLowerCase().includes("surcharge"), false);
  assert.equal(findReceipt({ note: "Receipt BBRC-P-000042" }), "BBRC-P-000042");
  assert.equal(findReceipt({ lineItems: [{ name: "Bail premium BBRC-P-000042" }] }), "BBRC-P-000042");
});

test("PNC Zelle alert matches amount plus name or reference code", () => {
  const waiting = [
    { id: "a", full_name: "Jane Defendant", premium_cents: 20000, payment_status: "zelle_waiting", zelle_code: "BBRC-AAAAAAAA" },
    { id: "b", full_name: "John Other", premium_cents: 20000, payment_status: "zelle_waiting", zelle_code: "BBRC-BBBBBBBB" },
  ];
  const mail = {
    from: "PNC Bank <alerts@pnc.com>",
    subject: "You received money with Zelle",
    text: "Jane Defendant sent you $200.00\nMemo: BBRC-AAAAAAAA",
  };
  const alert = parsePncZelleAlert(mail);
  assert.equal(alert.ok, true);
  assert.equal(alert.amountCents, 20000);
  assert.equal(matchZellePayment(alert, waiting).applicationId, "a");

  const byName = parsePncZelleAlert({
    from: "alerts@pnc.com",
    subject: "Zelle",
    text: "Jane Defendant sent you $200.00",
  });
  assert.equal(matchZellePayment(byName, waiting).applicationId, "a");

  const wrongAmount = parsePncZelleAlert({ from: "alerts@pnc.com", subject: "Zelle", text: "Jane Defendant sent you $50.00" });
  assert.equal(matchZellePayment(wrongAmount, waiting).result, "NO_MATCH");

  const notPnc = parsePncZelleAlert({ from: "friend@gmail.com", subject: "Zelle", text: "Jane Defendant sent you $200.00" });
  assert.equal(notPnc.reason, "not_pnc");

  const twins = [
    { id: "a", full_name: "Jane Defendant", premium_cents: 20000, payment_status: "zelle_waiting", zelle_code: "BBRC-AAAAAAAA" },
    { id: "c", full_name: "Jane Defendant", premium_cents: 20000, payment_status: "zelle_waiting", zelle_code: "BBRC-CCCCCCCC" },
  ];
  const ambiguous = parsePncZelleAlert({ from: "pnc.com", subject: "Zelle", text: "Jane Defendant sent you $200.00" });
  assert.equal(matchZellePayment(ambiguous, twins).result, "AMBIGUOUS");
});

test("Chase Zelle alert matches amount plus sender name or reference code", () => {
  const waiting = [
    { id: "a", full_name: "Jane Defendant", premium_cents: 20000, payment_status: "zelle_waiting", zelle_code: "BBRC-AAAAAAAA" },
    { id: "b", full_name: "John Other", premium_cents: 20000, payment_status: "zelle_waiting", zelle_code: "BBRC-BBBBBBBB" },
  ];
  const received = {
    from: "Chase <no.reply.alerts@chase.com>",
    subject: "You received money with Zelle",
    text: "Jane Defendant sent you $200.00\nMemo: BBRC-AAAAAAAA\nThe money was deposited to your Chase account.",
  };
  const alert = parseChaseZelleAlert(received);
  assert.equal(alert.ok, true);
  assert.equal(alert.bank, "chase");
  assert.equal(alert.amountCents, 20000);
  assert.equal(alert.senderName, "Jane Defendant");
  assert.equal(matchZellePayment(alert, waiting).applicationId, "a");

  const subjectOnly = parseChaseZelleAlert({
    from: "no.reply.alerts@chase.com",
    subject: "Jane Defendant sent you $200.00",
    text: "You received money with Zelle.\nMessage: BBRC-AAAAAAAA",
  });
  assert.equal(subjectOnly.ok, true);
  assert.equal(matchZellePayment(subjectOnly, waiting).applicationId, "a");

  const byName = parseChaseZelleAlert({
    from: "Chase <no.reply.alerts@chase.com>",
    subject: "You received money with Zelle",
    text: "Jane Defendant sent you $200.00",
  });
  assert.equal(matchZellePayment(byName, waiting).applicationId, "a");

  assert.equal(parseChaseZelleAlert({
    from: "alerts@pnc.com",
    subject: "You received money with Zelle",
    text: "Jane Defendant sent you $200.00",
  }).reason, "not_chase");

  assert.equal(parseZelleAlert(received, {}).bank, "chase");
  assert.equal(parseZelleAlert({
    from: "PNC Bank <alerts@pnc.com>",
    subject: "You received money with Zelle",
    text: "Jane Defendant sent you $200.00",
  }, { ZELLE_BANK: "PNC" }).bank, "pnc");
  assert.equal(parseZelleAlert(received, { ZELLE_BANK: "PNC" }).ok, false);
});

test("Zelle instructions show the Chase account, and the live switches stay off", () => {
  const cfg = zelleConfig({});
  assert.equal(cfg.recipient, ZELLE_DEFAULTS.recipient);
  assert.equal(cfg.recipientDisplay, "561-531-8622");
  assert.equal(cfg.name, "BBRC (Bail Bond Release Center)");
  assert.equal(cfg.bank, "Chase");
  const note = zelleInstructions({}, { full_name: "Jane Defendant", zelle_code: "BBRC-AAAAAAAA", premium_cents: 20000 });
  assert.match(note.note, /561-531-8622/);
  assert.match(note.note, /BBRC \(Bail Bond Release Center\)/);
  assert.match(note.note, /\(Chase\)/);
  assert.match(note.note, /\$200\.00/);
  assert.match(note.note, /Jane Defendant BBRC-AAAAAAAA/);
  const toml = readFileSync(join(root, "wrangler.toml"), "utf8");
  assert.match(toml, /SELF_POST_ENABLED = "0"/);
  assert.match(toml, /SELF_POST_LIVE = "0"/);
  assert.match(toml, /SELF_POST_CARLOS_APPROVED = "0"/);
  assert.match(toml, /ZELLE_RECIPIENT = "5615318622"/);
  assert.match(toml, /ZELLE_BANK = "Chase"/);
  assert.match(toml, /LOUIS_PHONE = "\+17864126047"/);
  assert.match(toml, /MARISA_PHONE = "\+15614461272"/);
  assert.match(toml, /SILVIA_PHONE = "\+15613072578"/);
  assert.equal(displayPhone("+17864126047"), "786-412-6047");
  assert.equal(displayPhone(agentPhone(agentById("marisa"), {})), "561-446-1272");
  assert.equal(displayPhone(agentPhone(agentById("silvia"), {})), "561-307-2578");
  assert.equal(agentById("maurice").name, "Maurice");
  assert.equal(agentById("silvia").name, "Silvia");
  const badName = /Morris|Maurise|Moris|Mauricio|Morrice|Sylvia/i;
  const names = [];
  const walkNames = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === "test") continue;
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walkNames(p);
      else if (/\.(js|html|toml|sql|md)$/.test(name)) names.push(p);
    }
  };
  walkNames(root);
  for (const page of ["../self-post.html", "../self-post-agent.html", "../self-surrender-palm-beach-county.html"]) {
    names.push(join(root, page));
  }
  for (const file of names) assert.doesNotMatch(readFileSync(file, "utf8"), badName, file);
});

test("SMS replies: slot number, arrival, STOP, HELP", () => {
  assert.deepEqual(parseSmsReply("2"), { type: "slot", number: 2 });
  assert.deepEqual(parseSmsReply("option 3"), { type: "slot", number: 3 });
  assert.equal(parseSmsReply("I'm here").type, "arrived");
  assert.equal(parseSmsReply("HERE").type, "arrived");
  assert.equal(parseSmsReply("stop").type, "stop");
  assert.equal(parseSmsReply("HELP").type, "help");
  assert.equal(parseSmsReply("what time").type, "unknown");
  assert.throws(() => assertSingleRecipient("+1555,+1666"));
  assert.throws(() => assertSingleRecipient(["+1555", "+1666"]));
});

test("Louis window and booking numbers", () => {
  assert.deepEqual(LOUIS_STARTS, [13 * 60 + 30, 14 * 60, 14 * 60 + 30]);
  assert.ok(LOUIS_STARTS.every((m) => m >= LOUIS_WINDOW.startMinute && m < LOUIS_WINDOW.endMinute));
  assert.equal(formatStart(810), "1:30 PM");
  assert.equal(formatStart(870), "2:30 PM");
  const sunday = upcomingSlots({ now: new Date("2026-12-13T15:00:00Z") });
  assert.equal(sunday[0].date, "2026-12-14");
  assert.equal(sunday[0].agentName, "Louis");
  assert.ok(sunday.every((s) => s.agentId === "louis"));
  const withMaurice = upcomingSlots({
    now: new Date("2026-12-16T15:00:00Z"),
    env: { MAURICE_PHONE: "+15555550199" },
    extraSlots: [
      { agentId: "maurice", agentName: "Maurice", weekday: 3, startMinute: 600, confirmed: false },
      { agentId: "maurice", agentName: "Maurice", weekday: 3, startMinute: 15 * 60, confirmed: true },
    ],
  });
  assert.ok(withMaurice.some((s) => s.agentId === "maurice" && s.agentName === "Maurice" && s.startMinute === 900));
  assert.equal(withMaurice.some((s) => s.startMinute === 600), false);
  const mauriceNoPhone = upcomingSlots({
    now: new Date("2026-12-16T15:00:00Z"),
    env: { MAURICE_TIMES: "3@15:00" },
    extraSlots: [{ agentId: "maurice", weekday: 3, startMinute: 900, confirmed: true }],
  });
  assert.equal(mauriceNoPhone.some((s) => s.agentId === "maurice"), false);
  const defaults = upcomingSlots({ now: new Date("2026-12-16T15:00:00Z") });
  assert.equal(defaults.some((s) => s.agentId === "silvia"), false);
  assert.equal(defaults.some((s) => s.agentId === "marisa"), false);
  assert.ok(defaults.some((s) => s.agentId === "louis"));
  const silvia = upcomingSlots({
    now: new Date("2026-12-16T15:00:00Z"),
    env: { SILVIA_TIMES: "3@15:00" },
  });
  assert.ok(silvia.some((s) => s.agentId === "silvia" && s.agentName === "Silvia" && s.startMinute === 900));
  const marisaNoTime = upcomingSlots({
    now: new Date("2026-12-16T15:00:00Z"),
    env: { MARISA_PHONE: "+15614461272" },
  });
  assert.equal(marisaNoTime.some((s) => s.agentId === "marisa"), false);
  const picked = bookFromOffer(withMaurice, "2");
  assert.equal(picked.ok, true);
  assert.equal(picked.slot.number, 2);
  assert.equal(bookFromOffer(withMaurice, "9").ok, false);
  assert.equal(isDayBefore("2026-12-17", new Date("2026-12-16T15:00:00Z")), true);
});

test("confirmation text carries the map pin and the door photo together", () => {
  const text = confirmationText({
    whenLabel: "2:00 PM ET",
    mapsUrl: "https://maps.example/pin",
    photoUrl: "https://photos.example/door",
  });
  assert.match(text, /2:00 PM ET at the release entrance/);
  assert.match(text, /https:\/\/maps\.example\/pin/);
  assert.match(text, /https:\/\/photos\.example\/door/);
  assert.ok(text.includes(DIRECTIONS));
  assert.equal(text.split("https://").length - 1, 2);
});

test("flags default off and the Clerk site is not an outbound host", () => {
  assert.equal(flowEnabled({}), false);
  assert.equal(flowEnabled({ SELF_POST_ENABLED: "0" }), false);
  assert.equal(liveApproved({ SELF_POST_ENABLED: "1" }), false);
  assert.equal(canSendSms({ SELF_POST_ENABLED: "1", SELF_POST_LIVE: "1", SELF_POST_CARLOS_APPROVED: "1" }), false);
  assert.equal(canChargeClover({ SELF_POST_ENABLED: "1", SELF_POST_LIVE: "1", SELF_POST_CARLOS_APPROVED: "1", CLOVER_API_TOKEN: "x", CLOVER_MERCHANT_ID: "x" }), true);
  assert.throws(() => assertAllowedOutbound("https://appsgp.mypalmbeachclerk.com/eCaseView/Search"));
  assert.throws(() => assertAllowedOutbound("https://bailbooks.example/api"));
});

test("self-post source does not scrape, hardcode the merchant, or offer the blocked bond", () => {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === "test") continue;
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|html|toml|sql)$/.test(name) && name !== "DEPLOY.md") files.push(p);
    }
  };
  walk(root);
  for (const page of ["../self-post.html", "../self-post-agent.html", "../self-surrender-palm-beach-county.html"]) {
    files.push(join(root, page));
  }
  const banned = [/scrapingbee/i, /\/api\/verify/, /GDWX297JQTBF1/, /\$1,000/, /\$1000/, /1,000 bond/i];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const re of banned) assert.doesNotMatch(text, re, file);
  }
});
