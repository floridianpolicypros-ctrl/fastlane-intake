import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryRepo } from "../lib/memory-repo.js";
import { deliver } from "../lib/deliver.js";
import {
  addUpload, beginZelle, bookFromText, chooseWarrant, decideApproval, ingestZelleMail,
  markArrived, resolveWarrant, saveEmployment, saveReferences, saveSocial, saveVehicle,
  sendDueReminders, setBond, startApplication, warrantView,
} from "../lib/service.js";
import { handleSelfPost } from "../lib/handle.js";

const env = {
  SELF_POST_ENABLED: "1",
  INGEST_TOKEN: "ingest-test-token",
  CARLOS_CELL: "+15555550100",
  LOUIS_PHONE: "+15555550101",
  MAURICE_PHONE: "+15555550102",
  CARLOS_EMAIL: "carlos@example.com",
  LOUIS_EMAIL: "louis@example.com",
  JAIL_MAPS_URL: "https://maps.example/pin",
  JAIL_PHOTO_URL: "https://photos.example/door",
  ZELLE_NAME: "Bail Bond Release Center",
  ZELLE_RECIPIENT: "configured-in-env",
  PUBLIC_ORIGIN: "https://www.24hourbailbondsnearme.com",
  SELF_POST_SIGNING_SECRET: "test-signing-secret",
};

function jpeg() {
  const b = new Uint8Array(16);
  b[0] = 0xff; b[1] = 0xd8; b[2] = 0xff;
  return b.buffer;
}

function bucket() {
  const files = new Map();
  return {
    files,
    async put(key, body) { files.set(key, body); },
    async delete(key) { files.delete(key); },
  };
}

const quietFetch = async () => { throw new Error("network should not be called"); };

async function readyFile(now) {
  const repo = createMemoryRepo();
  const started = await startApplication(repo, {
    fullName: "Jane Defendant", dob: "1990-04-02", mobile: "5615550109", smsConsent: true,
  }, now);
  const id = started.application.id;
  await chooseWarrant(repo, env, id, false, now, quietFetch);
  await setBond(repo, id, "2000", now);
  const store = bucket();
  for (const kind of ["id_front", "id_back", "selfie"]) {
    const up = await addUpload(repo, store, id, { kind, type: "image/jpeg", bytes: jpeg() }, now);
    assert.equal(up.ok, true, up.error);
  }
  await saveSocial(repo, id, { noSocial: true }, now);
  await saveVehicle(repo, id, { mode: "none" }, now);
  await saveEmployment(repo, id, { mode: "unemployed" }, now);
  await saveReferences(repo, id, {
    references: [
      { name: "Ann Reference", relationship: "sister", mobile: "5615550111", address: "1 Main Street" },
      { name: "Bob Reference", relationship: "friend", mobile: "5615550112", address: "2 Main Street" },
      { name: "Cara Reference", relationship: "aunt", mobile: "5615550113", address: "3 Main Street" },
    ],
  }, now);
  return { repo, id };
}

test("flag off hides the flow", async () => {
  const res = await handleSelfPost(new Request("https://www.24hourbailbondsnearme.com/api/self-post"), {}, null);
  const body = await res.json();
  assert.equal(body.enabled, false);
  assert.equal(body.live, false);
  const blocked = await handleSelfPost(new Request("https://www.24hourbailbondsnearme.com/api/self-post/applications", {
    method: "POST", body: "{}", headers: { "content-type": "application/json" },
  }), {}, createMemoryRepo());
  assert.equal(blocked.status, 404);
});

test("Zelle match does not unlock booking until Carlos approves", async () => {
  const now = new Date("2026-12-16T15:00:00Z");
  const { repo, id } = await readyFile(now);
  const begun = await beginZelle(repo, env, id, now);
  assert.equal(begun.ok, true, begun.error);
  assert.equal(begun.application.booking_unlocked, false);
  assert.equal(begun.instructions.amountCents, 20000);
  assert.match(begun.instructions.memo, /Jane Defendant/);
  assert.match(begun.instructions.memo, /BBRC-/);
  const ingested = await ingestZelleMail(repo, env, {
    gmailId: "g1",
    from: "Chase <no.reply.alerts@chase.com>",
    subject: "You received money with Zelle",
    text: `Jane Defendant sent you $200.00\nMemo: ${begun.application.zelle_code}`,
  }, now, quietFetch);
  assert.equal(ingested.result, "MATCHED");
  const matched = await repo.getApplication(id);
  assert.equal(matched.payment_status, "zelle_matched");
  assert.equal(matched.booking_unlocked, false);
  const early = await bookFromText(repo, env, id, "1", now, quietFetch);
  assert.equal(early.ok, false);
  const approved = await decideApproval(repo, env, ingested.approvalToken, true, now, quietFetch);
  assert.equal(approved.ok, true);
  assert.equal(approved.application.booking_unlocked, true);
  const booked = await bookFromText(repo, env, id, "1", now, quietFetch);
  assert.equal(booked.ok, true, booked.error);
  assert.match(booked.confirmation, /1:30 PM ET/);
  assert.match(booked.confirmation, /maps\.example\/pin/);
  assert.match(booked.confirmation, /photos\.example\/door/);
  assert.match(booked.confirmation, /Take the stairs, cross the catwalk/);
  const log = await repo.listOutbound(id);
  assert.ok(log.every((row) => row.status === "suppressed"));
  const staff = log.filter((row) => row.channel === "sms" && row.body.startsWith("Walkthrough booked"));
  assert.equal(staff.length, 2);
  assert.deepEqual(staff.map((row) => row.to_addr).sort(), ["+15555550100", "+15555550101"]);
  assert.match(staff[0].body, /warrant date unknown, check co-signer rule/);
  assert.match(staff[1].body, /warrant date unknown, check co-signer rule/);
  assert.equal(staff.some((row) => row.to_addr.includes(",")), false);
  const arrived = await markArrived(repo, env, id, now, quietFetch);
  assert.equal(arrived.ok, true);
  const door = (await repo.listOutbound(id)).filter((row) => row.body.includes("release door"));
  assert.equal(door.length, 2);
  assert.equal(door.some((row) => row.to_addr === "+15615550109"), false);
});

test("agent timeout flags the agent and a typed amount is allowed; the blocked bond is refused", async () => {
  const now = new Date("2026-12-16T15:00:00Z");
  const repo = createMemoryRepo();
  const started = await startApplication(repo, {
    fullName: "Jane Defendant", dob: "1990-04-02", mobile: "5615550109", smsConsent: true,
  }, now);
  const id = started.application.id;
  const chosen = await chooseWarrant(repo, env, id, true, now, quietFetch);
  assert.match(chosen.warrant.message, /Keep filling out the form/);
  const taskId = chosen.taskId;
  const agent = await resolveWarrant(repo, taskId, { caseNumber: "50-2026-MM-1", charge: "Example", bondAmount: "2000" }, now);
  assert.equal(agent.application.premium_cents, 20000);
  assert.equal(agent.application.bond_source, "agent");
  const override = await setBond(repo, id, "5000", now);
  assert.equal(override.ok, false);

  const repo2 = createMemoryRepo();
  const second = await startApplication(repo2, {
    fullName: "John Timeout", dob: "1988-02-02", mobile: "5615550198", smsConsent: true,
  }, now);
  const chosen2 = await chooseWarrant(repo2, env, second.application.id, true, now, quietFetch);
  const later = new Date(now.getTime() + 11 * 60 * 1000);
  const viewed = await warrantView(repo2, env, second.application.id, later, quietFetch);
  assert.equal(viewed.application.warrant_status, "timed_out");
  assert.equal(viewed.application.agent_flagged, true);
  const refused = await setBond(repo2, second.application.id, "1000", later);
  assert.equal(refused.ok, false);
  assert.doesNotMatch(refused.error, /1,?000/);
  const typed = await setBond(repo2, second.application.id, "2500", later);
  assert.equal(typed.ok, true);
  assert.equal(typed.application.premium_cents, 25000);
  assert.equal(typed.application.agent_flagged, true);
  const blank = await resolveWarrant(repo2, chosen2.taskId, { noMatch: true }, later);
  assert.equal(blank.ok, false);
});

test("day-before reminder sends once inside daytime hours", async () => {
  const repo = createMemoryRepo();
  const now = new Date("2026-12-16T15:00:00Z");
  const started = await startApplication(repo, {
    fullName: "Jane Defendant", dob: "1990-04-02", mobile: "5615550109", smsConsent: true,
  }, now);
  await repo.insertBooking({
    id: "book-1",
    application_id: started.application.id,
    slot_key: "louis|2026-12-17|810",
    agent_id: "louis",
    service_date: "2026-12-17",
    start_minute: 810,
    created_at: now.toISOString(),
  });
  const first = await sendDueReminders(repo, env, now, quietFetch);
  assert.equal(first.sent, 1);
  const again = await sendDueReminders(repo, env, now, quietFetch);
  assert.equal(again.sent, 0);
  const night = await sendDueReminders(repo, env, new Date("2026-12-17T03:00:00Z"), quietFetch);
  assert.equal(night.sent, 0);
  const reminder = (await repo.listOutbound(started.application.id)).find((row) => row.body.startsWith("Reminder"));
  assert.match(reminder.body, /maps\.example\/pin/);
  assert.match(reminder.body, /No phones inside/);
});

test("live mode still sends one Allo recipient per call", async () => {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, body: init && init.body, headers: init && init.headers });
    return new Response(JSON.stringify({ id: "ok" }), { status: 200, headers: { "content-type": "application/json" } });
  };
  const live = {
    ...env,
    SELF_POST_LIVE: "1",
    SELF_POST_CARLOS_APPROVED: "1",
    ALLO_API_KEY: "test-allo-key",
  };
  const repo = createMemoryRepo();
  await deliver(repo, live, [
    { channel: "sms", to: "+15555550100", body: "one", applicationId: "a" },
    { channel: "sms", to: "+15555550101", body: "two", applicationId: "a" },
  ], fetchFn, new Date("2026-12-16T15:00:00Z"));
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.match(call.url, /api\.withallo\.com/);
    const payload = JSON.parse(call.body);
    assert.equal(typeof payload.to, "string");
    assert.equal(payload.to.includes(","), false);
    assert.equal(call.headers.Authorization, "test-allo-key");
  }
});
