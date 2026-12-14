import { test } from "node:test";
import assert from "node:assert/strict";
import {
  subtractCalendarMonths, isRealDate, parseWarrantDate, warrantAgeRule, coSignerGate, cosignerComplete,
  COSIGNER_MESSAGE, COSIGNER_REQUIRED_FLAG, WARRANT_DATE_UNKNOWN_FLAG,
} from "../lib/warrant-age.js";
import { createMemoryRepo } from "../lib/memory-repo.js";
import { upcomingSlots } from "../lib/booking.js";
import {
  beginZelle, bookFromText, saveCosigner, setWarrantDate, startApplication, chooseWarrant, setBond,
  addUpload, saveSocial, saveVehicle, saveEmployment, saveReferences,
} from "../lib/service.js";

const AUG_31_2026 = new Date("2026-08-31T16:00:00Z");
const AUG_31_2024 = new Date("2024-08-31T16:00:00Z");
const JUL_15_2026 = new Date("2026-07-15T16:00:00Z");

test("calendar months clamp month-end, including leap day", () => {
  assert.equal(subtractCalendarMonths("2026-08-31", 6), "2026-02-28");
  assert.equal(subtractCalendarMonths("2024-08-31", 6), "2024-02-29");
  assert.equal(subtractCalendarMonths("2026-03-31", 1), "2026-02-28");
  assert.equal(subtractCalendarMonths("2024-03-31", 1), "2024-02-29");
  assert.equal(subtractCalendarMonths("2026-07-15", 6), "2026-01-15");
});

test("future and impossible warrant dates are rejected", () => {
  assert.equal(isRealDate("2026-02-31"), false);
  assert.equal(isRealDate("2026-02-28"), true);
  assert.equal(parseWarrantDate("2026-02-31", AUG_31_2026).ok, false);
  assert.equal(parseWarrantDate("2026-09-01", AUG_31_2026).ok, false);
  assert.match(parseWarrantDate("2026-09-01", AUG_31_2026).error, /future/);
  assert.equal(parseWarrantDate("2026-08-31", AUG_31_2026).value, "2026-08-31");
});

test("under six months needs no co-signer; six months or older does", () => {
  const young = warrantAgeRule("2026-01-16", JUL_15_2026);
  assert.equal(young.status, "not_required");
  assert.equal(coSignerGate({ warrant_issue_date: "2026-01-16" }, JUL_15_2026), null);

  const exact = warrantAgeRule("2026-01-15", JUL_15_2026);
  assert.equal(exact.status, "required");
  assert.equal(exact.flag, COSIGNER_REQUIRED_FLAG);
  assert.equal(exact.message, COSIGNER_MESSAGE);

  const older = warrantAgeRule("2026-02-28", AUG_31_2026);
  assert.equal(older.status, "required");
  const dayAfterMonthEnd = warrantAgeRule("2026-03-01", AUG_31_2026);
  assert.equal(dayAfterMonthEnd.status, "not_required");
  const leapDay = warrantAgeRule("2024-02-29", AUG_31_2024);
  assert.equal(leapDay.status, "required");
  assert.equal(warrantAgeRule("2024-03-01", AUG_31_2024).status, "not_required");
});

test("a missing warrant date is flagged and does not block", () => {
  const unknown = warrantAgeRule("", JUL_15_2026);
  assert.equal(unknown.status, "unknown");
  assert.equal(unknown.flag, WARRANT_DATE_UNKNOWN_FLAG);
  assert.equal(coSignerGate({ warrant_issue_date: null }, JUL_15_2026), null);
});

const env = {
  SELF_POST_ENABLED: "1",
  CARLOS_CELL: "+15555550100",
  LOUIS_PHONE: "+15555550101",
  CARLOS_EMAIL: "carlos@example.com",
  SELF_POST_SIGNING_SECRET: "test-signing-secret",
  JAIL_MAPS_URL: "https://maps.example/pin",
  JAIL_PHOTO_URL: "https://photos.example/door",
};
const quietFetch = async () => { throw new Error("network should not be called"); };

function jpeg() {
  const b = new Uint8Array(16);
  b[0] = 0xff; b[1] = 0xd8; b[2] = 0xff;
  return b.buffer;
}

async function readyFile(now) {
  const repo = createMemoryRepo();
  const started = await startApplication(repo, {
    fullName: "Jane Defendant", dob: "1990-04-02", mobile: "5615550109", smsConsent: true,
  }, now);
  const id = started.application.id;
  await chooseWarrant(repo, env, id, false, now, quietFetch);
  await setBond(repo, id, "2000", now);
  const store = { async put() {}, async delete() {} };
  for (const kind of ["id_front", "id_back", "selfie"]) {
    await addUpload(repo, store, id, { kind, type: "image/jpeg", bytes: jpeg() }, now);
  }
  await saveSocial(repo, id, { noSocial: true }, now);
  await saveVehicle(repo, id, { mode: "none" }, now);
  await saveEmployment(repo, id, { mode: "unemployed" }, now);
  await saveReferences(repo, id, { references: [
    { name: "Ann Reference", relationship: "sister", mobile: "5615550111", address: "1 Main Street" },
    { name: "Bob Reference", relationship: "friend", mobile: "5615550112", address: "2 Main Street" },
    { name: "Cara Reference", relationship: "aunt", mobile: "5615550113", address: "3 Main Street" },
  ] }, now);
  return { repo, id };
}

test("server blocks booking without a co-signer and allows it after the signature", async () => {
  const now = AUG_31_2026;
  const { repo, id } = await readyFile(now);
  assert.equal((await setWarrantDate(repo, id, "2026-03-01", now)).ok, true);
  const offer = upcomingSlots({ now, env });
  await repo.updateApplication(id, { booking_unlocked: 1, offer_json: JSON.stringify(offer) });
  assert.equal((await bookFromText(repo, env, id, "1", now, quietFetch)).ok, true);

  const second = await readyFile(now);
  await setWarrantDate(second.repo, second.id, "2026-02-28", now);
  const pay = await beginZelle(second.repo, env, second.id, now);
  assert.equal(pay.ok, false);
  assert.equal(pay.code, "cosigner_required");
  const oldOffer = upcomingSlots({ now, env });
  await second.repo.updateApplication(second.id, { booking_unlocked: 1, offer_json: JSON.stringify(oldOffer) });
  const blocked = await bookFromText(second.repo, env, second.id, "1", now, quietFetch);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, "cosigner_required");
  assert.equal(blocked.error, COSIGNER_MESSAGE);
  const partial = await saveCosigner(second.repo, second.id, {
    name: "Pat Signer", mobile: "5615550188", email: "pat@example.com", relationship: "mother", attested: true,
  }, now);
  assert.equal(partial.ok, false);
  const saved = await saveCosigner(second.repo, second.id, {
    name: "Pat Signer", mobile: "5615550188", email: "pat@example.com", relationship: "mother",
    signatureName: "Pat Signer", attested: true,
  }, now);
  assert.equal(saved.ok, true);
  assert.equal(cosignerComplete(saved.application), true);
  const booked = await bookFromText(second.repo, env, second.id, "1", now, quietFetch);
  assert.equal(booked.ok, true, booked.error);
  const staff = (await second.repo.listOutbound(second.id)).filter((row) => row.body.startsWith("Walkthrough booked"));
  assert.equal(staff.length, 2);
  assert.match(staff[0].body, /CO-SIGNER REQUIRED \(warrant 6\+ months\)/);
  assert.match(staff[1].body, /CO-SIGNER REQUIRED \(warrant 6\+ months\)/);
  const packet = (await second.repo.listOutbound(second.id)).find((row) => row.channel === "email");
  assert.match(packet.body, /Pat Signer/);
  assert.match(packet.body, /2026-02-28/);
});
