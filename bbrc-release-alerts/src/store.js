// Two stores with the same interface: MemoryStore for tests, D1Store for Cloudflare D1.

export class MemoryStore {
  constructor() {
    this.reviews = new Map(); this.clients = []; this.queue = []; this.invites = new Map();
    this.subs = []; this.watches = []; this.optOuts = new Set(); this.alerted = new Set(); this.nextId = 1;
  }
  async hasReview(id) { return this.reviews.has(id); }
  async saveReview(r) { this.reviews.set(r.review_id, r); }
  async listClients() { return this.clients; }
  async addQueue(row) { this.queue.push(row); }
  async isOptedIn(phone) { return this.subs.some((s) => s.phone === phone && s.active !== false); }
  async isOptedOut(phone) { return this.optOuts.has(phone); }
  async wasInvited(phone) { return this.invites.has(phone); }
  async addInvite(inv) { this.invites.set(inv.phone, inv); }
  async listPendingInvites() { return [...this.invites.values()].filter((i) => i.status === "PENDING"); }
  async updateInvite(phone, f) { Object.assign(this.invites.get(phone), f); }
  async addSubscription(s) { this.subs.push({ ...s, active: true }); }
  async addWatch(w) { this.watches.push({ ...w, id: this.nextId++ }); }
  async listActiveWatches() { return this.watches.filter((w) => w.state === "ACTIVE_WATCH"); }
  async updateWatch(id, f) { Object.assign(this.watches.find((w) => w.id === id), f); }
  async addOptOut(phone) { this.optOuts.add(phone); }
  async deactivateByPhone(phone) {
    this.subs.filter((s) => s.phone === phone).forEach((s) => (s.active = false));
    this.watches.filter((w) => w.phone === phone && w.state === "ACTIVE_WATCH").forEach((w) => (w.state = "OPTED_OUT"));
  }
  async wasAlerted(k) { return this.alerted.has(k); }
  async markAlerted(k) { this.alerted.add(k); }
}

export class D1Store {
  constructor(db) { this.db = db; }
  q(sql, ...b) { return this.db.prepare(sql).bind(...b); }
  async hasReview(id) { return !!(await this.q("SELECT 1 FROM reviews WHERE review_id=?", id).first()); }
  async saveReview(r) {
    await this.q("INSERT INTO reviews (review_id,place_id,reviewer_display_name,star_rating,review_timestamp,review_text,received_at) VALUES (?,?,?,?,?,?,?)",
      r.review_id, r.place_id, r.reviewer_display_name, r.star_rating, r.review_timestamp, r.review_text, r.received_at).run();
  }
  async listClients() { return (await this.q("SELECT full_name,phone,email,source,last_activity_at FROM clients").all()).results; }
  async addQueue(x) {
    await this.q("INSERT INTO review_alert_queue (timestamp,review_id,display_name,star_rating,status,reason,candidates) VALUES (?,?,?,?,?,?,?)",
      x.timestamp, x.review_id ?? null, x.display_name ?? null, x.star_rating ?? null, x.status, x.reason ?? null, x.candidates ?? null).run();
  }
  async isOptedIn(p) { return !!(await this.q("SELECT 1 FROM subscriptions WHERE phone=? AND active=1", p).first()); }
  async isOptedOut(p) { return !!(await this.q("SELECT 1 FROM opt_outs WHERE phone=?", p).first()); }
  async wasInvited(p) { return !!(await this.q("SELECT 1 FROM invites WHERE phone=?", p).first()); }
  async addInvite(i) { await this.q("INSERT INTO invites (phone,first_name,review_id,status) VALUES (?,?,?,?)", i.phone, i.first_name, i.review_id, i.status).run(); }
  async listPendingInvites() { return (await this.q("SELECT * FROM invites WHERE status='PENDING'").all()).results; }
  async updateInvite(p, f) { await this.q("UPDATE invites SET status=?, sent_at=COALESCE(?,sent_at) WHERE phone=?", f.status, f.sent_at ?? null, p).run(); }
  async addSubscription(s) {
    await this.q("INSERT INTO subscriptions (subscriber_name,phone,email,defendant_name,county,booking_number,consent_at,active) VALUES (?,?,?,?,?,?,?,1)",
      s.subscriber_name, s.phone, s.email, s.defendant_name, s.county, s.booking_number, s.consent_at).run();
  }
  async addWatch(w) {
    await this.q("INSERT INTO watches (phone,email,subscriber_name,defendant_name,defendant_key,county,booking_number,state,seen_in_custody) VALUES (?,?,?,?,?,?,?,?,0)",
      w.phone, w.email, w.subscriber_name, w.defendant_name, w.defendant_key, w.county, w.booking_number, w.state).run();
  }
  async listActiveWatches() { return (await this.q("SELECT * FROM watches WHERE state='ACTIVE_WATCH'").all()).results; }
  async updateWatch(id, f) {
    const cols = Object.keys(f);
    await this.q(`UPDATE watches SET ${cols.map((c) => `${c}=?`).join(",")} WHERE id=?`, ...cols.map((c) => f[c]), id).run();
  }
  async addOptOut(p, at) { await this.q("INSERT OR IGNORE INTO opt_outs (phone,at) VALUES (?,?)", p, at).run(); }
  async deactivateByPhone(p) {
    await this.q("UPDATE subscriptions SET active=0 WHERE phone=?", p).run();
    await this.q("UPDATE watches SET state='OPTED_OUT' WHERE phone=? AND state='ACTIVE_WATCH'", p).run();
  }
  async wasAlerted(k) { return !!(await this.q("SELECT 1 FROM alerts_sent WHERE k=?", k).first()); }
  async markAlerted(k, at) { await this.q("INSERT OR IGNORE INTO alerts_sent (k,at) VALUES (?,?)", k, new Date(at).toISOString()).run(); }
}
