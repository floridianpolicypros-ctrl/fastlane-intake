import { toE164 } from "./phones.js";

export const CONSENT_TEXT =
  "By checking this box I agree that Bail Bond Release Center of the Palm Beaches, Inc. may send text messages about this bail bond to the mobile number I entered, including with an automatic telephone dialing system. Message frequency varies. Message and data rates may apply. Reply STOP to cancel and HELP for help. Consent is not a condition of getting a bail bond.";

const PAY = new Set(["weekly", "biweekly", "semimonthly", "monthly"]);

function fail(error, fields) {
  return { ok: false, error, fields: fields || { form: error } };
}

function yearsBetween(dobYmd, now) {
  const [y, m, d] = dobYmd.split("-").map(Number);
  const today = now || new Date();
  let age = today.getUTCFullYear() - y;
  const mm = today.getUTCMonth() + 1;
  if (mm < m || (mm === m && today.getUTCDate() < d)) age -= 1;
  return age;
}

export function validateIdentity(body, now = new Date()) {
  const fields = {};
  const name = String(body.fullName || body.name || "").trim().replace(/\s+/g, " ");
  if (!/^[A-Za-z][A-Za-z .'-]{1,118}$/.test(name) || name.split(" ").filter(Boolean).length < 2) {
    fields.fullName = "Enter your first and last name.";
  }
  const dob = String(body.dob || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) fields.dob = "Enter your date of birth.";
  else {
    const parsed = new Date(`${dob}T12:00:00Z`);
    const today = now.toISOString().slice(0, 10);
    if (Number.isNaN(parsed.getTime()) || dob > today) fields.dob = "That date of birth is not valid.";
    else if (yearsBetween(dob, now) < 18) fields.dob = "Call (561) 833-4388. This form is for adults.";
    else if (yearsBetween(dob, now) > 110) fields.dob = "Check the date of birth.";
  }
  const mobile = toE164(body.mobile || body.phone);
  if (!mobile) fields.mobile = "Enter a 10-digit mobile number.";
  const consent = body.smsConsent;
  const consented = consent === true || consent === 1 || consent === "1" || consent === "yes" || consent === "on";
  if (!consented) {
    fields.smsConsent = "Text consent is required for this walkthrough. You can still call the office.";
  } else if (!CONSENT_TEXT.includes("STOP") || !CONSENT_TEXT.includes("HELP")) {
    fields.smsConsent = "Consent wording is incomplete.";
  }
  if (Object.keys(fields).length) return fail(Object.values(fields)[0], fields);
  return { ok: true, value: { fullName: name, dob, mobile } };
}

export function validateReferences(list, defendantMobile) {
  if (!Array.isArray(list) || list.length !== 3) return fail("Three references are required.");
  const phones = [];
  const people = [];
  for (let i = 0; i < 3; i++) {
    const r = list[i] || {};
    const name = String(r.name || "").trim().replace(/\s+/g, " ");
    const relationship = String(r.relationship || "").trim();
    const mobile = toE164(r.mobile || r.phone);
    const address = String(r.address || "").trim();
    const n = i + 1;
    if (name.split(" ").length < 2) return fail(`Reference ${n} needs a first and last name.`);
    if (relationship.length < 2 || relationship.length > 40) return fail(`Reference ${n} needs a relationship.`);
    if (!mobile) return fail(`Reference ${n} needs a mobile number.`);
    if (address.length < 5 || address.length > 200) return fail(`Reference ${n} needs an address.`);
    if (mobile === defendantMobile) return fail(`Reference ${n} cannot use your mobile number.`);
    if (phones.includes(mobile)) return fail("Each reference needs a different mobile number.");
    phones.push(mobile);
    people.push({ slot: n, name, relationship, mobile, address });
  }
  return { ok: true, value: people };
}

export function validateVehicle(body) {
  const mode = body.mode || body.vehicleMode;
  if (mode === "none") return { ok: true, value: { mode: "none" } };
  if (mode === "photo") return { ok: true, value: { mode: "photo" } };
  if (mode !== "typed") return fail("Choose a plate photo, type the vehicle, or mark no vehicle.");
  const plate = String(body.plate || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const state = String(body.plateState || body.state || "").trim().toUpperCase();
  const make = String(body.make || "").trim();
  const model = String(body.model || "").trim();
  const color = String(body.color || "").trim();
  if (plate.length < 2 || plate.length > 8) return fail("Enter the license plate.");
  if (!/^[A-Z]{2}$/.test(state)) return fail("Enter the plate state as two letters.");
  if (!make || !model || !color) return fail("Enter the make, model, and color.");
  return { ok: true, value: { mode: "typed", plate, plateState: state, make, model, color } };
}

export function validateEmployment(body) {
  const mode = body.mode;
  if (mode === "unemployed" || mode === "self_employed") return { ok: true, value: { mode } };
  if (mode !== "employed") return fail("Tell us if you are employed, self-employed, or unemployed.");
  const employer = String(body.employer || "").trim();
  const address = String(body.address || "").trim();
  const phone = toE164(body.phone);
  const title = String(body.title || "").trim();
  const supervisor = String(body.supervisor || "").trim();
  const tenure = String(body.tenure || "").trim();
  const paySchedule = String(body.paySchedule || "").trim();
  if (employer.length < 2) return fail("Enter the employer.");
  if (address.length < 5) return fail("Enter the employer address.");
  if (!phone) return fail("Enter the employer phone.");
  if (title.length < 2) return fail("Enter your job title.");
  if (supervisor.length < 2) return fail("Enter your supervisor.");
  if (tenure.length < 1) return fail("Enter how long you have worked there.");
  if (!PAY.has(paySchedule)) return fail("Choose a pay schedule.");
  return {
    ok: true,
    value: { mode, employer, address, phone, title, supervisor, tenure, paySchedule },
  };
}

function httpUrl(s) {
  if (!s) return "";
  try {
    const u = new URL(String(s).trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString().slice(0, 300);
  } catch {
    return null;
  }
}

export function validateSocial(body) {
  if (body.noSocial === true || body.noSocial === "1" || body.noSocial === 1) {
    return { ok: true, value: { noSocial: true, profiles: [] } };
  }
  const profiles = Array.isArray(body.profiles) ? body.profiles : [];
  if (!profiles.length) return fail("Add a social profile, or mark that you do not use social media.");
  if (profiles.length > 8) return fail("Eight profiles is the limit. Call the office if you have more.");
  const clean = [];
  for (let i = 0; i < profiles.length; i++) {
    const p = profiles[i] || {};
    const profileName = String(p.profileName || p.name || "").trim();
    if (profileName.length < 2) return fail(`Profile ${i + 1} needs the name on that account.`);
    const profileUrl = httpUrl(p.profileUrl || p.url || "");
    if ((p.profileUrl || p.url) && !profileUrl) return fail(`Profile ${i + 1} needs a full http or https link, or leave it blank.`);
    clean.push({ profileName: profileName.slice(0, 80), profileUrl });
  }
  return { ok: true, value: { noSocial: false, profiles: clean } };
}

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const KINDS = new Set(["id_front", "id_back", "selfie", "social", "plate"]);

export function sniffImage(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length < 12) return "";
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46) return "image/webp";
  const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && /heic|heif|mif1|msf1/.test(brand)) {
    return "image/heic";
  }
  return "";
}

export function validateUpload({ kind, type, size, bytes }) {
  if (!KINDS.has(kind)) return fail("That file does not belong on this form.");
  if (!size || size > 8 * 1024 * 1024) return fail("Each photo has to be under 8 MB.");
  const sniffed = sniffImage(bytes);
  const declared = ALLOWED_TYPES.has(type) ? type : "";
  const contentType = sniffed || declared;
  if (!contentType) return fail("Upload a photo (JPEG, PNG, WebP, or HEIC).");
  return { ok: true, contentType };
}

export function missingPieces(app, uploads) {
  const missing = [];
  if (!app.full_name || !app.mobile || !app.sms_consent) missing.push("identity");
  if (!app.warrant_status || app.warrant_status === "pending") missing.push("warrant");
  const kinds = new Set((uploads || []).map((u) => u.kind));
  if (!kinds.has("id_front")) missing.push("id_front");
  if (!kinds.has("id_back")) missing.push("id_back");
  if (!kinds.has("selfie")) missing.push("selfie");
  if (!app.vehicle) missing.push("vehicle");
  else if (app.vehicle.mode === "photo" && !kinds.has("plate")) missing.push("plate");
  if (!app.employment) missing.push("employment");
  if (app.no_social !== 1 && app.no_social !== true) {
    const profiles = (app.social && app.social.profiles) || [];
    if (!profiles.length) missing.push("social");
    const socials = (uploads || []).filter((u) => u.kind === "social");
    if (profiles.length && socials.length < profiles.length) missing.push("social_photo");
  }
  const refCount = app.reference_count ?? app.references?.length ?? 0;
  if (refCount < 3) missing.push("references");
  if (!app.premium_cents) missing.push("bond");
  return missing;
}
