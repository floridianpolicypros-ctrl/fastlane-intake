// Fixed business facts for Bail Bond Release Center of the Palm Beaches, Inc.
export const BBRC = {
  legalName: "Bail Bond Release Center of the Palm Beaches, Inc.",
  dba: "24 Hour Bail Bonds Near Me",
  license: "P204302",
  office: "800 S. Congress Ave, West Palm Beach, FL 33406",
  phone: "561-833-4388",
  mainEmail: "bailbondreleasecenter@gmail.com",
  placeId: "ChIJYeY519zX2IgR_AjEudrNCLA",
  cid: "12684614689792198908",
  alloFrom: "+15618780233",
  carlosCell: "+15615318622",
  optInUrl: "https://www.24hourbailbondsnearme.com/release-alerts",
  indemnitorUrl: "www.24hourbailbondsnearme.com/indemnitor",
  consentText:
    "I consent to automated text and email alerts about my release status, including court and jail updates, sent by Bail Bond Release Center.",
  optInSubjectTag: "[BBRC Release Alerts]",
  gbpEmailSender: "businessprofile-noreply@google.com",
};

// How far back a client counts as "active/recent" for review matching.
export const CLIENT_RECENCY_DAYS = 180;

// Opt-in invites (non-consented numbers) only go out 8am-8pm Eastern.
export const INVITE_WINDOW = { startHour: 8, endHour: 20, tz: "America/New_York" };

// HARD GUARDRAIL. Any outbound request whose host matches this is refused at runtime.
export const BLOCKED_HOST_PATTERN = /bail\s*books|bailbooks/i;
