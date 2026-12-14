import { etParts } from "./et.js";

export const COSIGNER_MESSAGE =
  "Because this warrant is 6 months or older, someone will need to sign for you (a co-signer) before your walkthrough can be booked.";

export const COSIGNER_REQUIRED_FLAG = "CO-SIGNER REQUIRED (warrant 6+ months)";
export const WARRANT_DATE_UNKNOWN_FLAG = "warrant date unknown, check co-signer rule";

export const COSIGNER_ATTESTATION =
  "I agree to sign for this defendant. The full co-signer paperwork is the indemnitor application.";

/** Last calendar day of a UTC year/month. monthIndex is 0-based. */
function lastDayOfMonth(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/**
 * Subtract calendar months from a YYYY-MM-DD date.
 * Aug 31 minus 6 months is Feb 28, or Feb 29 in a leap year.
 */
export function subtractCalendarMonths(ymd, months) {
  const [year, month, day] = ymd.split("-").map(Number);
  const anchor = new Date(Date.UTC(year, month - 1 - months, 1));
  const targetYear = anchor.getUTCFullYear();
  const targetMonth = anchor.getUTCMonth();
  const dayOfMonth = Math.min(day, lastDayOfMonth(targetYear, targetMonth));
  const mm = String(targetMonth + 1).padStart(2, "0");
  const dd = String(dayOfMonth).padStart(2, "0");
  return `${targetYear}-${mm}-${dd}`;
}

export function isRealDate(ymd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ""))) return false;
  const [year, month, day] = ymd.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function parseWarrantDate(input, now = new Date()) {
  if (input == null || String(input).trim() === "") return { ok: true, value: null };
  const ymd = String(input).trim();
  if (!isRealDate(ymd)) return { ok: false, error: "Enter a real warrant date." };
  const today = etParts(now).date;
  if (ymd > today) return { ok: false, error: "The warrant date cannot be in the future." };
  return { ok: true, value: ymd };
}

/**
 * required when warrant_date <= today minus 6 calendar months in America/New_York.
 * A missing date is unknown and does not block. A future or impossible date is invalid.
 */
export function warrantAgeRule(warrantDate, now = new Date()) {
  if (warrantDate == null || String(warrantDate).trim() === "") {
    return { status: "unknown", flag: WARRANT_DATE_UNKNOWN_FLAG };
  }
  const parsed = parseWarrantDate(warrantDate, now);
  if (!parsed.ok) return { status: "invalid", error: parsed.error };
  const today = etParts(now).date;
  const threshold = subtractCalendarMonths(today, 6);
  if (parsed.value <= threshold) {
    return { status: "required", threshold, today, flag: COSIGNER_REQUIRED_FLAG, message: COSIGNER_MESSAGE };
  }
  return { status: "not_required", threshold, today, flag: "" };
}

export function cosignerComplete(app) {
  if (!app) return false;
  const name = String(app.cosigner_name || "").trim();
  const signature = String(app.cosigner_signature_name || "").trim();
  const email = String(app.cosigner_email || "").trim();
  const relationship = String(app.cosigner_relationship || "").trim();
  return name.split(/\s+/).length >= 2
    && signature.split(/\s+/).length >= 2
    && !!app.cosigner_mobile
    && /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)
    && relationship.length >= 2
    && (app.cosigner_attested === true || app.cosigner_attested === 1)
    && !!app.cosigner_signed_at;
}

export function coSignerGate(app, now = new Date()) {
  const rule = warrantAgeRule(app && app.warrant_issue_date, now);
  if (rule.status === "invalid") return { ok: false, status: 400, error: rule.error, code: "bad_warrant_date" };
  if (rule.status === "required" && !cosignerComplete(app)) {
    return { ok: false, status: 409, error: COSIGNER_MESSAGE, code: "cosigner_required", flag: rule.flag };
  }
  return null;
}
