import { hydrate, pickColumns } from "./row.js";

export class SlotTaken extends Error {
  constructor() {
    super("slot taken");
    this.name = "SlotTaken";
  }
}

export function createMemoryRepo() {
  const apps = new Map();
  const uploads = [];
  const refs = [];
  const outbound = [];
  const zelle = [];
  const approvals = [];
  const bookings = [];
  const tasks = [];
  const slots = [];
  let receiptN = 0;
  let outboundN = 0;

  function copyApp(id) {
    const row = apps.get(id);
    return row ? hydrate(structuredClone(row)) : null;
  }

  return {
    async insertApplication(row) {
      apps.set(row.id, { ...row });
    },
    async updateApplication(id, patch) {
      const row = apps.get(id);
      if (!row) return;
      Object.assign(row, pickColumns(patch));
    },
    async getApplication(id) {
      return copyApp(id);
    },
    async findByReceipt(receipt) {
      const row = [...apps.values()].find((a) => a.receipt_no === receipt);
      return row ? hydrate(structuredClone(row)) : null;
    },
    async findLatestByMobile(mobile) {
      const rows = [...apps.values()].filter((a) => a.mobile === mobile);
      rows.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
      return rows[0] ? hydrate(structuredClone(rows[0])) : null;
    },
    async listByPaymentStatus(status) {
      return [...apps.values()].filter((a) => a.payment_status === status).map((a) => hydrate(structuredClone(a)));
    },
    async applicationsOlderThan(iso) {
      return [...apps.values()].filter((a) => a.created_at < iso).map((a) => hydrate(structuredClone(a)));
    },
    async deleteApplication(id) {
      apps.delete(id);
      for (let i = zelle.length - 1; i >= 0; i--) {
        if (zelle[i].matched_application_id === id) zelle.splice(i, 1);
      }
      for (const list of [uploads, refs, outbound, approvals, bookings, tasks]) {
        for (let i = list.length - 1; i >= 0; i--) {
          if (list[i].application_id === id) list.splice(i, 1);
        }
      }
    },
    async insertUpload(row) { uploads.push({ ...row }); },
    async listUploads(appId) { return uploads.filter((u) => u.application_id === appId).map((u) => ({ ...u })); },
    async replaceReferences(appId, people) {
      for (let i = refs.length - 1; i >= 0; i--) if (refs[i].application_id === appId) refs.splice(i, 1);
      for (const p of people) refs.push({ ...p, application_id: appId });
    },
    async listReferences(appId) {
      return refs.filter((r) => r.application_id === appId).sort((a, b) => a.slot - b.slot).map((r) => ({ ...r }));
    },
    async nextReceiptNumber() {
      receiptN += 1;
      return receiptN;
    },
    async addOutbound(row) {
      outboundN += 1;
      outbound.push({ id: outboundN, ...row });
    },
    async listOutbound(appId) {
      return outbound.filter((o) => !appId || o.application_id === appId).map((o) => ({ ...o }));
    },
    async insertZelleEvent(row) { zelle.push({ ...row }); },
    async hasZelleGmailId(gmailId) {
      if (!gmailId) return false;
      return zelle.some((z) => z.gmail_id === gmailId);
    },
    async insertApproval(row) { approvals.push({ ...row }); },
    async getApproval(token) {
      const row = approvals.find((a) => a.token === token);
      return row ? { ...row } : null;
    },
    async updateApproval(token, patch) {
      const row = approvals.find((a) => a.token === token);
      if (row) Object.assign(row, patch);
    },
    async insertBooking(row) {
      if (bookings.some((b) => b.slot_key === row.slot_key)) throw new SlotTaken();
      if (bookings.some((b) => b.application_id === row.application_id)) throw new SlotTaken();
      bookings.push({ ...row });
    },
    async listBookings() { return bookings.map((b) => ({ ...b })); },
    async listSlots() { return slots.map((s) => ({ ...s })); },
    async insertSlot(row) { slots.push({ ...row }); },
    async insertWarrantTask(row) { tasks.push({ ...row }); },
    async getWarrantTask(id) {
      const row = tasks.find((t) => t.id === id);
      return row ? { ...row } : null;
    },
    async updateWarrantTask(id, patch) {
      const row = tasks.find((t) => t.id === id);
      if (row) Object.assign(row, patch);
    },
    async listOpenWarrantTasks() {
      return tasks.filter((t) => t.status === "open").map((t) => ({ ...t }));
    },
  };
}
