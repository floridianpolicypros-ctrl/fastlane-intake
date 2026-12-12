-- Cloudflare D1 schema: BBRC Review-to-Release Notification
CREATE TABLE IF NOT EXISTS reviews (
  review_id TEXT PRIMARY KEY, place_id TEXT, reviewer_display_name TEXT, star_rating INTEGER,
  review_timestamp TEXT, review_text TEXT, received_at TEXT
);
-- Client roster: filled ONLY from Allo (contacts/SMS webhooks) and Clover (customers/payments). Never BailBooks.
CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT, full_name TEXT NOT NULL, phone TEXT, email TEXT,
  source TEXT NOT NULL CHECK (source IN ('allo','clover')), last_activity_at TEXT NOT NULL
);
-- "BBRC Review-to-Alert Queue"
CREATE TABLE IF NOT EXISTS review_alert_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT, timestamp TEXT, review_id TEXT, display_name TEXT,
  star_rating INTEGER, status TEXT, reason TEXT, candidates TEXT, resolved_by TEXT, resolved_at TEXT
);
CREATE TABLE IF NOT EXISTS invites (
  phone TEXT PRIMARY KEY, first_name TEXT, review_id TEXT, status TEXT, sent_at TEXT
);
CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, subscriber_name TEXT, phone TEXT, email TEXT, defendant_name TEXT,
  county TEXT, booking_number TEXT, consent_at TEXT, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS watches (
  id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT, email TEXT, subscriber_name TEXT, defendant_name TEXT,
  defendant_key TEXT, county TEXT, booking_number TEXT, state TEXT, last_status TEXT,
  seen_in_custody INTEGER DEFAULT 0, last_checked_at TEXT, notified_at TEXT
);
CREATE TABLE IF NOT EXISTS opt_outs (phone TEXT PRIMARY KEY, at TEXT);
CREATE TABLE IF NOT EXISTS alerts_sent (k TEXT PRIMARY KEY, at TEXT);
CREATE INDEX IF NOT EXISTS idx_watch_state ON watches(state);
CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(full_name);
