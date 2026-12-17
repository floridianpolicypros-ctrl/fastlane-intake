/* ============================================================
   ONE BOND RECORD  —  /api/bond
   ------------------------------------------------------------
   WHY THIS EXISTS (Summer Zawistowski-Lim, Dec 2026)

   The co-signer form and the defendant form knew nothing about each
   other. Mariusz Piascik signed the co-signer packet on Dec 6 with
   the defendant's short name only. Summer filled in /defendant on
   Dec 13 and was sent her application and nothing else: no Sun
   Surety page for the defendant was ever generated, so she never
   signed one, nobody told her what was still missing, and nothing
   tied her file to his.

   What this does, after either form is submitted:
     A. finds or creates ONE bond record for the defendant, matched on
        name plus DOB or case/booking number, and merges the second
        form into the first;
     B. for the defendant, sends the Sun Surety defendant pages
        (acknowledgment + Bail Bond Agreement) through BoldSign,
        pre-filled from the bond record;
     D. emails (and, with consent, texts through Allo) the applicant a
        plain list of what is still missing, with links;
     F. emails the agency an FYI of what was sent and what is missing;
     H. flags reference phone numbers that match, or are one digit off,
        the applicant's own, the employer's, or the other party's;
     E. 24 hours later, reminds once if their paperwork is still
        unsigned (action "remind", run by the site middleware).

   It never marks a bond ready to post. That stays in esign-hook's
   readyCheck, which needs a confirmed payment against the receipt.

   FAIL SAFE: a missing secret (ALLO_API_KEY, RESEND_API_KEY,
   BOLDSIGN_KEY) skips that channel and logs it. Nothing here may
   break an intake: the forms call this after their own email has
   gone out, and every step is wrapped.

   POST { action:"intake", party:"defendant"|"indemnitor", person, bond, ... }
   POST { action:"signed", documentId }      (from esign-hook)
   GET  ?action=remind                       (from _middleware, throttled)
   ============================================================ */

const OFFICE = "(561) 833-4388";
const ZELLE = "561-531-8622";
const SITE = "https://www.24hourbailbondsnearme.com";
const ALLO_FROM = "+15618780233";
const REMIND_AFTER_MS = 24 * 60 * 60 * 1000;
const MATCH_WINDOW_MS = 45 * 24 * 60 * 60 * 1000;

export async function onRequestPost(context) {
  const { request, env } = context;
  let b; try { b = await request.json(); } catch { return j({ ok: false, error: "Bad JSON" }, 400); }
  if (!env.DB) return j({ ok: false, error: "Database unavailable" }, 503);
  const action = String(b.action || "");
  const origin = new URL(request.url).origin;

  if (action === "intake") {
    const party = b.party === "defendant" ? "defendant" : (b.party === "indemnitor" ? "indemnitor" : "");
    if (!party) return j({ ok: false, error: "party must be defendant or indemnitor" }, 400);
    const person = clean(b.person || {});
    await protectSsn(env, person);
    const bond = clean(b.bond || {});
    if (!bond.defName) return j({ ok: false, error: "defendant name is required" }, 400);
    try {
      await ensure(env);
      const rec = await linkBond(env, party, bond, person, b);
      const partyId = await addParty(env, rec.id, party, person, b);
      context.waitUntil(afterIntake(env, origin, rec.id, partyId, party).catch(e => note(env, rec.id, "afterIntake failed: " + e.message)));
      return j({ ok: true, bondId: rec.id, linked: rec.linked });
    } catch (e) {
      return j({ ok: false, error: String(e && e.message || e) }, 500);
    }
  }

  if (action === "signed") {
    const id = String(b.documentId || "").trim();
    if (!id) return j({ ok: false, error: "documentId is required" }, 400);
    try {
      await ensure(env);
      const now = Date.now();
      const a = await env.DB.prepare("UPDATE bond_parties SET pages_signed_at=COALESCE(pages_signed_at,?) WHERE pages_doc_id=?").bind(now, id).run();
      const c = await env.DB.prepare("UPDATE bond_parties SET app_signed_at=COALESCE(app_signed_at,?) WHERE app_doc_id=?").bind(now, id).run();
      return j({ ok: true, updated: (a.meta && a.meta.changes || 0) + (c.meta && c.meta.changes || 0) });
    } catch (e) { return j({ ok: false, error: String(e.message || e) }, 500); }
  }

  if (action === "remind") return j(await remindSweep(env, origin));
  return j({ ok: false, error: "Unknown action" }, 400);
}

/* Open like /api/overdue: takes no input, returns no client data, each file
   is reminded at most once (claimed by a conditional UPDATE). */
export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  if (url.searchParams.get("action") !== "remind") return j({ ok: true, endpoint: "bond" });
  if (!env.DB) return j({ ok: false, error: "Database unavailable" }, 503);
  return j(await remindSweep(env, url.origin));
}

/* ---------------- storage ---------------- */

async function ensure(env) {
  await env.DB.batch([
    env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS bond_links (id TEXT PRIMARY KEY, def_name TEXT, def_first TEXT, def_last TEXT, " +
      "def_dob TEXT, case_no TEXT, booking TEXT, bond TEXT, court TEXT, county TEXT, charges TEXT, next_court TEXT, " +
      "power_no TEXT, receipt_no TEXT, jail TEXT, risk TEXT, log TEXT, created_at INTEGER, updated_at INTEGER)"),
    env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS bond_parties (id INTEGER PRIMARY KEY AUTOINCREMENT, bond_id TEXT, party TEXT, " +
      "name TEXT, email TEXT, email_verified INTEGER DEFAULT 0, phone TEXT, sms_ok INTEGER DEFAULT 0, store_id TEXT, " +
      "receipt_no TEXT, app_doc_id TEXT, app_signed_at INTEGER, pages_doc_id TEXT, pages_link TEXT, pages_sent_at INTEGER, " +
      "pages_signed_at INTEGER, notified_at INTEGER, reminded_at INTEGER DEFAULT 0, flags TEXT, data TEXT, created_at INTEGER)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS bond_meta (k TEXT PRIMARY KEY, v TEXT)")
  ]);
}

async function note(env, bondId, msg) {
  try {
    console.log("[bond " + bondId + "] " + msg);
    await env.DB.prepare("UPDATE bond_links SET log=COALESCE(log,'')||? WHERE id=?")
      .bind(new Date().toISOString() + " " + msg + "\n", bondId).run();
  } catch (_) {}
}

/* ---------------- A. matching ---------------- */

function tokens(name) {
  return String(name || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z\s-]/g, " ").split(/[\s-]+/).filter(t => t.length > 1);
}
const digits = v => String(v || "").replace(/\D/g, "");
const caseKey = v => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

/* Same person if the first names agree and the shorter name's last name is
   one of the longer name's names ("Summer Zawistowski" vs "Summer Joy
   Zawistowski-Lim"), and nothing hard contradicts it: a different DOB or a
   different case/booking number when both sides have one. */
export function sameDefendant(a, b) {
  const ta = tokens(a.name), tb = tokens(b.name);
  if (!ta.length || !tb.length) return false;
  if (ta[0] !== tb[0]) return false;
  const [s, l] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  if (s.length > 1 && l.indexOf(s[s.length - 1]) < 0) return false;
  if (s.length === 1 && !(a.dob && b.dob && a.dob === b.dob)) return false;
  if (a.dob && b.dob && a.dob !== b.dob) return false;
  const ca = caseKey(a.caseNo), cb = caseKey(b.caseNo);
  if (ca && cb && ca !== cb) return false;
  return true;
}

async function linkBond(env, party, bond, person, b) {
  const now = Date.now();
  const me = { name: bond.defName, dob: bond.dob || (party === "defendant" ? person.dob : ""), caseNo: bond.caseNo || bond.booking };
  const rows = (await env.DB.prepare("SELECT * FROM bond_links WHERE created_at > ? ORDER BY created_at DESC LIMIT 200")
    .bind(now - MATCH_WINDOW_MS).all()).results || [];
  let hit = null;
  for (const r of rows) {
    if (sameDefendant(me, { name: r.def_name, dob: r.def_dob, caseNo: r.case_no || r.booking })) { hit = r; break; }
  }
  const risk = bond.risk ? JSON.stringify(bond.risk) : "";
  if (!hit) {
    const id = "B" + now.toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
    await env.DB.prepare(
      "INSERT INTO bond_links (id,def_name,def_first,def_last,def_dob,case_no,booking,bond,court,county,charges,next_court,power_no,receipt_no,jail,risk,log,created_at,updated_at) " +
      "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    ).bind(id, bond.defName, tokens(bond.defName)[0] || "", tokens(bond.defName).slice(-1)[0] || "", me.dob || "",
      bond.caseNo || "", bond.booking || "", bond.bond || "", bond.court || "", bond.county || "", bond.charges || "",
      bond.nextCourt || "", bond.powerNo || "", party === "indemnitor" ? (b.receiptNo || "") : "", bond.jail || "", risk, "",
      now, now).run();
    return { id, linked: false };
  }
  /* Merge. The defendant's own entry of her name is her legal name, so it
     wins; everything else only fills a blank, so a later form can add to the
     file but never quietly overwrite what the first one said. */
  const fill = (col, v) => (v && !hit[col]) ? v : hit[col];
  const name = party === "defendant" ? bond.defName : hit.def_name;
  await env.DB.prepare(
    "UPDATE bond_links SET def_name=?,def_first=?,def_last=?,def_dob=?,case_no=?,booking=?,bond=?,court=?,county=?,charges=?," +
    "next_court=?,power_no=?,receipt_no=?,jail=?,risk=?,updated_at=? WHERE id=?"
  ).bind(name, tokens(name)[0] || "", tokens(name).slice(-1)[0] || "", fill("def_dob", me.dob),
    fill("case_no", bond.caseNo), fill("booking", bond.booking), fill("bond", bond.bond),
    fill("court", bond.court), fill("county", bond.county), fill("charges", bond.charges),
    fill("next_court", bond.nextCourt), fill("power_no", bond.powerNo),
    fill("receipt_no", party === "indemnitor" ? b.receiptNo : ""), fill("jail", bond.jail), fill("risk", risk),
    now, hit.id).run();
  await note(env, hit.id, party + " form linked (" + bond.defName + ")");
  return { id: hit.id, linked: true };
}

async function addParty(env, bondId, party, person, b) {
  const r = await env.DB.prepare(
    "INSERT INTO bond_parties (bond_id,party,name,email,email_verified,phone,sms_ok,store_id,receipt_no,app_doc_id,data,created_at) " +
    "VALUES (?,?,?,?,?,?,?,?,?,?,?,?)"
  ).bind(bondId, party, person.name || "", String(person.email || "").toLowerCase(), person.emailVerified ? 1 : 0,
    digits(person.phone), person.smsCase ? 1 : 0, String(b.storeId || ""), String(b.receiptNo || ""),
    String(b.applicationDocId || ""), JSON.stringify(person).slice(0, 60000), Date.now()).run();
  return r.meta && r.meta.last_row_id;
}

async function load(env, bondId) {
  const bond = await env.DB.prepare("SELECT * FROM bond_links WHERE id=?").bind(bondId).first();
  const parties = ((await env.DB.prepare("SELECT * FROM bond_parties WHERE bond_id=? ORDER BY id").bind(bondId).all()).results || [])
    .map(p => Object.assign(p, { person: safeJson(p.data) }));
  return { bond, parties };
}

/* ---------------- SSN (V9 item 6 as changed by V13, Carlos Dec 16 2026) ----
   The full SSN prints ONLY on the signed Sun Surety application, sent
   straight from the page to BoldSign. Nothing is encrypted and there is no
   SSN_ENC_KEY: D1, every email, SMS, sheet, log and FYI keep the last 4 only.
   The full number is dropped here, never stored. */
const last4 = d => d.length >= 4 ? "XXX-XX-" + d.slice(-4) : "";
async function protectSsn(env, person) {
  for (const [full, masked] of [["ssnFull", "ssn"], ["spouseSsnFull", "spouseSsn"]]) {
    const d = digits(person[full] || (person.form && person.form[full === "ssnFull" ? "ssn" : "spouseSsn4"]) || "");
    delete person[full];
    if (person.form) { delete person.form.ssn; delete person.form.spouseSsn4; }
    if (d) person[masked] = last4(d);
  }
}

/* ---------------- co-signers on the agreement (V9 item 5) ----------------
   Used by /api/esign before an indemnitor packet goes out: which place this
   co-signer takes on the Bail Bond Agreement (1-3) and every co-signer name
   for the "Indemnitor(s)" header. Server side only, never a public lookup. */
export async function coSignersFor(env, bond, signerName) {
  try {
    await ensure(env);
    const me = { name: bond.defName, dob: bond.dob || "", caseNo: bond.caseNo || bond.booking || "" };
    const rows = (await env.DB.prepare("SELECT * FROM bond_links WHERE created_at > ? ORDER BY created_at DESC LIMIT 200")
      .bind(Date.now() - MATCH_WINDOW_MS).all()).results || [];
    const hit = rows.find(r => sameDefendant(me, { name: r.def_name, dob: r.def_dob, caseNo: r.case_no || r.booking }));
    if (!hit) return { slot: 1, names: [signerName] };
    const prior = ((await env.DB.prepare("SELECT name FROM bond_parties WHERE bond_id=? AND party='indemnitor' ORDER BY id").bind(hit.id).all()).results || [])
      .map(r => r.name).filter(Boolean);
    const key = n => tokens(n).join(" ");
    const names = prior.slice();
    let at = names.findIndex(n => key(n) === key(signerName));
    if (at < 0) { names.push(signerName); at = names.length - 1; }
    /* V14: plan / collateral pages on the defendant packet follow what the
       co-signers' packets carried. */
    let hasPlan = false, hasColl = false;
    try {
      const pd = ((await env.DB.prepare("SELECT data FROM bond_parties WHERE bond_id=? AND party='indemnitor'").bind(hit.id).all()).results || []);
      for (const r of pd) { let d = {}; try { d = JSON.parse(r.data || "{}"); } catch (_) {}
        const pk = String(d.packet || ""); if (/plan/.test(pk)) hasPlan = true; if (/collateral/.test(pk)) hasColl = true;
        const ct = d.form && d.form.collType; if (ct && ct !== "None") hasColl = true; }
    } catch (_) {}
    return { slot: Math.min(3, at + 1), names, bondId: hit.id, power: hit.power_no || "", hasPlan, hasColl,
             charges: hit.charges || "", nextCourt: hit.next_court || "" };
  } catch (e) { return { slot: 1, names: [signerName], error: String(e.message || e) }; }
}

/* ---------------- H. reference cross-check ---------------- */

const norm10 = p => { const d = digits(p); return d.length === 11 && d[0] === "1" ? d.slice(1) : d; };
function oneOff(a, b) {
  if (a.length !== 10 || b.length !== 10) return false;
  let diff = 0; for (let i = 0; i < 10; i++) if (a[i] !== b[i]) diff++;
  return diff === 1;
}
/* Flags, never blocks. Compares every reference phone against every "own"
   number (applicant mobile/home/work, employer) of both parties. A match or a
   one-digit difference is usually a typo, a made-up reference, or a number
   that belongs to someone else on the file (Ken Gerrard (954) 732-8082 vs
   the co-signer's employer (954) 532-8082; Merieme Akasbi, whose "own" number
   on file was her reference's). */
export function crossCheck(parties) {
  const own = [], refs = [];
  for (const p of parties) {
    const who = (p.party === "defendant" ? "Defendant " : "Co-signer ") + (p.name || "");
    const pr = p.person || {};
    [["mobile", pr.phone], ["home", pr.phoneHome], ["work", pr.phoneWork], ["employer", pr.employerTel]]
      .forEach(([k, v]) => { const d = norm10(v); if (d.length === 10) own.push({ who, k, d }); });
    (pr.references || []).forEach(r => {
      [r.cell, r.home, r.work].forEach(v => { const d = norm10(v); if (d.length === 10) refs.push({ who, name: r.name || "(no name)", d }); });
    });
  }
  const flags = [];
  for (const r of refs) for (const o of own) {
    if (r.d === o.d) flags.push(`${r.who}: reference ${r.name} ${fmt(r.d)} is the SAME number as ${o.who}'s ${o.k} phone`);
    else if (oneOff(r.d, o.d)) flags.push(`${r.who}: reference ${r.name} ${fmt(r.d)} is ONE DIGIT OFF ${o.who}'s ${o.k} phone ${fmt(o.d)}`);
  }
  for (let i = 0; i < refs.length; i++) for (let k = i + 1; k < refs.length; k++) {
    if (refs[i].d === refs[k].d && refs[i].name !== refs[k].name)
      flags.push(`References ${refs[i].name} and ${refs[k].name} share the number ${fmt(refs[i].d)}`);
  }
  return [...new Set(flags)];
}

/* ---------------- payment (the gate stays in esign-hook) ---------------- */

async function payment(env, receiptNo) {
  if (!receiptNo) return { paid: false, why: "no receipt number on file yet" };
  try {
    const f = await env.DB.prepare("SELECT amount_paid, paid_at FROM bond_files WHERE ref=?").bind(receiptNo).first();
    if (f && f.paid_at) return { paid: true, amount: f.amount_paid };
  } catch (_) {}
  return { paid: false, why: "nothing recorded against " + receiptNo };
}

/* "this ___ day of ______, 20__", filled when the pages are sent. */
export function signDateParts(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", day: "numeric", month: "long", year: "2-digit" })
    .formatToParts(d).map(x => [x.type, x.value]));
  const n = Number(p.day), sfx = (n % 100 >= 11 && n % 100 <= 13) ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
  return { sign_day: n + sfx, sign_month: p.month, sign_yy: p.year };
}

/* ---------------- after an intake ---------------- */

async function afterIntake(env, origin, bondId, partyId, party) {
  let { bond, parties } = await load(env, bondId);
  const me = parties.find(p => p.id === partyId);
  if (!bond || !me) return;
  const indem = parties.filter(p => p.party === "indemnitor");
  const sent = [];

  /* B. The defendant's Sun Surety pages. Since V14 the defendant signs the
     whole Sun Surety packet (SSIC-DAA, FL Addendum-D, Bail Bond Agreement)
     as their application, so the separate pages envelope is not sent again;
     the application document stands in for it everywhere pages_* is read. */
  let mine = {}; try { mine = JSON.parse(me.data || "{}"); } catch (_) {}
  if (party === "defendant" && mine.daaPacket) {
    if (me.app_doc_id) {
      await env.DB.prepare("UPDATE bond_parties SET pages_doc_id=?, pages_sent_at=? WHERE id=?").bind(me.app_doc_id, Date.now(), me.id).run();
      me.pages_doc_id = me.app_doc_id;
      sent.push("Sun Surety defendant packet (SSIC-DAA application, FL Addendum-D, Bail Bond Agreement) sent for signature in BoldSign, document " + me.app_doc_id);
    } else {
      sent.push("Sun Surety defendant packet NOT sent (BoldSign did not accept it at submission)");
      await note(env, bondId, "defendant packet not sent at submission");
    }
  } else if (party === "defendant") {
    const r = await sendDefendantPages(env, origin, bond, me, indem);
    if (r.ok) {
      await env.DB.prepare("UPDATE bond_parties SET pages_doc_id=?, pages_link=?, pages_sent_at=? WHERE id=?")
        .bind(r.documentId || "", r.signLink || "", Date.now(), me.id).run();
      me.pages_doc_id = r.documentId; me.pages_link = r.signLink || "";
      sent.push("Sun Surety defendant pages (acknowledgment + Bail Bond Agreement) sent for signature in BoldSign, document " + r.documentId);
    } else {
      sent.push("Sun Surety defendant pages NOT sent: " + r.error);
      await note(env, bondId, "defendant pages failed: " + r.error);
    }
  }

  /* H. */
  const flags = crossCheck(parties);
  await env.DB.prepare("UPDATE bond_parties SET flags=? WHERE id=?").bind(JSON.stringify(flags), me.id).run();

  /* D. */
  const pay = await payment(env, bond.receipt_no);
  const todo = missingFor(me, bond, parties, pay);
  const msg = nextStepsText(me, bond, todo);
  const mailed = await mail(env, [me.email], "What is still needed for " + bond.def_name + "'s bail bond", msg.email);
  sent.push(mailed.ok ? "Next-steps email to " + me.email : "Next-steps email NOT sent (" + mailed.why + ")");
  const texted = me.sms_ok ? await sms(env, me.phone, msg.sms) : { ok: false, why: "no SMS consent" };
  sent.push(texted.ok ? "Next-steps text to " + fmt(me.phone) + " from the BBRC Allo line" : "Next-steps text NOT sent (" + texted.why + ")");
  if (!texted.ok) await note(env, bondId, "sms skipped: " + texted.why);
  await env.DB.prepare("UPDATE bond_parties SET notified_at=? WHERE id=?").bind(Date.now(), me.id).run();

  /* F. */
  ({ bond, parties } = await load(env, bondId));
  await mail(env, [agency(env)],
    "FYI intake " + (party === "defendant" ? "DEFENDANT" : "CO-SIGNER") + " — " + bond.def_name
      + (flags.length ? " — " + flags.length + " PHONE FLAG" + (flags.length > 1 ? "S" : "") : "")
      + (pay.paid ? "" : " — PAYMENT NOT CONFIRMED"),
    fyiText(bond, parties, me, sent, todo, flags, pay));
}

async function sendDefendantPages(env, origin, bond, me, indem) {
  const pr = me.person || {};
  const signed = indem.map(p => p.name).filter(Boolean).join(", ");
  const money = v => { const n = Number(String(v || "").replace(/[$,]/g, "")); return n ? "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2 }) : ""; };
  const today = new Date().toLocaleDateString("en-US", { timeZone: "America/New_York" });
  const data = {
    dp_def_name: bond.def_name, dp_dob: bond.def_dob || pr.dob || "",
    dp_case: bond.case_no || bond.booking || "", dp_court: [bond.court, bond.county ? bond.county + " County" : ""].filter(Boolean).join(", "),
    dp_charges: bond.charges || "", dp_next_court: bond.next_court || "", dp_bond: money(bond.bond),
    dp_power: bond.power_no || "", dp_indem: signed || "", dp_receipt: bond.receipt_no || "",
    ...signDateParts(),
    agr_date: today, agr_defendant: bond.def_name, agr_indemnitor: signed, agr_power: bond.power_no || "", agr_bond: money(bond.bond).replace(/^\$/, "")
  };
  const body = {
    action: "send", packet: "defendant_pages", defendant: bond.def_name,
    receiptNo: "DEF-" + bond.id,   /* NOT the co-signer's receipt: a defendant signature must never complete the co-signer's file */
    signer: { name: me.name || bond.def_name, email: me.email, phone: me.phone },
    mode: me.email_verified ? "embedded" : "email", data
  };
  try {
    const r = await fetch(origin + "/api/esign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false) {
      /* Embedded needs a fresh verification; fall back to BoldSign's own email. */
      if (body.mode === "embedded") {
        body.mode = "email";
        const r2 = await fetch(origin + "/api/esign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const d2 = await r2.json().catch(() => ({}));
        return (r2.ok && d2.ok !== false) ? d2 : { ok: false, error: d2.error || ("HTTP " + r2.status) };
      }
      return { ok: false, error: d.error || ("HTTP " + r.status) };
    }
    return d;
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
}

/* What is still missing on this bond, for this applicant, in plain English. */
function missingFor(me, bond, parties, pay) {
  const todo = [];
  const indem = parties.filter(p => p.party === "indemnitor");
  const def = parties.filter(p => p.party === "defendant");
  if (me.party === "defendant") {
    if (!me.pages_signed_at)
      todo.push(me.pages_link
        ? "Sign your bond agreement pages: " + me.pages_link
        : "Sign your bond agreement pages. BoldSign has emailed you the link (look for \"Defendant Bond Agreement Pages\").");
    if (!indem.length) todo.push("A co-signer (indemnitor) must fill in their part: " + SITE + "/indemnitor");
    else if (!indem.some(p => p.app_signed_at)) todo.push("Your co-signer still has to sign their packet. Ask them to check their email from BoldSign.");
  } else {
    if (!me.app_signed_at) todo.push("If you have not finished signing your packet, open the email from BoldSign and sign it.");
    if (!def.length) {
      const q = new URLSearchParams({ defName: bond.def_name || "", bond: bond.bond || "", courtName: bond.court || "", county: bond.county || "" });
      todo.push("Once released, the defendant must fill in their application: " + SITE + "/defendant?" + q.toString());
    } else if (!def.some(p => p.pages_signed_at)) todo.push("The defendant still has to sign their bond agreement pages.");
  }
  if (!pay.paid) todo.push("Payment is not confirmed yet. Pay by card at " + SITE + "/payment-options or by Zelle to " + ZELLE + " (put the defendant's name in the note).");
  return todo;
}

function nextStepsText(me, bond, todo) {
  const first = String(me.name || "").trim().split(/\s+/)[0] || "";
  const lines = todo.map((t, i) => (i + 1) + ". " + t).join("\n");
  const email = "Hi" + (first ? " " + first : "") + ",\n\n"
    + "Thank you. We received your " + (me.party === "defendant" ? "defendant application" : "co-signer application")
    + " for " + bond.def_name + ".\n\n"
    + (todo.length ? "Here is what is still needed before the bond is complete:\n\n" + lines + "\n\n"
                   : "Nothing else is needed from you right now.\n\n")
    + "Questions? Call or text us any time at " + OFFICE + ".\n\n"
    + "Bail Bond Release Center of the Palm Beaches\n800 S. Congress Ave, West Palm Beach, FL 33406\n"
    + OFFICE + " · FL Bail Agent Lic. #P204302\n" + SITE;
  const short = todo.map(t => t.replace(/\s*\(look for[^)]*\)/, "").replace(/ BoldSign has emailed you the link\./, " Check your email from BoldSign."));
  const sms = "Bail Bond Release Center: we got your application for " + bond.def_name + ". Still needed: "
    + (short.length ? short.map((t, i) => (i + 1) + ") " + t).join(" ") : "nothing right now.")
    + " Questions: " + OFFICE + ". Reply STOP to opt out.";
  return { email, sms };
}

function fyiText(bond, parties, me, sent, todo, flags, pay) {
  const L = [];
  L.push("Automatic notice. No action is needed to send anything; this says what went out and what is missing.\n");
  L.push("BOND RECORD " + bond.id + (parties.length > 1 ? "  (both forms LINKED)" : "  (one form so far)"));
  L.push("Defendant ...... " + bond.def_name + (bond.def_dob ? "  DOB " + bond.def_dob : ""));
  L.push("Bond ........... " + (bond.bond ? "$" + bond.bond : "(not given)") + "   Court: " + (bond.court || "-") + "   County: " + (bond.county || "-"));
  L.push("Case/booking ... " + (bond.case_no || bond.booking || "-") + "   Next court: " + (bond.next_court || "-"));
  L.push("Charges ........ " + (bond.charges || "-"));
  L.push("Receipt ........ " + (bond.receipt_no || "(none yet)"));
  L.push("Payment ........ " + (pay.paid ? "CONFIRMED $" + pay.amount : "NOT CONFIRMED (" + pay.why + "). Do not post on signatures alone."));
  const risk = safeJson(bond.risk);
  if (risk && Object.keys(risk).length)
    L.push("Risk answers ... failed to appear: " + (risk.fta || "?") + " · parole/probation: " + (risk.parole || "?") + " · other bond: " + (risk.otherBond || "?"));
  L.push("");
  L.push("PARTIES");
  for (const p of parties) {
    L.push("- " + (p.party === "defendant" ? "Defendant " : "Co-signer ") + p.name + " · " + fmt(p.phone) + " · " + p.email
      + (p.email_verified ? " (verified)" : " (email NOT verified)")
      + (p.receipt_no ? " · receipt " + p.receipt_no : "")
      + " · application/packet " + (p.app_signed_at ? "SIGNED" : (p.app_doc_id ? "sent, unsigned" : "not sent"))
      + (p.party === "defendant" ? " · Sun Surety pages " + (p.pages_signed_at ? "SIGNED" : (p.pages_doc_id ? "sent, unsigned" : "NOT sent")) : ""));
  }
  L.push("");
  L.push("SENT JUST NOW (" + (me.party === "defendant" ? "defendant " : "co-signer ") + me.name + ")");
  sent.forEach(s => L.push("- " + s));
  L.push("");
  L.push("STILL MISSING (as told to the applicant)");
  (todo.length ? todo : ["nothing"]).forEach(t => L.push("- " + t));
  L.push("");
  const addrFlags = parties.map(p => p.person && p.person.addrMismatch ? (p.party === "defendant" ? "Defendant " : "Co-signer ") + p.name + ": " + p.person.addrMismatch : "").filter(Boolean);
  if (addrFlags.length) { L.push("ADDRESS CHECK (staff review, submission was not blocked)"); addrFlags.forEach(f => L.push("*** " + f)); L.push(""); }
  L.push("PHONE CROSS-CHECK");
  (flags.length ? flags : ["no matching or one-digit-off reference numbers"]).forEach(f => L.push((flags.length ? "*** " : "- ") + f));
  return L.join("\n");
}

/* ---------------- E. 24-hour reminder ---------------- */

async function remindSweep(env, origin) {
  try { await ensure(env); } catch (e) { return { ok: false, error: e.message }; }
  const now = Date.now();
  const rows = (await env.DB.prepare(
    "SELECT * FROM bond_parties WHERE reminded_at=0 AND created_at < ? AND created_at > ? " +
    "AND ((party='defendant' AND pages_doc_id<>'' AND pages_signed_at IS NULL) OR (party='indemnitor' AND app_doc_id<>'' AND app_signed_at IS NULL)) LIMIT 20"
  ).bind(now - REMIND_AFTER_MS, now - 14 * 24 * 3600 * 1000).all()).results || [];
  let reminded = 0;
  for (const p of rows) {
    /* Claim first: only the request that flips 0 -> now sends. Two sweeps
       racing each other can therefore never both remind. */
    const c = await env.DB.prepare("UPDATE bond_parties SET reminded_at=? WHERE id=? AND reminded_at=0").bind(now, p.id).run();
    if (!(c.meta && c.meta.changes === 1)) continue;
    const doc = p.party === "defendant" ? p.pages_doc_id : p.app_doc_id;
    /* Signed but the webhook was missed? Ask BoldSign before nagging anyone. */
    const st = await docStatus(env, doc);
    if (st === "Completed") {
      await env.DB.prepare("UPDATE bond_parties SET " + (p.party === "defendant" ? "pages_signed_at" : "app_signed_at") + "=? WHERE id=?").bind(now, p.id).run();
      continue;
    }
    const { bond, parties } = await load(env, p.bond_id);
    if (!bond) continue;
    const me = parties.find(x => x.id === p.id);
    const todo = missingFor(me, bond, parties, await payment(env, bond.receipt_no));
    const msg = nextStepsText(me, bond, todo);
    await boldsignRemind(env, doc, me.email);
    const m = await mail(env, [me.email], "Reminder: your bail bond paperwork for " + bond.def_name + " is not signed yet",
      "This is a one-time reminder.\n\n" + msg.email);
    const t = me.sms_ok ? await sms(env, me.phone, "Reminder: " + msg.sms) : { ok: false, why: "no SMS consent" };
    await mail(env, [agency(env)], "FYI 24h reminder sent — " + bond.def_name + " — " + me.name,
      "The " + (me.party === "defendant" ? "defendant's Sun Surety pages" : "co-signer packet") + " are still unsigned 24 hours later.\n\n"
      + "Reminder email: " + (m.ok ? "sent to " + me.email : "NOT sent (" + m.why + ")") + "\n"
      + "Reminder text: " + (t.ok ? "sent to " + fmt(me.phone) : "NOT sent (" + t.why + ")") + "\n"
      + "BoldSign document: " + doc + "\n\nNo further reminders will be sent automatically for this one.");
    reminded++;
  }
  return { ok: true, checked: rows.length, reminded };
}

async function docStatus(env, documentId) {
  if (!env.BOLDSIGN_KEY || !documentId) return "";
  try {
    const r = await fetch("https://api.boldsign.com/v1/document/properties?documentId=" + encodeURIComponent(documentId),
      { headers: { "X-API-KEY": env.BOLDSIGN_KEY } });
    if (!r.ok) return "";
    const d = await r.json(); return String(d.status || "");
  } catch (_) { return ""; }
}
async function boldsignRemind(env, documentId, email) {
  if (!env.BOLDSIGN_KEY || !documentId) return;
  try {
    await fetch("https://api.boldsign.com/v1/document/remind?documentId=" + encodeURIComponent(documentId)
      + (email ? "&receiverEmails=" + encodeURIComponent(email) : ""),
      { method: "POST", headers: { "X-API-KEY": env.BOLDSIGN_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Reminder: please sign your bail bond paperwork. Questions: " + OFFICE }) });
  } catch (_) {}
}

/* ---------------- channels ---------------- */

const agency = env => String(env.AGENCY_BCC || "bailbondreleasecenter@gmail.com").trim();

async function mail(env, to, subject, text) {
  to = (to || []).map(s => String(s || "").trim()).filter(s => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s));
  if (!to.length) return { ok: false, why: "no valid email address" };
  if (!env.RESEND_API_KEY) return { ok: false, why: "RESEND_API_KEY not set" };
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.FROM_ADDRESS || "Bail Bond Release Center <onboarding@resend.dev>",
        to, reply_to: env.REPLY_TO || undefined, subject, text })
    });
    return r.ok ? { ok: true } : { ok: false, why: "Resend HTTP " + r.status };
  } catch (e) { return { ok: false, why: String(e.message || e) }; }
}

/* Allo, from the BBRC line. The key lives only in the ALLO_API_KEY secret.
   BBRC_SMS=off turns texting off without a deploy. */
async function sms(env, phone, message) {
  if (String(env.BBRC_SMS || "on").toLowerCase() === "off") return { ok: false, why: "BBRC_SMS is off" };
  if (!env.ALLO_API_KEY) return { ok: false, why: "ALLO_API_KEY not set" };
  const d = norm10(phone);
  if (d.length !== 10) return { ok: false, why: "no valid mobile number" };
  const key = String(env.ALLO_API_KEY).trim();
  try {
    const r = await fetch((env.ALLO_API_BASE || "https://api.withallo.com") + "/v1/api/sms", {
      method: "POST",
      headers: { Authorization: /^Api-Key\s/i.test(key) ? key : "Api-Key " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.ALLO_FROM || ALLO_FROM, to: "+1" + d, message: String(message).slice(0, 640) }),
      signal: AbortSignal.timeout(8000)
    });
    return r.ok ? { ok: true } : { ok: false, why: "Allo HTTP " + r.status };
  } catch (e) { return { ok: false, why: String(e.message || e) }; }
}

/* ---------------- helpers ---------------- */

function clean(o) {
  const out = {};
  for (const [k, v] of Object.entries(o || {})) {
    if (k === "references" && Array.isArray(v)) out[k] = v.slice(0, 6).map(r => clean(r));
    else if (k === "form" && v && typeof v === "object") out[k] = clean(v);
    else if (k === "risk" && v && typeof v === "object") out[k] = clean(v);
    else if (typeof v === "boolean") out[k] = v;
    else out[k] = String(v == null ? "" : v).trim().slice(0, 300);
  }
  return out;
}
function safeJson(s) { try { return JSON.parse(s || "{}") || {}; } catch (_) { return {}; } }
function fmt(p) { const d = norm10(p); return d.length === 10 ? "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6) : String(p || ""); }

export const onRequestOptions = () => new Response(null, {
  headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" }
});
const j = (o, status) => new Response(JSON.stringify(o), {
  status: status || 200, headers: { "content-type": "application/json", "Access-Control-Allow-Origin": "*" }
});
