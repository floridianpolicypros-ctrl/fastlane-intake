import { upcomingSlots, bookFromOffer, slotPassed, isDayBefore, inReminderWindow, formatStart } from "./booking.js";
import { createCloverCheckout, fetchCloverOrder, findReceipt } from "./clover.js";
import { deliver } from "./deliver.js";
import { canChargeClover, liveApproved, publicOrigin, warrantWaitMinutes, retentionDays } from "./flags.js";
import { pollZelleMailbox } from "./gmail.js";
import { newId } from "./ids.js";
import { etParts } from "./et.js";
import {
  DIRECTIONS, KEEP_FILLING, arrivalText, bookedStaffText, confirmationText, helpText,
  offerSms, packetText, paymentApprovedText, reminderText, stopText, warrantAgentMessage,
  zelleInstructions, zelleReceivedText,
} from "./messages.js";
import { dollarsToCents, quotePremium, RATE_COPY } from "./money.js";
import { coSignerGate, cosignerComplete, parseWarrantDate, warrantAgeRule, COSIGNER_ATTESTATION } from "./warrant-age.js";
import { emailForAgent, phoneForAgent, toE164 } from "./phones.js";
import { SlotTaken } from "./memory-repo.js";
import { signFileToken } from "./tokens.js";
import {
  CONSENT_TEXT, missingPieces, validateEmployment, validateIdentity, validateReferences,
  validateSocial, validateUpload, validateVehicle,
} from "./validate.js";
import { matchZellePayment, parseZelleAlert, zelleCodeFor } from "./zelle.js";

function fail(status, error, code) {
  return { ok: false, status, error, code };
}

async function loaded(repo, id) {
  const app = await repo.getApplication(id);
  if (!app) return null;
  app.uploads = await repo.listUploads(id);
  app.references = await repo.listReferences(id);
  app.reference_count = app.references.length;
  return app;
}

function staffTargets(env, agentId) {
  const ids = ["carlos"];
  if (agentId && agentId !== "carlos") ids.push(agentId);
  const items = [];
  const seen = new Set();
  for (const id of ids) {
    const to = phoneForAgent(id, env);
    if (!to || seen.has(to)) continue;
    seen.add(to);
    items.push({ role: id, to });
  }
  return items;
}

async function ensureReceipt(repo, app) {
  if (app.receipt_no) return app.receipt_no;
  const n = await repo.nextReceiptNumber();
  const receipt = `BBRC-P-${String(n).padStart(6, "0")}`;
  await repo.updateApplication(app.id, { receipt_no: receipt });
  return receipt;
}

async function fileLinks(env, uploads, now) {
  const links = [];
  for (const u of uploads) {
    if (!env.SELF_POST_SIGNING_SECRET) {
      links.push(`${u.kind}: private file stored; SELF_POST_SIGNING_SECRET is not set`);
      continue;
    }
    const token = await signFileToken(env.SELF_POST_SIGNING_SECRET, {
      key: u.r2_key,
      exp: now.getTime() + 24 * 60 * 60 * 1000,
    });
    links.push(`${u.kind}: ${publicOrigin(env)}/api/self-post/file?token=${encodeURIComponent(token)}`);
  }
  return links;
}

async function offerAndText(repo, env, id, now, fetchFn) {
  const taken = (await repo.listBookings()).map((b) => b.slot_key);
  const extra = await repo.listSlots();
  const offer = upcomingSlots({ now, extraSlots: extra, takenKeys: taken, env });
  await repo.updateApplication(id, {
    offer_json: JSON.stringify(offer),
    status: "booking",
    updated_at: now.toISOString(),
  });
  const app = await loaded(repo, id);
  const items = [];
  if (!app.sms_opt_out && offer.length) {
    items.push({ channel: "sms", to: app.mobile, body: offerSms(offer), applicationId: id, role: "defendant" });
  }
  if (!offer.length) {
    const carlos = phoneForAgent("carlos", env);
    items.push({
      channel: "sms",
      to: carlos,
      body: `No walkthrough times are open for ${app.full_name}. An agent needs a phone and a confirmed time before a slot can be offered.`,
      applicationId: id,
      role: "carlos",
    });
  }
  await deliver(repo, env, items, fetchFn, now);
  return loaded(repo, id);
}

async function sendPacket(repo, env, app, now, fetchFn) {
  const full = await loaded(repo, app.id);
  const links = await fileLinks(env, full.uploads, now);
  const text = packetText(full, full.references, links);
  const subject = `Self-post packet — ${full.full_name} — ${full.receipt_no || "no receipt"}`;
  const emails = [{ role: "carlos", to: env.CARLOS_EMAIL || "bailbondreleasecenter@gmail.com" }];
  const agentEmail = emailForAgent(full.booked_agent_id, env);
  if (agentEmail) emails.push({ role: full.booked_agent_id, to: agentEmail });
  const seen = new Set();
  const items = [];
  for (const e of emails) {
    const key = String(e.to).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ channel: "email", to: e.to, subject, body: text, applicationId: full.id, role: e.role });
  }
  await deliver(repo, env, items, fetchFn, now);
  await repo.updateApplication(full.id, { packet_sent_at: now.toISOString() });
}

export async function startApplication(repo, body, now = new Date()) {
  const v = validateIdentity(body, now);
  if (!v.ok) return fail(400, v.error);
  const id = newId();
  const iso = now.toISOString();
  await repo.insertApplication({
    id,
    created_at: iso,
    updated_at: iso,
    status: "intake",
    full_name: v.value.fullName,
    dob: v.value.dob,
    mobile: v.value.mobile,
    sms_consent: 1,
    consent_text: CONSENT_TEXT,
    consent_at: iso,
    sms_opt_out: 0,
    agent_flagged: 0,
    timeout_notified: 0,
    no_social: 0,
    booking_unlocked: 0,
    payment_status: "unpaid",
  });
  return { ok: true, application: await loaded(repo, id) };
}

export async function saveVehicle(repo, id, body, now = new Date()) {
  const app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  const v = validateVehicle(body);
  if (!v.ok) return fail(400, v.error);
  await repo.updateApplication(id, { vehicle_json: JSON.stringify(v.value), updated_at: now.toISOString() });
  return { ok: true, application: await loaded(repo, id) };
}

export async function saveEmployment(repo, id, body, now = new Date()) {
  const app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  const v = validateEmployment(body);
  if (!v.ok) return fail(400, v.error);
  await repo.updateApplication(id, { employment_json: JSON.stringify(v.value), updated_at: now.toISOString() });
  return { ok: true, application: await loaded(repo, id) };
}

export async function saveSocial(repo, id, body, now = new Date()) {
  const app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  const v = validateSocial(body);
  if (!v.ok) return fail(400, v.error);
  await repo.updateApplication(id, {
    social_json: JSON.stringify(v.value),
    no_social: v.value.noSocial ? 1 : 0,
    updated_at: now.toISOString(),
  });
  return { ok: true, application: await loaded(repo, id) };
}

export async function saveReferences(repo, id, body, now = new Date()) {
  const app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  const v = validateReferences(body.references || body, app.mobile);
  if (!v.ok) return fail(400, v.error);
  await repo.replaceReferences(id, v.value);
  await repo.updateApplication(id, { updated_at: now.toISOString() });
  return { ok: true, application: await loaded(repo, id) };
}

export async function chooseWarrant(repo, env, id, yes, now = new Date(), fetchFn = fetch) {
  const app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  if (!yes) {
    await repo.updateApplication(id, {
      warrant_opt_in: 0,
      warrant_status: "skipped",
      updated_at: now.toISOString(),
    });
    return { ok: true, warrant: { status: "skipped" }, application: await loaded(repo, id) };
  }
  const wait = warrantWaitMinutes(env);
  const deadline = new Date(now.getTime() + wait * 60 * 1000).toISOString();
  const taskId = newId();
  await repo.updateApplication(id, {
    warrant_opt_in: 1,
    warrant_status: "pending",
    warrant_deadline_at: deadline,
    updated_at: now.toISOString(),
  });
  await repo.insertWarrantTask({
    id: taskId,
    application_id: id,
    status: "open",
    created_at: now.toISOString(),
  });
  const { onDutyAgentId } = await import("./on-duty.js");
  const agentId = onDutyAgentId(now, env);
  const taskUrl = `${publicOrigin(env)}/self-post-agent?task=${taskId}`;
  await deliver(repo, env, [{
    channel: "sms",
    to: phoneForAgent(agentId, env),
    body: warrantAgentMessage({ fullName: app.full_name, dob: app.dob, taskUrl }),
    applicationId: id,
    role: agentId,
  }], fetchFn, now);
  return {
    ok: true,
    taskId,
    warrant: { status: "pending", deadline, message: KEEP_FILLING },
    application: await loaded(repo, id),
  };
}

export async function warrantView(repo, env, id, now = new Date(), fetchFn = fetch) {
  let app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  if (app.warrant_status === "pending" && app.warrant_deadline_at && now.toISOString() >= app.warrant_deadline_at) {
    const already = app.timeout_notified;
    await repo.updateApplication(id, {
      warrant_status: "timed_out",
      agent_flagged: 1,
      agent_flag_reason: "timeout",
      timeout_notified: 1,
      updated_at: now.toISOString(),
    });
    if (!already) {
      const { onDutyAgentId } = await import("./on-duty.js");
      const agentId = onDutyAgentId(now, env);
      await deliver(repo, env, [{
        channel: "sms",
        to: phoneForAgent(agentId, env),
        body: `Warrant check timed out for ${app.full_name}, DOB ${app.dob}. They can type a bond amount or leave it blank. You are flagged.`,
        applicationId: id,
        role: agentId,
      }], fetchFn, now);
    }
    app = await repo.getApplication(id);
  }
  return { ok: true, application: await loaded(repo, app.id) };
}

export async function resolveWarrant(repo, taskId, body, now = new Date()) {
  const task = await repo.getWarrantTask(taskId);
  if (!task || task.status !== "open") return fail(404, "That check is closed.");
  const app = await repo.getApplication(task.application_id);
  if (!app || app.warrant_status !== "pending") return fail(409, "That check is no longer waiting.");
  if (body.noMatch === true || body.noMatch === "1") {
    let issueDate = app.warrant_issue_date || null;
    if (body.warrantIssueDate) {
      const dated = parseWarrantDate(body.warrantIssueDate, now);
      if (!dated.ok) return fail(400, dated.error, "bad_warrant_date");
      issueDate = dated.value;
    }
    await repo.updateApplication(app.id, {
      warrant_status: "no_match",
      agent_flagged: 1,
      agent_flag_reason: "no_match",
      warrant_issue_date: issueDate,
      cosigner_flag: warrantAgeRule(issueDate, now).flag || null,
      updated_at: now.toISOString(),
    });
    await repo.updateWarrantTask(taskId, { status: "no_match", resolved_at: now.toISOString() });
    return { ok: true, application: await loaded(repo, app.id) };
  }
  const caseNumber = String(body.caseNumber || "").trim().slice(0, 40);
  const charge = String(body.charge || "").trim().slice(0, 200);
  const cents = dollarsToCents(body.bondAmount);
  if (!caseNumber || !charge || cents == null) {
    return fail(400, "Enter the case number, the charge, and the bond amount, or mark no match.");
  }
  const quote = quotePremium(cents);
  if (!quote.ok) return fail(400, quote.error, quote.code);
  let issueDate = app.warrant_issue_date || null;
  if (body.warrantIssueDate) {
    const dated = parseWarrantDate(body.warrantIssueDate, now);
    if (!dated.ok) return fail(400, dated.error, "bad_warrant_date");
    issueDate = dated.value;
  }
  await repo.updateApplication(app.id, {
    warrant_status: "matched",
    case_number: caseNumber,
    charge,
    warrant_issue_date: issueDate,
    cosigner_flag: warrantAgeRule(issueDate, now).flag || null,
    bond_amount_cents: quote.bondCents,
    premium_cents: quote.premiumCents,
    bond_source: "agent",
    agent_flagged: 0,
    agent_flag_reason: null,
    updated_at: now.toISOString(),
  });
  await repo.updateWarrantTask(taskId, { status: "matched", resolved_at: now.toISOString() });
  return { ok: true, application: await loaded(repo, app.id), quote };
}

export async function setBond(repo, id, bondAmount, now = new Date()) {
  const app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  if (!app.warrant_status || app.warrant_status === "pending") {
    return fail(409, "The warrant check is still open. Keep filling out the form.");
  }
  if (app.warrant_status === "matched" && app.bond_source === "agent") {
    return fail(409, "A licensed agent already confirmed the bond amount.");
  }
  if (bondAmount == null || String(bondAmount).trim() === "") {
    const flag = app.warrant_status === "timed_out" || app.warrant_status === "no_match";
    await repo.updateApplication(id, {
      bond_amount_cents: null,
      premium_cents: null,
      bond_source: "blank",
      agent_flagged: flag ? 1 : (app.agent_flagged ? 1 : 0),
      agent_flag_reason: flag ? (app.agent_flag_reason || "blank_amount") : app.agent_flag_reason,
      updated_at: now.toISOString(),
    });
    return { ok: true, premiumCents: null, application: await loaded(repo, id) };
  }
  const cents = dollarsToCents(bondAmount);
  const quote = quotePremium(cents == null ? NaN : cents);
  if (!quote.ok) return fail(400, quote.error, quote.code);
  await repo.updateApplication(id, {
    bond_amount_cents: quote.bondCents,
    premium_cents: quote.premiumCents,
    bond_source: "defendant",
    updated_at: now.toISOString(),
  });
  return { ok: true, ...quote, application: await loaded(repo, id) };
}

export async function addUpload(repo, bucket, id, file, now = new Date()) {
  const app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  const bytes = file.bytes;
  const check = validateUpload({ kind: file.kind, type: file.type, size: bytes.byteLength, bytes });
  if (!check.ok) return fail(400, check.error);
  if (!bucket || typeof bucket.put !== "function") return fail(503, "File storage is not configured.", "R2_UNBOUND");
  const key = `self-post/${id}/${file.kind}/${newId()}`;
  await bucket.put(key, bytes, { httpMetadata: { contentType: check.contentType } });
  await repo.insertUpload({
    id: newId(),
    application_id: id,
    kind: file.kind,
    r2_key: key,
    content_type: check.contentType,
    byte_size: bytes.byteLength,
    profile_name: file.profileName || null,
    profile_url: file.profileUrl || null,
    created_at: now.toISOString(),
  });
  return { ok: true, kind: file.kind, application: await loaded(repo, id) };
}

function notReady(app) {
  const missing = missingPieces(app, app.uploads);
  if (!missing.length) return null;
  return fail(400, "Finish the form before payment.", "incomplete");
}

function blockedByCosigner(app, now) {
  const gate = coSignerGate(app, now);
  if (!gate) return null;
  return fail(gate.status, gate.error, gate.code);
}

async function storeWarrantDate(repo, id, warrantIssueDate, now) {
  const parsed = parseWarrantDate(warrantIssueDate, now);
  if (!parsed.ok) return fail(400, parsed.error, "bad_warrant_date");
  const flag = warrantAgeRule(parsed.value, now).flag || null;
  await repo.updateApplication(id, {
    warrant_issue_date: parsed.value,
    cosigner_flag: flag,
    updated_at: now.toISOString(),
  });
  return { ok: true, application: await loaded(repo, id) };
}

export async function setWarrantDate(repo, id, warrantIssueDate, now = new Date()) {
  const app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  return storeWarrantDate(repo, id, warrantIssueDate, now);
}

export async function saveCosigner(repo, id, body, now = new Date()) {
  const app = await repo.getApplication(id);
  if (!app) return fail(404, "Not found");
  const name = String(body.name || "").trim().replace(/\s+/g, " ");
  const signatureName = String(body.signatureName || "").trim().replace(/\s+/g, " ");
  const relationship = String(body.relationship || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const mobile = toE164(body.mobile);
  const attested = body.attested === true || body.attested === "1" || body.attested === 1 || body.attested === "yes";
  if (name.split(" ").length < 2) return fail(400, "Enter the co-signer's first and last name.");
  if (!mobile) return fail(400, "Enter the co-signer's mobile number.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return fail(400, "Enter the co-signer's email.");
  if (relationship.length < 2) return fail(400, "Enter how the co-signer knows the defendant.");
  if (signatureName.split(" ").length < 2) return fail(400, "The co-signer needs to type their full name.");
  if (!attested) return fail(400, "The co-signer needs to confirm the attestation.");
  await repo.updateApplication(id, {
    cosigner_name: name,
    cosigner_mobile: mobile,
    cosigner_email: email,
    cosigner_relationship: relationship.slice(0, 40),
    cosigner_signature_name: signatureName,
    cosigner_attested: 1,
    cosigner_signed_at: now.toISOString(),
    cosigner_flag: warrantAgeRule(app.warrant_issue_date, now).flag || null,
    updated_at: now.toISOString(),
  });
  const saved = await loaded(repo, id);
  if (!cosignerComplete(saved)) return fail(500, "The co-signer record did not save.");
  return { ok: true, application: saved, attestation: COSIGNER_ATTESTATION };
}

export async function beginClover(repo, env, id, now = new Date(), fetchFn = fetch) {
  const app = await loaded(repo, id);
  if (!app) return fail(404, "Not found");
  const gap = notReady(app);
  if (gap) return { ...gap, missing: missingPieces(app, app.uploads) };
  const cosigner = blockedByCosigner(app, now);
  if (cosigner) return cosigner;
  const receipt = await ensureReceipt(repo, app);
  if (app.clover_checkout_url && app.payment_status === "clover_pending") {
    return { ok: true, testMode: !canChargeClover(env), url: app.clover_checkout_url, receiptNo: receipt, amountCents: app.premium_cents, surchargeCents: 0 };
  }
  await repo.updateApplication(id, {
    pay_method: "clover",
    payment_status: "clover_pending",
    receipt_no: receipt,
    updated_at: now.toISOString(),
  });
  if (!canChargeClover(env)) {
    await deliver(repo, env, [{
      channel: "clover",
      to: "clover",
      body: `Suppressed checkout for ${app.premium_cents} cents, receipt ${receipt}. No surcharge.`,
      applicationId: id,
      reason: "test_mode",
    }], fetchFn, now);
    return {
      ok: true,
      testMode: true,
      charged: false,
      url: null,
      receiptNo: receipt,
      amountCents: app.premium_cents,
      surchargeCents: 0,
      rateCopy: RATE_COPY,
      message: "Test mode: no card was charged.",
    };
  }
  try {
    const created = await createCloverCheckout(env, fetchFn, {
      fullName: app.full_name,
      mobile: app.mobile,
      premiumCents: app.premium_cents,
      receiptNo: receipt,
    });
    await repo.updateApplication(id, {
      clover_checkout_id: created.checkoutId,
      clover_checkout_url: created.url,
    });
    return {
      ok: true,
      testMode: false,
      charged: false,
      url: created.url,
      receiptNo: receipt,
      amountCents: app.premium_cents,
      surchargeCents: 0,
      rateCopy: RATE_COPY,
    };
  } catch (err) {
    return fail(502, String(err.message || err));
  }
}

export async function markCloverPaid(repo, env, app, now, fetchFn) {
  if (app.payment_status === "clover_paid" && app.booking_unlocked) return loaded(repo, app.id);
  await repo.updateApplication(app.id, {
    payment_status: "clover_paid",
    pay_method: "clover",
    booking_unlocked: 1,
    updated_at: now.toISOString(),
  });
  return offerAndText(repo, env, app.id, now, fetchFn);
}

export async function applyCloverPayment(repo, env, payment, now = new Date(), fetchFn = fetch) {
  let receipt = findReceipt(payment);
  const orderId = payment && payment.order && (payment.order.id || payment.order);
  if (!receipt && orderId) {
    try {
      receipt = findReceipt(await fetchCloverOrder(env, fetchFn, orderId));
    } catch {
      receipt = "";
    }
  }
  if (!receipt) return { ok: true, result: "NO_RECEIPT" };
  const app = await repo.findByReceipt(receipt);
  if (!app) return { ok: true, result: "UNKNOWN_RECEIPT" };
  const amount = Number(payment.amount);
  if (Number.isFinite(amount) && amount !== app.premium_cents) return { ok: true, result: "AMOUNT_MISMATCH" };
  if (payment.result && String(payment.result).toUpperCase() !== "SUCCESS") return { ok: true, result: "NOT_SUCCESS" };
  await markCloverPaid(repo, env, app, now, fetchFn);
  return { ok: true, result: "PAID", applicationId: app.id };
}

export async function beginZelle(repo, env, id, now = new Date()) {
  const app = await loaded(repo, id);
  if (!app) return fail(404, "Not found");
  const gap = notReady(app);
  if (gap) return { ...gap, missing: missingPieces(app, app.uploads) };
  const cosigner = blockedByCosigner(app, now);
  if (cosigner) return cosigner;
  const receipt = await ensureReceipt(repo, app);
  const code = app.zelle_code || zelleCodeFor(app.id);
  await repo.updateApplication(id, {
    pay_method: "zelle",
    payment_status: "zelle_waiting",
    receipt_no: receipt,
    zelle_code: code,
    booking_unlocked: 0,
    updated_at: now.toISOString(),
  });
  const fresh = await loaded(repo, id);
  return { ok: true, receiptNo: receipt, instructions: zelleInstructions(env, fresh), application: fresh };
}

export async function ingestZelleMail(repo, env, mail, now = new Date(), fetchFn = fetch) {
  if (mail.gmailId && await repo.hasZelleGmailId(mail.gmailId)) return { ok: true, result: "DUPLICATE" };
  const alert = parseZelleAlert(mail, env);
  const waiting = await repo.listByPaymentStatus("zelle_waiting");
  const match = alert.ok ? matchZellePayment(alert, waiting) : { result: alert.reason, applicationId: null };
  const eventId = newId();
  await repo.insertZelleEvent({
    id: eventId,
    gmail_id: mail.gmailId || null,
    received_at: now.toISOString(),
    amount_cents: alert.ok ? alert.amountCents : null,
    sender_name: alert.senderName || null,
    memo: alert.memo || null,
    raw_subject: mail.subject || "",
    matched_application_id: match.applicationId,
    match_result: match.result,
  });
  if (match.result !== "MATCHED") return { ok: true, result: match.result, candidates: match.candidates || [] };
  const app = await repo.getApplication(match.applicationId);
  await repo.updateApplication(app.id, { payment_status: "zelle_matched", updated_at: now.toISOString() });
  const token = newId() + newId();
  await repo.insertApproval({
    token,
    application_id: app.id,
    status: "pending",
    created_at: now.toISOString(),
  });
  const approveUrl = `${publicOrigin(env)}/api/self-post/approve?token=${token}`;
  const staff = `Zelle payment to approve: ${app.full_name}, ${app.premium_cents} cents, code ${app.zelle_code}. Approve: ${approveUrl} Booking stays locked until you approve.`;
  const items = [];
  if (!app.sms_opt_out) {
    items.push({ channel: "sms", to: app.mobile, body: zelleReceivedText(app.premium_cents), applicationId: app.id, role: "defendant" });
  }
  items.push({ channel: "sms", to: phoneForAgent("carlos", env), body: staff, applicationId: app.id, role: "carlos" });
  items.push({
    channel: "email",
    to: env.CARLOS_EMAIL || "bailbondreleasecenter@gmail.com",
    subject: `Approve Zelle — ${app.full_name}`,
    body: staff,
    applicationId: app.id,
    role: "carlos",
  });
  await deliver(repo, env, items, fetchFn, now);
  return { ok: true, result: "MATCHED", applicationId: app.id, approvalToken: token };
}

export async function decideApproval(repo, env, token, approve, now = new Date(), fetchFn = fetch) {
  const row = await repo.getApproval(token);
  if (!row || row.status !== "pending") return fail(404, "That approval link is closed.");
  const app = await repo.getApplication(row.application_id);
  if (!app) return fail(404, "Not found");
  if (!approve) {
    await repo.updateApproval(token, { status: "declined", decided_at: now.toISOString() });
    await repo.updateApplication(app.id, { payment_status: "zelle_declined", booking_unlocked: 0, updated_at: now.toISOString() });
    if (!app.sms_opt_out) {
      await deliver(repo, env, [{
        channel: "sms",
        to: app.mobile,
        body: "Bail Bond Release Center could not confirm that Zelle payment. Call (561) 833-4388. Reply STOP to cancel.",
        applicationId: app.id,
      }], fetchFn, now);
    }
    return { ok: true, approved: false };
  }
  await repo.updateApproval(token, { status: "approved", decided_at: now.toISOString() });
  await repo.updateApplication(app.id, {
    payment_status: "zelle_approved",
    booking_unlocked: 1,
    updated_at: now.toISOString(),
  });
  if (!app.sms_opt_out) {
    await deliver(repo, env, [{
      channel: "sms",
      to: app.mobile,
      body: paymentApprovedText(),
      applicationId: app.id,
    }], fetchFn, now);
  }
  await offerAndText(repo, env, app.id, now, fetchFn);
  return { ok: true, approved: true, application: await loaded(repo, app.id) };
}

export async function bookFromText(repo, env, id, text, now = new Date(), fetchFn = fetch) {
  const app = await loaded(repo, id);
  if (!app) return fail(404, "Not found");
  if (app.sms_opt_out) return fail(403, "Texts are stopped for this number.");
  if (!app.booking_unlocked) return fail(409, "Booking opens after the payment is confirmed.");
  const cosigner = blockedByCosigner(app, now);
  if (cosigner) return cosigner;
  if (app.booked_slot) return fail(409, "A time is already booked.");
  const picked = bookFromOffer(app.offer || [], text);
  if (!picked.ok) return fail(400, "Reply with one of the numbers we offered.");
  if (slotPassed(picked.slot, now, 0)) return fail(409, "That time has already passed.");
  try {
    await repo.insertBooking({
      id: newId(),
      application_id: id,
      slot_key: picked.slot.key,
      agent_id: picked.slot.agentId,
      service_date: picked.slot.date,
      start_minute: picked.slot.startMinute,
      created_at: now.toISOString(),
    });
  } catch (err) {
    if (err instanceof SlotTaken || err.name === "SlotTaken") {
      await offerAndText(repo, env, id, now, fetchFn);
      return fail(409, "That time was just taken. Here is a new list.");
    }
    throw err;
  }
  await repo.updateApplication(id, {
    booked_slot_json: JSON.stringify(picked.slot),
    booked_agent_id: picked.slot.agentId,
    status: "booked",
    updated_at: now.toISOString(),
  });
  const fresh = await loaded(repo, id);
  const whenLabel = `${formatStart(picked.slot.startMinute)} ET`;
  const body = confirmationText({
    whenLabel,
    mapsUrl: env.JAIL_MAPS_URL || "",
    photoUrl: env.JAIL_PHOTO_URL || "",
  });
  const items = [];
  if (!fresh.sms_opt_out) items.push({ channel: "sms", to: fresh.mobile, body, applicationId: id, role: "defendant" });
  for (const person of staffTargets(env, picked.slot.agentId)) {
    items.push({ channel: "sms", to: person.to, body: bookedStaffText(fresh, now), applicationId: id, role: person.role });
  }
  await deliver(repo, env, items, fetchFn, now);
  await sendPacket(repo, env, fresh, now, fetchFn);
  return { ok: true, confirmation: body, directions: DIRECTIONS, booked: picked.slot, application: await loaded(repo, id) };
}

export async function markArrived(repo, env, id, now = new Date(), fetchFn = fetch) {
  const app = await loaded(repo, id);
  if (!app) return fail(404, "Not found");
  if (!app.booked_slot) return fail(409, "Book a time before you tell us you have arrived.");
  if (!app.arrival_at) {
    await repo.updateApplication(id, { arrival_at: now.toISOString(), status: "arrived", updated_at: now.toISOString() });
    const fresh = await loaded(repo, id);
    const items = staffTargets(env, fresh.booked_agent_id).map((person) => ({
      channel: "sms",
      to: person.to,
      body: arrivalText(fresh, now),
      applicationId: id,
      role: person.role,
    }));
    await deliver(repo, env, items, fetchFn, now);
  }
  return { ok: true, application: await loaded(repo, id) };
}

export async function handleInboundSms(repo, env, { from, text }, now = new Date(), fetchFn = fetch) {
  const { toE164 } = await import("./phones.js");
  const mobile = toE164(from);
  if (!mobile) return { ok: true, result: "BAD_FROM" };
  const app = await repo.findLatestByMobile(mobile);
  if (!app) return { ok: true, result: "NO_APPLICATION" };
  const { parseSmsReply } = await import("./sms.js");
  const parsed = parseSmsReply(text);
  if (parsed.type === "stop") {
    await repo.updateApplication(app.id, { sms_opt_out: 1, updated_at: now.toISOString() });
    await deliver(repo, env, [{ channel: "sms", to: mobile, body: stopText(), applicationId: app.id }], fetchFn, now);
    return { ok: true, result: "STOPPED" };
  }
  if (parsed.type === "help") {
    await deliver(repo, env, [{ channel: "sms", to: mobile, body: helpText(), applicationId: app.id }], fetchFn, now);
    return { ok: true, result: "HELP" };
  }
  if (parsed.type === "arrived") {
    const r = await markArrived(repo, env, app.id, now, fetchFn);
    return { ok: true, result: r.ok ? "ARRIVED" : "ARRIVED_REJECTED", error: r.error };
  }
  if (parsed.type === "slot") {
    const r = await bookFromText(repo, env, app.id, text, now, fetchFn);
    return { ok: r.ok, result: r.ok ? "BOOKED" : "BOOK_REJECTED", error: r.error, status: r.status };
  }
  if (app.offer && app.offer.length && app.booking_unlocked && !app.booked_slot) {
    await deliver(repo, env, [{ channel: "sms", to: mobile, body: offerSms(app.offer), applicationId: app.id }], fetchFn, now);
    return { ok: true, result: "REPEATED_OPTIONS" };
  }
  await deliver(repo, env, [{ channel: "sms", to: mobile, body: helpText(), applicationId: app.id }], fetchFn, now);
  return { ok: true, result: "UNKNOWN" };
}

export async function sendDueReminders(repo, env, now = new Date(), fetchFn = fetch) {
  if (!inReminderWindow(now)) return { sent: 0 };
  const bookings = await repo.listBookings();
  let sent = 0;
  for (const b of bookings) {
    if (!isDayBefore(b.service_date, now)) continue;
    const app = await repo.getApplication(b.application_id);
    if (!app || app.reminder_sent_at || app.arrival_at || app.sms_opt_out) continue;
    const body = reminderText({
      whenLabel: `${formatStart(b.start_minute)} ET`,
      mapsUrl: env.JAIL_MAPS_URL || "",
      photoUrl: env.JAIL_PHOTO_URL || "",
    });
    await deliver(repo, env, [{ channel: "sms", to: app.mobile, body, applicationId: app.id, role: "defendant" }], fetchFn, now);
    await repo.updateApplication(app.id, { reminder_sent_at: now.toISOString() });
    sent += 1;
  }
  return { sent };
}

export async function purgeExpired(repo, env, bucket, now = new Date()) {
  const days = retentionDays(env);
  const cutoff = new Date(now.getTime() - days * 86400000).toISOString();
  const today = etParts(now).date;
  const old = await repo.applicationsOlderThan(cutoff);
  let purged = 0;
  for (const app of old) {
    if (app.booked_slot && app.booked_slot.date >= today) continue;
    const ups = await repo.listUploads(app.id);
    if (bucket && typeof bucket.delete === "function") {
      let failed = false;
      for (const u of ups) {
        try { await bucket.delete(u.r2_key); } catch { failed = true; }
      }
      if (failed) continue;
    }
    await repo.deleteApplication(app.id);
    purged += 1;
  }
  return { purged, retentionDays: days };
}

export async function addExtraSlot(repo, body) {
  const { agentById } = await import("./roster.js");
  const agentId = String(body.agentId || "");
  const agent = agentById(agentId);
  if (!agent || agent.builtinTimes) return fail(400, "That agent's window is not edited here. Louis's window is fixed.");
  const weekday = Number(body.weekday);
  const startMinute = Number(body.startMinute);
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return fail(400, "Weekday must be 0-6.");
  if (!Number.isInteger(startMinute) || startMinute < 0 || startMinute > 1439) return fail(400, "Start minute is not valid.");
  const confirmed = body.confirmed === true || body.confirmed === 1 || body.confirmed === "1";
  await repo.insertSlot({
    id: newId(),
    agentId,
    agentName: agent.name,
    weekday,
    startMinute,
    confirmed,
  });
  return { ok: true };
}

export async function runScheduled(repo, env, bucket, now = new Date(), fetchFn = fetch) {
  const reminders = await sendDueReminders(repo, env, now, fetchFn);
  const tasks = await repo.listOpenWarrantTasks();
  for (const task of tasks) await warrantView(repo, env, task.application_id, now, fetchFn);
  const retention = await purgeExpired(repo, env, bucket, now);
  let zelle = { skipped: "flag_off_or_no_mailbox" };
  const { flowEnabled } = await import("./flags.js");
  if (flowEnabled(env)) {
    zelle = await pollZelleMailbox(env, fetchFn, (mail) => ingestZelleMail(repo, env, mail, now, fetchFn));
  }
  return { reminders, retention, zelle };
}

export function present(app, env) {
  if (!app) return null;
  const testMode = !liveApproved(env);
  const instructions = app.zelle_code ? zelleInstructions(env, app) : null;
  return {
    id: app.id,
    status: app.status,
    fullName: app.full_name,
    dob: app.dob,
    mobile: app.mobile,
    smsOptOut: !!app.sms_opt_out,
    warrant: {
      status: app.warrant_status,
      deadline: app.warrant_deadline_at,
      issueDate: app.warrant_issue_date || null,
      agentFlagged: !!app.agent_flagged,
      flagReason: app.agent_flag_reason || null,
      caseNumber: app.case_number || null,
      charge: app.charge || null,
      message: app.warrant_status === "pending" ? KEEP_FILLING : "",
      coSigner: (() => {
        const rule = warrantAgeRule(app.warrant_issue_date);
        return {
          status: rule.status,
          required: rule.status === "required",
          unknown: rule.status === "unknown",
          complete: cosignerComplete(app),
          message: rule.status === "required" ? rule.message : "",
          flag: rule.flag || "",
          indemnitorUrl: "/indemnitor",
        };
      })(),
    },
    cosigner: app.cosigner_name ? {
      name: app.cosigner_name,
      mobile: app.cosigner_mobile,
      email: app.cosigner_email,
      relationship: app.cosigner_relationship,
      signatureName: app.cosigner_signature_name,
      signedAt: app.cosigner_signed_at,
    } : null,
    bond: {
      amountCents: app.bond_amount_cents,
      premiumCents: app.premium_cents,
      source: app.bond_source || null,
      rateCopy: RATE_COPY,
      cardSurchargeCents: 0,
    },
    vehicle: app.vehicle,
    employment: app.employment,
    social: app.social,
    noSocial: !!app.no_social,
    references: (app.references || []).map((r) => ({
      slot: r.slot, name: r.name, relationship: r.relationship, mobile: r.mobile, address: r.address,
    })),
    uploads: (app.uploads || []).map((u) => ({
      id: u.id, kind: u.kind, profileName: u.profile_name || null, profileUrl: u.profile_url || null,
    })),
    payment: {
      method: app.pay_method,
      status: app.payment_status,
      receiptNo: app.receipt_no,
      bookingUnlocked: !!app.booking_unlocked,
      testMode,
      zelle: instructions,
    },
    offer: app.offer || null,
    booked: app.booked_slot || null,
    directions: app.booked_slot ? DIRECTIONS : null,
    missing: missingPieces(app, app.uploads),
    testMode,
  };
}

export { RATE_COPY, DIRECTIONS, KEEP_FILLING };
