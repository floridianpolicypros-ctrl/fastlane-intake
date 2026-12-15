/* ============================================================
   RELEASE ALERTS SIGN-UP  —  /api/release-alerts
   Intake for /release-alerts. Emails each sign-up to the agency
   (AGENCY_BCC, default bailbondreleasecenter@gmail.com) as plain
   "Key: Value" lines, subject:
     [BBRC Release Alerts] {Defendant Name} - {County}
   The office bot reads these and sends the alerts. This endpoint
   does not send any texts itself.
   Each sign-up is also saved to D1 (env.DB, table release_signups)
   as status "active" with created_at and the ?src= value of the
   page (for example office-qr). Saving never blocks the email.
   After the agency email goes out, the signer gets ONE confirmation
   text from the BBRC Allo line (ALLO_API_KEY secret, never in code):
   they are signed up, plus an optional honest-review line. It is the
   same for everyone and never conditional. No key, BBRC_SMS=off or a
   bad number: the text is skipped and logged, and signup still works.
   ============================================================ */

const COUNTIES = ["Palm Beach County", "Martin County", "St. Lucie County", "Broward County", "Miami-Dade County"];
// Exact wording shown next to the required checkbox. Keep in sync with release-alerts.html.
const CONSENT_TEXT = "I consent to automated text and email alerts about my release status, including jail updates, sent by Bail Bond Release Center.";

const ALLO_FROM = "+15618780233";
const REVIEW_URL = "https://www.giveratings.com/bail-bonds-release-center";

export async function onRequestPost(context) {
  const { request, env } = context;
  let b; try { b = await request.json(); } catch { return j({ ok: false, error: "Bad JSON" }, 400); }

  const f = {
    defendantName: clean(b.defendantName, 120), dob: clean(b.dob, 12), bookingNumber: clean(b.bookingNumber, 60),
    county: clean(b.county, 40), subscriberName: clean(b.subscriberName, 120), phone: clean(b.phone, 30),
    email: clean(b.email, 160).toLowerCase(), clientPhone: clean(b.clientPhone, 30),
    clientEmail: clean(b.clientEmail, 160).toLowerCase(), src: clean(b.src, 60).replace(/[^\w.\-]/g, "")
  };
  const missing = ["defendantName", "clientPhone", "subscriberName", "phone", "email"].filter(k => !f[k]);
  if (!f.dob && !f.bookingNumber) missing.push("dob or bookingNumber");
  if (f.dob && !/^\d{4}-\d{2}-\d{2}$/.test(f.dob)) missing.push("dob");
  if (!COUNTIES.includes(f.county)) missing.push("county");
  if (missing.length) return j({ ok: false, error: "Missing: " + missing.join(", ") }, 400);
  if (b.consent !== true) return j({ ok: false, error: "Release-alert consent is required." }, 400);
  const marketing = b.marketing === true;
  const lang = b.lang === "es" ? "es" : "en";

  const phone = tel(f.phone) || f.phone;
  const clientPhone = tel(f.clientPhone) || f.clientPhone;
  const now = Date.now();
  const rowId = await save(env, f, phone, clientPhone, marketing, now, request);
  const subject = "[BBRC Release Alerts] " + f.defendantName + " - " + f.county;
  const text = [
    "Signup Type: Release Alerts",
    "Status: active",
    "Defendant Name: " + f.defendantName,
    "Client Phone: " + clientPhone,
    "Client Email: " + (f.clientEmail || ""),
    "DOB: " + (f.dob || ""),
    "Booking Number: " + (f.bookingNumber || ""),
    "County: " + f.county,
    "Subscriber Name: " + f.subscriberName,
    "Subscriber Phone: " + phone,
    "Subscriber Email: " + f.email,
    "Release Alert Consent: Yes",
    "Consent Text: " + CONSENT_TEXT,
    "Marketing Opt-In: " + (marketing ? "Yes" : "No"),
    "Source Page: https://www.24hourbailbondsnearme.com/release-alerts",
    "Src: " + (f.src || "(none)"),
    "Signup IP: " + (request.headers.get("CF-Connecting-IP") || ""),
    "User Agent: " + clean(request.headers.get("User-Agent"), 200),
    "Submitted Timestamp ET: " + stamp(now) + " ET",
    "Record ID: " + (rowId || "not saved")
  ].join("\n");

  const sent = await email(env, subject, text, f.email);
  if (rowId) await mark(env, rowId, sent);
  if (!sent) return j({ ok: false, error: "Could not send. Please call 561-833-4388." }, 502);
  const confirm = sms(env, f.phone, confirmText(f.defendantName, lang)).then(async r => {
    if (!r.ok) console.log("release-alerts: confirmation text skipped:", r.why);
    if (rowId) {
      try { await env.DB.prepare("UPDATE release_signups SET sms_status=? WHERE id=?").bind(r.ok ? "sent" : "skipped: " + r.why, rowId).run(); }
      catch (e) { console.log("release-alerts: sms_status failed", String(e)); }
    }
  });
  if (context.waitUntil) context.waitUntil(confirm); else await confirm;
  return j({ ok: true });
}

export const onRequestGet = () => j({ ok: true, endpoint: "release-alerts" });

/* D1 copy of the sign-up. A failure here is logged and ignored: the
   agency email is still the record the office bot works from. */
async function save(env, f, phone, clientPhone, marketing, now, request) {
  if (!env.DB) { console.log("release-alerts: no DB binding, not saved"); return null; }
  try {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS release_signups (
      id TEXT PRIMARY KEY, status TEXT, created_at INTEGER, src TEXT,
      defendant_name TEXT, dob TEXT, booking_number TEXT, county TEXT,
      client_phone TEXT, client_email TEXT, signer_name TEXT, signer_phone TEXT, signer_email TEXT,
      consent INTEGER, consent_text TEXT, marketing INTEGER, ip TEXT, user_agent TEXT, email_sent INTEGER DEFAULT 0, sms_status TEXT)`).run();
    try { await env.DB.prepare("ALTER TABLE release_signups ADD COLUMN sms_status TEXT").run(); } catch (_) { /* already there */ }
    const id = "RA-" + now.toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
    await env.DB.prepare(`INSERT INTO release_signups (id,status,created_at,src,defendant_name,dob,booking_number,county,
      client_phone,client_email,signer_name,signer_phone,signer_email,consent,consent_text,marketing,ip,user_agent)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id, "active", now, f.src || null, f.defendantName, f.dob || null,
      f.bookingNumber || null, f.county, clientPhone, f.clientEmail || null, f.subscriberName, phone, f.email,
      1, CONSENT_TEXT, marketing ? 1 : 0, request.headers.get("CF-Connecting-IP") || "",
      clean(request.headers.get("User-Agent"), 200)).run();
    return id;
  } catch (e) { console.log("release-alerts: save failed", String(e)); return null; }
}

/* One confirmation, same words for everyone. The review line is a plain
   request for an honest review: no stars, nothing offered, and the
   alerts never depend on it. */
function confirmText(defendant, lang) {
  const who = String(defendant || "").split(/\s+/).slice(0, 3).join(" ");
  if (lang === "es") return "Bail Bond Release Center: Ya está inscrito para la notificación gratuita de salida de " + who +
    ". Le avisaremos por texto y correo electrónico en cuanto salga. Si desea, una reseña honesta en Google ayuda a otras familias: " +
    REVIEW_URL + " Urgente: 561-833-4388. Responda STOP para cancelar, HELP para ayuda.";
  return "Bail Bond Release Center: You're signed up for the free release notification for " + who +
    ". We'll text and email you the moment they're released. If you'd like, an honest Google review helps other families find help: " +
    REVIEW_URL + " Urgent: 561-833-4388. Reply STOP to opt out, HELP for help.";
}

async function sms(env, phone, message) {
  if (String(env.BBRC_SMS || "on").toLowerCase() === "off") return { ok: false, why: "BBRC_SMS is off" };
  if (!env.ALLO_API_KEY) return { ok: false, why: "ALLO_API_KEY not set" };
  let d = String(phone || "").replace(/\D/g, "");
  if (d.length === 11 && d[0] === "1") d = d.slice(1);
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

async function mark(env, id, sent) {
  try { await env.DB.prepare("UPDATE release_signups SET email_sent=? WHERE id=?").bind(sent ? 1 : 0, id).run(); }
  catch (e) { console.log("release-alerts: mark failed", String(e)); }
}

async function email(env, subject, text, replyTo) {
  if (!env.RESEND_API_KEY) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.FROM_ADDRESS || "Bail Bond Release Center <onboarding@resend.dev>",
        to: [String(env.AGENCY_BCC || "bailbondreleasecenter@gmail.com").trim()],
        reply_to: replyTo || undefined, subject, text
      })
    });
    return r.ok;
  } catch (_) { return false; }
}

const clean  = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n);
const digits = (v, n) => String(v == null ? "" : v).replace(/\D/g, "").slice(0, n);
const stamp  = t => new Date(Number(t)).toLocaleString("en-US", { timeZone: "America/New_York" });

/* A number nobody can dial is not a contact. Ten digits are formatted so
   the text can be tapped to call; anything else is passed through rather
   than mangled, because a partial number is still worth seeing. */
const tel = p => {
  const d = String(p == null ? "" : p).replace(/\D/g, "");
  if (d.length === 10) return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  if (d.length === 11 && d[0] === "1") return "(" + d.slice(1, 4) + ") " + d.slice(4, 7) + "-" + d.slice(7);
  return d ? String(p) : "";
};

const j = (o, s) => new Response(JSON.stringify(o), {
  status: s || 200,
  headers: { "content-type": "application/json", "cache-control": "no-store", "Access-Control-Allow-Origin": "*" }
});
