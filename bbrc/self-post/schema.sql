-- Self-post walkthrough. Private D1. No public access.
-- Sensitive personal information under Florida statute 501.171.
-- Retention is enforced by the cron worker (SELF_POST_RETENTION_DAYS, default 365).

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL,
  full_name TEXT,
  dob TEXT,
  mobile TEXT,
  sms_consent INTEGER NOT NULL DEFAULT 0,
  consent_text TEXT,
  consent_at TEXT,
  sms_opt_out INTEGER NOT NULL DEFAULT 0,
  warrant_opt_in INTEGER,
  warrant_status TEXT,
  warrant_deadline_at TEXT,
  warrant_issue_date TEXT,
  case_number TEXT,
  charge TEXT,
  cosigner_name TEXT,
  cosigner_mobile TEXT,
  cosigner_email TEXT,
  cosigner_relationship TEXT,
  cosigner_signature_name TEXT,
  cosigner_attested INTEGER NOT NULL DEFAULT 0,
  cosigner_signed_at TEXT,
  cosigner_flag TEXT,
  bond_amount_cents INTEGER,
  bond_source TEXT,
  agent_flagged INTEGER NOT NULL DEFAULT 0,
  agent_flag_reason TEXT,
  timeout_notified INTEGER NOT NULL DEFAULT 0,
  vehicle_json TEXT,
  employment_json TEXT,
  social_json TEXT,
  no_social INTEGER NOT NULL DEFAULT 0,
  pay_method TEXT,
  premium_cents INTEGER,
  receipt_no TEXT,
  payment_status TEXT,
  clover_checkout_id TEXT,
  clover_checkout_url TEXT,
  zelle_code TEXT,
  booking_unlocked INTEGER NOT NULL DEFAULT 0,
  offer_json TEXT,
  booked_slot_json TEXT,
  booked_agent_id TEXT,
  arrival_at TEXT,
  reminder_sent_at TEXT,
  packet_sent_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_app_mobile ON applications(mobile);
CREATE INDEX IF NOT EXISTS idx_app_receipt ON applications(receipt_no);
CREATE INDEX IF NOT EXISTS idx_app_payment ON applications(payment_status);

CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  content_type TEXT,
  byte_size INTEGER,
  profile_name TEXT,
  profile_url TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_uploads_app ON uploads(application_id);

CREATE TABLE IF NOT EXISTS reference_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id TEXT NOT NULL,
  slot INTEGER NOT NULL,
  name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  mobile TEXT NOT NULL,
  address TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_refs_app ON reference_contacts(application_id);

CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);

-- Louis's window is fixed in code (Mon–Sat, 1:30 / 2:00 / 2:30 PM ET, window ends 2:45).
-- Maurice, Silvia, and Marisa have no hours until a TIMES var or a confirmed row exists.
-- Names are exactly Louis, Maurice, Silvia, Marisa. Phones stay in env, not in this table.
INSERT OR IGNORE INTO agents (id, name, role, active) VALUES
  ('louis', 'Louis', 'bookable', 1),
  ('maurice', 'Maurice', 'bookable', 1),
  ('silvia', 'Silvia', 'bookable', 1),
  ('marisa', 'Marisa', 'bookable', 1),
  ('carlos', 'Carlos', 'notify', 1);

CREATE TABLE IF NOT EXISTS agent_slots (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL,
  weekday INTEGER NOT NULL,
  start_minute INTEGER NOT NULL,
  confirmed INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL UNIQUE,
  slot_key TEXT NOT NULL UNIQUE,
  agent_id TEXT NOT NULL,
  service_date TEXT NOT NULL,
  start_minute INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS receipt_counter (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  n INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS approvals (
  token TEXT PRIMARY KEY,
  application_id TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  decided_at TEXT
);

CREATE TABLE IF NOT EXISTS zelle_events (
  id TEXT PRIMARY KEY,
  gmail_id TEXT,
  received_at TEXT NOT NULL,
  amount_cents INTEGER,
  sender_name TEXT,
  memo TEXT,
  raw_subject TEXT,
  matched_application_id TEXT,
  match_result TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_zelle_gmail ON zelle_events(gmail_id) WHERE gmail_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS warrant_tasks (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  resolved_at TEXT
);

CREATE TABLE IF NOT EXISTS outbound_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id TEXT,
  channel TEXT NOT NULL,
  to_addr TEXT,
  subject TEXT,
  body TEXT,
  status TEXT NOT NULL,
  reason TEXT,
  created_at TEXT NOT NULL
);
