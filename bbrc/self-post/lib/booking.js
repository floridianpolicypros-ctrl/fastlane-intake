import { addCivilDays, etParts, longDate, weekdayOf } from "./et.js";

/** Louis: Monday–Saturday, 1:30–2:45 PM ET. Starts offered every 30 minutes through 2:30. */
export const LOUIS_WINDOW = { startMinute: 13 * 60 + 30, endMinute: 14 * 60 + 45, step: 30 };
export const LOUIS_STARTS = [13 * 60 + 30, 14 * 60, 14 * 60 + 30];

export function formatStart(minute) {
  const h24 = Math.floor(minute / 60);
  const m = minute % 60;
  const ap = h24 >= 12 ? "PM" : "AM";
  const h = h24 % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${ap}`;
}

export function louisSlotRows() {
  const rows = [];
  for (const weekday of [1, 2, 3, 4, 5, 6]) {
    for (const startMinute of LOUIS_STARTS) {
      if (startMinute < LOUIS_WINDOW.startMinute || startMinute >= LOUIS_WINDOW.endMinute) continue;
      rows.push({ agentId: "louis", agentName: "Louis", weekday, startMinute, confirmed: true });
    }
  }
  return rows;
}

export function usableExtraSlots(rows) {
  return (rows || [])
    .filter((r) => r && r.agentId !== "louis" && (r.confirmed === true || r.confirmed === 1))
    .map((r) => ({
      agentId: r.agentId,
      agentName: r.agentName || (r.agentId === "maurice" ? "Maurice" : r.agentId),
      weekday: Number(r.weekday),
      startMinute: Number(r.startMinute),
      confirmed: true,
    }));
}

export function slotKey(agentId, date, startMinute) {
  return `${agentId}|${date}|${startMinute}`;
}

/**
 * Next bookable times. Louis comes from code. Maurice (and anyone else) only
 * when a confirmed D1/config row exists. Unconfirmed rows are ignored.
 */
export function upcomingSlots({ now, extraSlots = [], takenKeys = [], limit = 6, leadMinutes = 30 }) {
  const et = etParts(now);
  const roster = [...louisSlotRows(), ...usableExtraSlots(extraSlots)];
  const taken = new Set(takenKeys);
  const offered = [];
  for (let day = 0; day < 21 && offered.length < limit; day++) {
    const date = addCivilDays(et.date, day);
    const weekday = weekdayOf(date);
    for (const row of roster) {
      if (row.weekday !== weekday) continue;
      if (date === et.date && row.startMinute < et.minutes + leadMinutes) continue;
      const key = slotKey(row.agentId, date, row.startMinute);
      if (taken.has(key)) continue;
      offered.push({
        agentId: row.agentId,
        agentName: row.agentName,
        date,
        startMinute: row.startMinute,
        key,
        label: `${row.agentName}, ${longDate(date)}, ${formatStart(row.startMinute)} ET`,
      });
      if (offered.length >= limit) break;
    }
  }
  return offered.map((slot, i) => ({ ...slot, number: i + 1 }));
}

export function slotPassed(slot, now, leadMinutes = 0) {
  const et = etParts(now);
  if (slot.date < et.date) return true;
  if (slot.date > et.date) return false;
  return slot.startMinute < et.minutes + leadMinutes;
}

export function bookFromOffer(offer, text) {
  const parsed = parseSlot(text);
  if (parsed.type !== "slot") return { ok: false, reason: parsed.type };
  const slot = (offer || []).find((s) => s.number === parsed.number);
  if (!slot) return { ok: false, reason: "unknown_option" };
  return { ok: true, slot };
}

function parseSlot(text) {
  const raw = String(text || "").trim();
  const slot = raw.match(/^\s*(?:option\s*)?#?(\d{1,2})\b/i);
  if (!slot) return { type: "not_a_number" };
  return { type: "slot", number: Number(slot[1]) };
}

export function isDayBefore(serviceDate, now) {
  const et = etParts(now);
  return addCivilDays(et.date, 1) === serviceDate;
}

export function inReminderWindow(now) {
  const et = etParts(now);
  return et.minutes >= 8 * 60 && et.minutes < 20 * 60;
}
