const JSON_FIELDS = ["vehicle_json", "employment_json", "social_json", "offer_json", "booked_slot_json"];

export const APP_COLUMNS = [
  "updated_at", "status", "full_name", "dob", "mobile", "sms_consent", "consent_text", "consent_at",
  "sms_opt_out", "warrant_opt_in", "warrant_status", "warrant_deadline_at", "warrant_issue_date", "case_number", "charge",
  "cosigner_name", "cosigner_mobile", "cosigner_email", "cosigner_relationship", "cosigner_signature_name",
  "cosigner_attested", "cosigner_signed_at", "cosigner_flag",
  "bond_amount_cents", "bond_source", "agent_flagged", "agent_flag_reason", "timeout_notified",
  "vehicle_json", "employment_json", "social_json", "no_social", "pay_method", "premium_cents",
  "receipt_no", "payment_status", "clover_checkout_id", "clover_checkout_url", "zelle_code",
  "booking_unlocked", "offer_json", "booked_slot_json", "booked_agent_id", "arrival_at",
  "reminder_sent_at", "packet_sent_at",
];

const COLUMN_SET = new Set(["id", "created_at", ...APP_COLUMNS]);

export function pickColumns(patch) {
  const out = {};
  for (const [k, v] of Object.entries(patch || {})) {
    if (!COLUMN_SET.has(k) || k === "id") continue;
    if (v === undefined) continue;
    out[k] = v === true ? 1 : v === false ? 0 : v;
  }
  return out;
}

function parseJson(s) {
  if (s == null || s === "") return null;
  if (typeof s === "object") return s;
  try { return JSON.parse(s); } catch { return null; }
}

export function hydrate(row) {
  if (!row) return null;
  const app = { ...row };
  app.vehicle = parseJson(row.vehicle_json);
  app.employment = parseJson(row.employment_json);
  app.social = parseJson(row.social_json);
  app.offer = parseJson(row.offer_json);
  app.booked_slot = parseJson(row.booked_slot_json);
  for (const f of JSON_FIELDS) delete app[f];
  for (const flag of ["sms_consent", "sms_opt_out", "agent_flagged", "timeout_notified", "no_social", "booking_unlocked", "cosigner_attested"]) {
    app[flag] = app[flag] === 1 || app[flag] === true;
  }
  return app;
}
