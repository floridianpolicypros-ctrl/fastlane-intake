/* ============================================================
   RELEASE ALERTS SIGN-UP  —  /api/release-alerts
   Intake for /release-alerts. Emails each sign-up to the agency
   (AGENCY_BCC, default bailbondreleasecenter@gmail.com) as plain
   "Key: Value" lines, subject:
     [BBRC Release Alerts] {Defendant Name} - {County}
   The office bot reads these and sends the alerts. This endpoint
   does not send any texts itself.
   ============================================================ */

const COUNTIES = ["Palm Beach County", "Martin County", "St. Lucie County", "Broward County", "Miami-Dade County"];
// Exact wording shown next to the required checkbox. Keep in sync with release-alerts.html.
const CONSENT_TEXT = "I consent to automated text and email alerts about my release status, including court and jail updates, sent by Bail Bond Release Center.";

export async function onRequestPost(context) {
  const { request, env } = context;
  let b; try { b = await request.json(); } catch { return j({ ok: false, error: "Bad JSON" }, 400); }

  const f = {
    defendantName: clean(b.defendantName, 120), dob: clean(b.dob, 12), bookingNumber: clean(b.bookingNumber, 60),
    county: clean(b.county, 40), subscriberName: clean(b.subscriberName, 120), phone: clean(b.phone, 30),
    email: clean(b.email, 160).toLowerCase()
  };
  const missing = ["defendantName", "subscriberName", "phone", "email"].filter(k => !f[k]);
  if (!f.dob && !f.bookingNumber) missing.push("dob or bookingNumber");
  if (f.dob && !/^\d{4}-\d{2}-\d{2}$/.test(f.dob)) missing.push("dob");
  if (!COUNTIES.includes(f.county)) missing.push("county");
  if (missing.length) return j({ ok: false, error: "Missing: " + missing.join(", ") }, 400);
  if (b.consent !== true) return j({ ok: false, error: "Release-alert consent is required." }, 400);
  const marketing = b.marketing === true;

  const phone = tel(f.phone) || f.phone;
  const subject = "[BBRC Release Alerts] " + f.defendantName + " - " + f.county;
  const text = [
    "Signup Type: Release Alerts",
    "Defendant Name: " + f.defendantName,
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
    "Signup IP: " + (request.headers.get("CF-Connecting-IP") || ""),
    "User Agent: " + clean(request.headers.get("User-Agent"), 200),
    "Submitted Timestamp ET: " + stamp(Date.now()) + " ET"
  ].join("\n");

  const sent = await email(env, subject, text, f.email);
  if (!sent) return j({ ok: false, error: "Could not send. Please call 561-833-4388." }, 502);
  return j({ ok: true });
}

export const onRequestGet = () => j({ ok: true, endpoint: "release-alerts" });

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
