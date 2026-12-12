/* ============================================================
   WARRANT CHECK / BOOKING ALERT / NO-BOND WATCH  —  /api/watch
   Intake for /warrant-check. Emails every request to the agency
   (AGENCY_BCC, default bailbondreleasecenter@gmail.com) with the
   subject format the office automation filters on:
     [BBRC Watch] {WatchType} - {SubjectFullName} - {County}
   Body is plain "Field: Value" lines. Also pushes the short text
   alert (Zapier SMS bridge) and Telegram, same as /api/warrant.
   ============================================================ */

const TYPES = ["Active Warrant Check", "Jail Booking Alert", "No-Bond Watch"];
const COUNTIES = ["Palm Beach County", "Martin County", "St. Lucie County", "Broward County", "Miami-Dade County", "Other Florida County"];
const RELS = ["Self", "Family", "Friend"];
const CHARGES = ["Traffic / Minor Non-Violent", "DUI", "Domestic Violence / Violent", "Felony / VOP", "Unsure"];

export async function onRequestPost(context) {
  const { request, env } = context;
  let b; try { b = await request.json(); } catch { return j({ ok: false, error: "Bad JSON" }, 400); }

  const f = {
    watchType: clean(b.watchType, 40), firstName: clean(b.firstName, 60), middleName: clean(b.middleName, 60),
    lastName: clean(b.lastName, 60), dob: clean(b.dob, 12), county: clean(b.county, 40),
    caseNumber: clean(b.caseNumber, 60), requesterName: clean(b.requesterName, 120),
    relationship: clean(b.relationship, 20), warrantDate: clean(b.warrantDate, 12),
    chargeCategory: clean(b.chargeCategory, 40), phone: clean(b.phone, 30), email: clean(b.email, 160).toLowerCase()
  };
  const missing = ["firstName","lastName","dob","requesterName","phone","email"].filter(k => !f[k]);
  if (!TYPES.includes(f.watchType)) missing.push("watchType");
  if (!COUNTIES.includes(f.county)) missing.push("county");
  if (!RELS.includes(f.relationship)) missing.push("relationship");
  // Older pages sent no charge category; treat a blank one as Unsure.
  if (!f.chargeCategory) f.chargeCategory = "Unsure";
  if (!CHARGES.includes(f.chargeCategory)) missing.push("chargeCategory");
  if (f.warrantDate && !/^\d{4}-\d{2}-\d{2}$/.test(f.warrantDate)) missing.push("warrantDate");
  if (missing.length) return j({ ok: false, error: "Missing: " + missing.join(", ") }, 400);
  if (b.consent !== true) return j({ ok: false, error: "Consent is required." }, 400);

  const full = [f.firstName, f.middleName, f.lastName].filter(Boolean).join(" ");
  const subject = "[BBRC Watch] " + f.watchType + " - " + full + " - " + f.county;
  const ts = stamp(Date.now()) + " ET";
  const phone = tel(f.phone) || f.phone;
  /* One "Key: Value" per line. The first block uses the key names the
     office Gmail listener parses; the second keeps the original keys so
     anything built on them keeps working. */
  const text = [
    "Watch Type: " + f.watchType,
    "Subject Name: " + full,
    "DOB: " + f.dob,
    "County: " + f.county,
    "Approx Warrant Date: " + (f.warrantDate || ""),
    "Charge Category: " + f.chargeCategory,
    "Case Number: " + (f.caseNumber || ""),
    "Requester Name: " + f.requesterName,
    "Requester Phone: " + phone,
    "Requester Email: " + f.email,
    "Disclaimer Accepted: Yes",
    "Submitted Timestamp ET: " + ts,
    "",
    "Subject First Name: " + f.firstName,
    "Subject Middle Name: " + (f.middleName || ""),
    "Subject Last Name: " + f.lastName,
    "Date of Birth: " + f.dob,
    "Case or Booking Number: " + (f.caseNumber || ""),
    "Relationship: " + f.relationship,
    "Mobile Phone: " + (tel(f.phone) || f.phone),
    "Email: " + f.email,
    "Required Opt-In: Yes",
    "Submitted Timestamp: " + ts
  ].join("\n");

  const sent = await email(env, subject, text, f.email);
  context.waitUntil(push(env, subject + " - call " + (tel(f.phone) || f.phone), text));
  if (!sent) return j({ ok: false, error: "Could not send. Please call 561-833-4388." }, 502);
  return j({ ok: true });
}

export const onRequestGet = () => j({ ok: true, endpoint: "watch" });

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

async function push(env, subject, text) {
  await textAlert(env, subject, text);
  await telegram(env, subject, text);
}

const ALERT_SOURCE = "WATCH";
async function textAlert(env, subject, detail) {
  if (!env.ALERT_SMS_TO || !env.RESEND_API_KEY) return;
  try {
    const line = ("BBRC " + ALERT_SOURCE + ": " + String(subject || "alert")).replace(/\s+/g, " ").slice(0, 150);
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.FROM_ADDRESS || "Bail Bond Release Center <onboarding@resend.dev>",
        to: [String(env.ALERT_SMS_TO).trim()], subject: line, text: String(detail || "").slice(0, 900)
      }),
      signal: AbortSignal.timeout(3000)
    });
  } catch (_) {}
}
async function telegram(env, subject, text) {
  if (!env.TELEGRAM_BOT_TOKEN) return;
  if (!env.TELEGRAM_CHAT_ID) return;
  try {
    await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: String(env.TELEGRAM_CHAT_ID),
        text: (subject + "\n\n" + text).slice(0, 4000),
        disable_web_page_preview: true
      })
    });
  } catch (_) {}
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
