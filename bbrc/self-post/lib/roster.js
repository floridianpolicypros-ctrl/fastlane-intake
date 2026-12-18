import { toE164 } from "../../../bbrc-release-alerts/src/outbound.js";
import { louisSlotRows } from "./booking.js";

/**
 * Walkthrough roster. An agent is offered only with both a phone and at least
 * one confirmed time. Louis's window is built in. Everyone else uses a TIMES
 * var (or a confirmed D1 row). Phones and emails come from env, with defaults
 * only where Carlos has already provided the number.
 */
export const AGENTS = [
  {
    id: "louis",
    name: "Louis",
    phoneKey: "LOUIS_PHONE",
    emailKey: "LOUIS_EMAIL",
    phoneDefault: "+17864126047",
    builtinTimes: true,
  },
  {
    id: "maurice",
    name: "Maurice",
    phoneKey: "MAURICE_PHONE",
    emailKey: "MAURICE_EMAIL",
    timesKey: "MAURICE_TIMES",
  },
  {
    id: "silvia",
    name: "Silvia",
    phoneKey: "SILVIA_PHONE",
    emailKey: "SILVIA_EMAIL",
    phoneDefault: "+15613072578",
    timesKey: "SILVIA_TIMES",
  },
  {
    id: "marisa",
    name: "Marisa",
    phoneKey: "MARISA_PHONE",
    emailKey: "MARISA_EMAIL",
    phoneDefault: "+15614461272",
    timesKey: "MARISA_TIMES",
  },
];

export function displayPhone(raw) {
  const e164 = toE164(raw);
  if (!e164) return "";
  const ten = e164.slice(2);
  return `${ten.slice(0, 3)}-${ten.slice(3, 6)}-${ten.slice(6)}`;
}

export function agentById(id) {
  return AGENTS.find((agent) => agent.id === id) || null;
}

export function agentPhone(agent, env = {}) {
  if (!agent) return null;
  const raw = (env && env[agent.phoneKey]) || agent.phoneDefault || "";
  return toE164(raw);
}

export function agentEmail(agentId, env = {}) {
  const agent = agentById(agentId);
  if (!agent) return "";
  return String((env && env[agent.emailKey]) || "").trim();
}

function parseClock(token) {
  const text = String(token || "").trim();
  const clock = text.match(/^(\d{1,2}):(\d{2})$/);
  if (clock) {
    const hour = Number(clock[1]);
    const minute = Number(clock[2]);
    if (hour > 23 || minute > 59) return null;
    return hour * 60 + minute;
  }
  if (/^\d{1,4}$/.test(text)) {
    const n = Number(text);
    return n >= 0 && n <= 1439 ? n : null;
  }
  return null;
}

function expandDays(spec) {
  const days = new Set();
  for (const part of String(spec || "").split(",")) {
    const range = part.trim().match(/^(\d)\s*-\s*(\d)$/);
    if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      for (let day = Math.min(start, end); day <= Math.max(start, end); day++) {
        if (day >= 0 && day <= 6) days.add(day);
      }
      continue;
    }
    if (/^\d$/.test(part.trim())) {
      const day = Number(part.trim());
      if (day >= 0 && day <= 6) days.add(day);
    }
  }
  return [...days];
}

/** "1-6@13:30,14:00" or "3@15:00". Empty means no confirmed times. */
export function parseTimes(spec, agent) {
  const text = String(spec || "").trim();
  if (!text || !agent) return [];
  const rows = [];
  for (const group of text.split(";")) {
    const [daysPart, timesPart] = group.split("@");
    if (!timesPart) continue;
    const days = expandDays(daysPart);
    for (const weekday of days) {
      for (const token of timesPart.split(",")) {
        const startMinute = parseClock(token);
        if (startMinute == null) continue;
        rows.push({
          agentId: agent.id,
          agentName: agent.name,
          weekday,
          startMinute,
          confirmed: true,
        });
      }
    }
  }
  return rows;
}

function confirmedDbRows(agent, extraSlots) {
  return (extraSlots || [])
    .filter((row) => row && row.agentId === agent.id && (row.confirmed === true || row.confirmed === 1))
    .map((row) => ({
      agentId: agent.id,
      agentName: agent.name,
      weekday: Number(row.weekday),
      startMinute: Number(row.startMinute),
      confirmed: true,
    }))
    .filter((row) => row.weekday >= 0 && row.weekday <= 6 && row.startMinute >= 0 && row.startMinute <= 1439);
}

/**
 * Slot rows the defendant can book. Skips anyone missing a phone or a confirmed time.
 */
export function bookableSlotRows(env = {}, extraSlots = []) {
  const rows = [];
  for (const agent of AGENTS) {
    if (!agentPhone(agent, env)) continue;
    const fromConfig = agent.builtinTimes
      ? louisSlotRows()
      : parseTimes(env && env[agent.timesKey], agent);
    const times = [...fromConfig, ...confirmedDbRows(agent, extraSlots)];
    const seen = new Set();
    for (const row of times) {
      if (!row.confirmed) continue;
      const key = `${row.weekday}|${row.startMinute}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ ...row, agentId: agent.id, agentName: agent.name, confirmed: true });
    }
  }
  return rows;
}
