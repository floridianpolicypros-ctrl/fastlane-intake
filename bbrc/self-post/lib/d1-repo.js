import { SlotTaken } from "./memory-repo.js";
import { hydrate, pickColumns, APP_COLUMNS } from "./row.js";

function isConstraint(err) {
  const msg = String(err && (err.message || err));
  return /SQLITE_CONSTRAINT|UNIQUE/i.test(msg);
}

export class D1Repo {
  constructor(db) { this.db = db; }

  async insertApplication(row) {
    const cols = ["id", "created_at", ...APP_COLUMNS.filter((c) => row[c] !== undefined)];
    const vals = cols.map((c) => (row[c] === true ? 1 : row[c] === false ? 0 : row[c]));
    const marks = cols.map(() => "?").join(", ");
    await this.db.prepare(`INSERT INTO applications (${cols.join(", ")}) VALUES (${marks})`).bind(...vals).run();
  }

  async updateApplication(id, patch) {
    const picked = pickColumns(patch);
    const keys = Object.keys(picked);
    if (!keys.length) return;
    await this.db.prepare(`UPDATE applications SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`)
      .bind(...keys.map((k) => picked[k]), id).run();
  }

  async getApplication(id) {
    return hydrate(await this.db.prepare("SELECT * FROM applications WHERE id = ?").bind(id).first());
  }

  async findByReceipt(receipt) {
    return hydrate(await this.db.prepare("SELECT * FROM applications WHERE receipt_no = ?").bind(receipt).first());
  }

  async findLatestByMobile(mobile) {
    return hydrate(await this.db.prepare(
      "SELECT * FROM applications WHERE mobile = ? ORDER BY updated_at DESC LIMIT 1",
    ).bind(mobile).first());
  }

  async listByPaymentStatus(status) {
    const res = await this.db.prepare("SELECT * FROM applications WHERE payment_status = ?").bind(status).all();
    return (res.results || []).map(hydrate);
  }

  async applicationsOlderThan(iso) {
    const res = await this.db.prepare("SELECT * FROM applications WHERE created_at < ?").bind(iso).all();
    return (res.results || []).map(hydrate);
  }

  async deleteApplication(id) {
    const statements = [
      "DELETE FROM uploads WHERE application_id = ?",
      "DELETE FROM reference_contacts WHERE application_id = ?",
      "DELETE FROM outbound_log WHERE application_id = ?",
      "DELETE FROM approvals WHERE application_id = ?",
      "DELETE FROM bookings WHERE application_id = ?",
      "DELETE FROM warrant_tasks WHERE application_id = ?",
      "DELETE FROM zelle_events WHERE matched_application_id = ?",
      "DELETE FROM applications WHERE id = ?",
    ];
    for (const sql of statements) await this.db.prepare(sql).bind(id).run();
  }

  async insertUpload(row) {
    await this.db.prepare(
      "INSERT INTO uploads (id, application_id, kind, r2_key, content_type, byte_size, profile_name, profile_url, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    ).bind(row.id, row.application_id, row.kind, row.r2_key, row.content_type, row.byte_size, row.profile_name || null, row.profile_url || null, row.created_at).run();
  }

  async listUploads(appId) {
    const res = await this.db.prepare("SELECT * FROM uploads WHERE application_id = ? ORDER BY created_at").bind(appId).all();
    return res.results || [];
  }

  async replaceReferences(appId, people) {
    await this.db.prepare("DELETE FROM reference_contacts WHERE application_id = ?").bind(appId).run();
    for (const p of people) {
      await this.db.prepare(
        "INSERT INTO reference_contacts (application_id, slot, name, relationship, mobile, address) VALUES (?,?,?,?,?,?)",
      ).bind(appId, p.slot, p.name, p.relationship, p.mobile, p.address).run();
    }
  }

  async listReferences(appId) {
    const res = await this.db.prepare("SELECT * FROM reference_contacts WHERE application_id = ? ORDER BY slot").bind(appId).all();
    return res.results || [];
  }

  async nextReceiptNumber() {
    await this.db.prepare("INSERT INTO receipt_counter (id, n) VALUES (1, 0) ON CONFLICT(id) DO NOTHING").run();
    const row = await this.db.prepare("UPDATE receipt_counter SET n = n + 1 WHERE id = 1 RETURNING n").first();
    return row.n;
  }

  async addOutbound(row) {
    await this.db.prepare(
      "INSERT INTO outbound_log (application_id, channel, to_addr, subject, body, status, reason, created_at) VALUES (?,?,?,?,?,?,?,?)",
    ).bind(row.application_id || null, row.channel, row.to_addr || null, row.subject || null, row.body || "", row.status, row.reason || null, row.created_at).run();
  }

  async listOutbound(appId) {
    const res = await this.db.prepare("SELECT * FROM outbound_log WHERE application_id = ? ORDER BY id").bind(appId).all();
    return res.results || [];
  }

  async insertZelleEvent(row) {
    await this.db.prepare(
      "INSERT INTO zelle_events (id, gmail_id, received_at, amount_cents, sender_name, memo, raw_subject, matched_application_id, match_result) VALUES (?,?,?,?,?,?,?,?,?)",
    ).bind(row.id, row.gmail_id || null, row.received_at, row.amount_cents ?? null, row.sender_name || null, row.memo || null, row.raw_subject || null, row.matched_application_id || null, row.match_result).run();
  }

  async hasZelleGmailId(gmailId) {
    if (!gmailId) return false;
    const row = await this.db.prepare("SELECT id FROM zelle_events WHERE gmail_id = ?").bind(gmailId).first();
    return !!row;
  }

  async insertApproval(row) {
    await this.db.prepare(
      "INSERT INTO approvals (token, application_id, status, created_at, decided_at) VALUES (?,?,?,?,?)",
    ).bind(row.token, row.application_id, row.status, row.created_at, row.decided_at || null).run();
  }

  async getApproval(token) {
    return this.db.prepare("SELECT * FROM approvals WHERE token = ?").bind(token).first();
  }

  async updateApproval(token, patch) {
    await this.db.prepare("UPDATE approvals SET status = ?, decided_at = ? WHERE token = ?")
      .bind(patch.status, patch.decided_at || null, token).run();
  }

  async insertBooking(row) {
    try {
      await this.db.prepare(
        "INSERT INTO bookings (id, application_id, slot_key, agent_id, service_date, start_minute, created_at) VALUES (?,?,?,?,?,?,?)",
      ).bind(row.id, row.application_id, row.slot_key, row.agent_id, row.service_date, row.start_minute, row.created_at).run();
    } catch (err) {
      if (isConstraint(err)) throw new SlotTaken();
      throw err;
    }
  }

  async listBookings() {
    const res = await this.db.prepare("SELECT * FROM bookings").all();
    return res.results || [];
  }

  async listSlots() {
    const res = await this.db.prepare(
      "SELECT s.agent_id AS agentId, a.name AS agentName, s.weekday, s.start_minute AS startMinute, s.confirmed FROM agent_slots s JOIN agents a ON a.id = s.agent_id WHERE a.active = 1",
    ).all();
    return res.results || [];
  }

  async insertSlot(row) {
    await this.db.prepare(
      "INSERT INTO agent_slots (id, agent_id, weekday, start_minute, confirmed) VALUES (?,?,?,?,?)",
    ).bind(row.id, row.agentId, row.weekday, row.startMinute, row.confirmed ? 1 : 0).run();
  }

  async insertWarrantTask(row) {
    await this.db.prepare(
      "INSERT INTO warrant_tasks (id, application_id, status, created_at, resolved_at) VALUES (?,?,?,?,?)",
    ).bind(row.id, row.application_id, row.status, row.created_at, row.resolved_at || null).run();
  }

  async getWarrantTask(id) {
    return this.db.prepare("SELECT * FROM warrant_tasks WHERE id = ?").bind(id).first();
  }

  async updateWarrantTask(id, patch) {
    await this.db.prepare("UPDATE warrant_tasks SET status = ?, resolved_at = ? WHERE id = ?")
      .bind(patch.status, patch.resolved_at || null, id).run();
  }

  async listOpenWarrantTasks() {
    const res = await this.db.prepare("SELECT * FROM warrant_tasks WHERE status = 'open'").all();
    return res.results || [];
  }
}
