/* ============================================================
   AGENCY MAILER  —  /api/send
   ------------------------------------------------------------
   The form posts the finished intake here: the data sheet, the
   receipt, the licence photos and the selfie, addressed to the
   agency and to the client.

   WHY THERE IS A TEXT ALERT IN A MAILER

   There was not one, and that was the whole problem. A completed
   intake produced an email and nothing else. Gmail files those
   emails under Updates rather than Primary, so a client could
   finish an application at 2am, the paperwork could sit there
   signed and ready, and nobody would know until somebody happened
   to scroll the right tab. Every other event in this system -
   warrant checks, walkthroughs, payments, signatures - already
   texts. The one event that starts a bond did not.

   WHAT THE TEXT SAYS

   The defendant's name, the bond amount and the number to call
   back, because that is what somebody needs to act on an intake
   without opening anything. Those are read back out of the data
   sheet this endpoint is already sending, which this codebase
   generates itself in a fixed layout, so the parsing is reading
   our own writing rather than guessing at someone else's.

   Anything it cannot find is simply left out rather than
   guessed at, and a parse that finds nothing still sends the
   subject line - a text that says only "an intake came in" beats
   silence.
   ============================================================ */

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.RESEND_API_KEY) return j({ ok:false, error:"RESEND_API_KEY not set" });
  let b; try { b = await request.json(); } catch { return j({ ok:false, error:"Bad JSON" }); }

  const to = (b.to||[]).filter(Boolean);
  const cc = (b.cc||[]).filter(Boolean);
  let bcc = (b.bcc||[]).filter(Boolean);
  /* Agency on CC, not BCC: a blind copy carries nothing in the headers that says the mail was addressed to the office, and cannot be matched by a to: or cc: filter, so the office could neither find nor file its own intakes. */ const agency = String(env.AGENCY_BCC || "").trim(); if (agency && !cc.includes(agency) && !to.includes(agency) && !bcc.includes(agency)) cc.push(agency);
  if (!to.length && !cc.length && !bcc.length) return j({ ok:false, error:"No recipients" });

  const attachments = (b.attachments||[])
    .filter(a=>a && a.filename && a.contentBase64)
    .map(a=>({ filename:a.filename, content:a.contentBase64 }));

  const payload = {
    from: env.FROM_ADDRESS || "Bail Bond Release Center <onboarding@resend.dev>",
    to: to.length ? to : [env.AGENCY_BCC].filter(Boolean),
    subject: b.subject || "Bail documents",
    reply_to: env.REPLY_TO || undefined
  };
  if (cc.length) payload.cc = cc;
  if (bcc.length) payload.bcc = bcc;
  if (b.text) payload.text = b.text;
  if (b.html) payload.html = b.html;
  if (attachments.length) payload.attachments = attachments;

  const r = await fetch("https://api.resend.com/emails", { method:"POST",
    headers:{ "Authorization":"Bearer "+env.RESEND_API_KEY, "Content-Type":"application/json" },
    body: JSON.stringify(payload) });
  const out = await r.json().catch(()=>({}));
  if (!r.ok) return j({ ok:false, error:(out.message||"Send failed"), detail:out });

  /* Only the agency copy is worth a text. The client also receives mail
     through this endpoint and nobody needs a text about that. The send
     has already succeeded at this point, so a failing text cannot cost
     us the paperwork. */
  if (isAgencyIntake(b, env)) {
    context.waitUntil(textAlert(env, intakeLine(b), b.text));
  }

  /* SERVER COPY. The page used to save its own copy to /api/store as its
     very last step, after the email and the e-sign request. A client who
     left the page in those ~40 seconds (phone locked, switched to the
     BoldSign email) killed that upload silently: PR-900007 Stile, Dec 10,
     was emailed and texted but never saved. Now the record is written here,
     on the server, the moment the agency email succeeds. waitUntil keeps it
     running even if the client disconnects. The page still calls
     /api/store afterwards with storeId, which only fills in the e-sign
     result and payment method on this same row. */
  let storeId = "";
  const kind = intakeKind(b);
  if (kind && env.DB) {
    storeId = crypto.randomUUID();
    context.waitUntil(serverCopy(env, storeId, kind, b, request).catch(() => {}));
  }

  return j({ ok:true, id:out.id, storeId });
}

function intakeKind(b) {
  const subj = String(b.subject || "");
  if (/Indemnitor Application/i.test(subj)) return "indemnitor";
  if (/Defendant Application/i.test(subj)) return "defendant";
  return "";
}

async function serverCopy(env, id, kind, b, request) {
  const t = String(b.text || "");
  const grab = re => { const m = re.exec(t); return m ? m[1].trim() : ""; };
  const s = v => (v == null ? "" : String(v)).slice(0, 500);
  const def = grab(/^DEFENDANT:\s*(.+)$/m);
  const ref = grab(/^Receipt No:\s*(.+)$/m);
  const coll = grab(/^Collateral Receipt No:\s*(.+)$/m);
  const client = kind === "indemnitor" ? grab(/^INDEMNITOR:\s*(.+)$/m) : def;
  const phone = grab(/^(?:Phone|Mobile):\s*(.+)$/m);
  const email = grab(/^Email:\s*(\S+)/m);
  const bond = grab(/^Bond(?: total)?:\s*(.+)$/m).replace(/[$,]/g, "");
  const due = grab(/^ESTIMATED TOTAL DUE:\s*(.+)$/m).replace(/[$,]/g, "");
  const files = (Array.isArray(b.attachments) ? b.attachments : [])
    .filter(a => a && a.filename && a.contentBase64).slice(0, 20);

  await env.DB.prepare(
    `INSERT INTO submissions (id, kind, ref, coll_ref, ref_is_tmp, defendant, client, email, phone,
       bond, premium, pay_method, subject, body, emailed, email_error, esign_id, esign_ok,
       file_count, ip, page, ua, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    id, kind, s(ref), s(coll), /TMP/.test(ref) ? 1 : 0, s(def), s(client), s(email), s(phone),
    s(bond), s(due), "", s(b.subject), t.slice(0, 60000), 1, "", "", 0,
    files.length, request.headers.get("cf-connecting-ip") || "", "server:/api/send",
    s(request.headers.get("user-agent")), Date.now()
  ).run();

  const CHUNK = 900 * 1024, stmts = [];
  files.forEach((f, i) => {
    const data = String(f.contentBase64);
    const name = s(f.filename) || ("file-" + i);
    const parts = Math.max(1, Math.ceil(data.length / CHUNK));
    for (let p = 0; p < parts; p++) {
      stmts.push(env.DB.prepare(
        "INSERT INTO submission_files (submission_id, file_no, filename, part, parts, data) VALUES (?,?,?,?,?,?)"
      ).bind(id, i, name, p, parts, data.slice(p * CHUNK, (p + 1) * CHUNK)));
    }
  });
  for (let k = 0; k < stmts.length; k += 5) await env.DB.batch(stmts.slice(k, k + 5));
}

/* The agency copy is the one addressed to, or blind-copied to, the agency
   mailbox and carrying an application data sheet. A client's own copy of
   their signed packet goes through here too and must not trigger an alert. */
function isAgencyIntake(b, env) {
  const agency = String(env.AGENCY_BCC || "bailbondreleasecenter@gmail.com").toLowerCase();
  const all = [].concat(b.to||[], b.bcc||[], b.cc||[]).map(s=>String(s).toLowerCase());
  if (!all.some(a=>a.indexOf(agency) > -1)) return false;
  return /AGENCY COPY/i.test(String(b.text||"")) || /Application/i.test(String(b.subject||""));
}

/* Read the facts back out of the data sheet this endpoint is sending.
   The layout is ours and fixed, so these are exact lines, not heuristics. */
function intakeLine(b) {
  const t = String(b.text || "");
  const grab = re => { const m = re.exec(t); return m ? m[1].trim() : ""; };

  const def   = grab(/^DEFENDANT:\s*(.+)$/m);
  const bond  = grab(/^Bond total:\s*(.+)$/m);
  const phone = grab(/^Phone:\s*(.+)$/m);
  const indem = grab(/^INDEMNITOR:\s*(.+)$/m);
  const hold  = grab(/^HOLD:\s*(.+)$/m);

  if (!def && !indem) return String(b.subject || "New intake");

  return "INTAKE COMPLETE — " + (def || "(no defendant name)")
    + (bond  ? " — bond " + bond : "")
    + (indem ? " — " + indem : "")
    + (phone ? " " + tel(phone) : "")
    + (hold && !/^no hold$/i.test(hold) ? " — HOLD: " + hold : "");
}

const tel = p => {
  const d = String(p == null ? "" : p).replace(/\D/g, "");
  if (d.length === 10) return "(" + d.slice(0,3) + ") " + d.slice(3,6) + "-" + d.slice(6);
  if (d.length === 11 && d[0] === "1") return "(" + d.slice(1,4) + ") " + d.slice(4,7) + "-" + d.slice(7);
  return d ? String(p).trim() : "";
};

/* The same bridge every other alert in this project uses: a small email to
   a Zapier inbound address that forwards it to a phone. Labelled INTAKE so
   a glance at the phone says which part of the system is talking. Clipped
   at 150 characters because carriers truncate around there, and timed out
   at three seconds so a slow notification can never delay the paperwork. */
const ALERT_SOURCE = "INTAKE";
async function textAlert(env, subject, detail) {
  if (!env.ALERT_SMS_TO) return;
  if (!env.RESEND_API_KEY) return;
  try {
    const line = ("BBRC " + ALERT_SOURCE + ": " + String(subject || "intake"))
      .replace(/\s+/g, " ").slice(0, 150);
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.FROM_ADDRESS || "Bail Bond Release Center <onboarding@resend.dev>",
        to: [String(env.ALERT_SMS_TO).trim()],
        subject: line,
        text: String(detail || "Full details are in the matching email.").slice(0, 900)
      }),
      signal: AbortSignal.timeout(3000)
    });
  } catch (_) {}
}

export const onRequestOptions = () => new Response(null,{headers:{ "Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type" }});
const j = o => new Response(JSON.stringify(o), { headers:{ "content-type":"application/json","Access-Control-Allow-Origin":"*" } });
