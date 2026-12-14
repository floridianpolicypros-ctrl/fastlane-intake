import { normalizeName } from "../../../bbrc-release-alerts/src/match.js";

function tokens(name) {
  return normalizeName(name).split(" ").filter((t) => t.length > 1);
}

export function nameHits(defendant, blob) {
  const t = tokens(defendant);
  if (t.length < 2) return false;
  const hay = ` ${normalizeName(blob)} `;
  return hay.includes(` ${t[0]} `) && hay.includes(` ${t[t.length - 1]} `);
}

/** Confirmed Chase Zelle account. Not a secret. Env vars override these. */
export const ZELLE_DEFAULTS = {
  recipient: "5615318622",
  name: "BBRC (Bail Bond Release Center)",
  bank: "Chase",
};

export function formatZelleRecipient(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length === 10) return `${ten.slice(0, 3)}-${ten.slice(3, 6)}-${ten.slice(6)}`;
  return String(raw || "");
}

export function zelleConfig(env = {}) {
  const recipient = (env && env.ZELLE_RECIPIENT) || ZELLE_DEFAULTS.recipient;
  const bank = (env && env.ZELLE_BANK) || ZELLE_DEFAULTS.bank;
  return {
    recipient,
    recipientDisplay: formatZelleRecipient(recipient),
    name: (env && env.ZELLE_NAME) || ZELLE_DEFAULTS.name,
    bank,
  };
}

function moneyFrom(blob) {
  const money = String(blob).match(/\$\s*([0-9]{1,3}(?:,[0-9]{3})*|\d+)\.(\d{2})/);
  if (!money) return null;
  return Number(money[1].replace(/,/g, "")) * 100 + Number(money[2]);
}

function senderAndMemo(blob) {
  const line = String(blob).split(/\r?\n/).map((row) => row.trim()).find((row) =>
    /^[A-Za-z][A-Za-z.'’-]+(?:\s+[A-Za-z][A-Za-z.'’-]+)+\s+sent you\b/i.test(row)
  ) || "";
  const sender = line.match(/^([A-Za-z][A-Za-z.'’-]+(?:\s+[A-Za-z][A-Za-z.'’-]+)+)\s+sent you\b/i);
  const memoMatch = String(blob).match(/(?:memo|message|note)\s*[:\-]\s*(.+)/i);
  return {
    senderName: sender ? sender[1].trim() : "",
    memo: memoMatch ? memoMatch[1].trim().split(/\r?\n/)[0].slice(0, 240) : "",
  };
}

/**
 * PNC Zelle "sent you money" alert. Amount is required. Name and memo are matched later.
 * Returns { ok:false, reason } or { ok:true, amountCents, senderName, memo, bank, fromPnc }.
 */
export function parsePncZelleAlert({ from = "", subject = "", text = "" }) {
  const blob = `${subject}\n${text}`;
  const lower = blob.toLowerCase();
  const fromL = String(from).toLowerCase();
  const fromPnc = fromL.includes("pnc") || lower.includes("pnc");
  const isZelle = lower.includes("zelle");
  const sentYou = /sent you/.test(lower);
  if (!isZelle || !sentYou) return { ok: false, reason: "not_zelle_alert" };
  if (!fromPnc) return { ok: false, reason: "not_pnc" };
  const amountCents = moneyFrom(blob);
  if (amountCents == null) return { ok: false, reason: "no_amount" };
  return { ok: true, amountCents, ...senderAndMemo(blob), bank: "pnc", fromPnc: true };
}

/**
 * Chase Zelle incoming alert. Typical sender no.reply.alerts@chase.com.
 * Subjects: "You received money with Zelle" or "<Name> sent you $X".
 */
export function parseChaseZelleAlert({ from = "", subject = "", text = "" }) {
  const blob = `${subject}\n${text}`;
  const lower = blob.toLowerCase();
  const fromL = String(from).toLowerCase();
  const fromChase = fromL.includes("chase.com") || /\bchase\b/.test(fromL);
  if (!fromChase) return { ok: false, reason: "not_chase" };
  const isZelle = lower.includes("zelle");
  const sentYouMoney = /sent you\s+\$/.test(lower) || (/sent you/.test(lower) && /\$\s*\d/.test(blob));
  const youReceived = /you received/.test(lower) && isZelle;
  if (!isZelle && !sentYouMoney && !youReceived) return { ok: false, reason: "not_zelle_alert" };
  if (!sentYouMoney && !youReceived && !/sent you/.test(lower)) return { ok: false, reason: "not_zelle_alert" };
  const amountCents = moneyFrom(blob);
  if (amountCents == null) return { ok: false, reason: "no_amount" };
  return { ok: true, amountCents, ...senderAndMemo(blob), bank: "chase" };
}

/** Uses ZELLE_BANK (default Chase). The other bank's parser stays available. */
export function parseZelleAlert(mail, env) {
  const bank = String(zelleConfig(env).bank).toLowerCase();
  if (bank === "pnc") return parsePncZelleAlert(mail);
  if (bank === "chase") return parseChaseZelleAlert(mail);
  return { ok: false, reason: "unknown_bank" };
}

export function zelleCodeFor(applicationId) {
  return `BBRC-${String(applicationId).slice(0, 8).toUpperCase()}`;
}

function scoreWaiting(app, alert) {
  const blob = `${alert.senderName}\n${alert.memo}`;
  let score = 0;
  if (app.zelle_code && blob.toUpperCase().includes(String(app.zelle_code).toUpperCase())) score += 2;
  if (nameHits(app.full_name, blob)) score += 1;
  return score;
}

/**
 * Match a parsed alert to Zelle-waiting applications on amount plus name or reference code.
 * One winner unlocks nothing by itself; the caller still waits for Carlos.
 */
export function matchZellePayment(alert, waiting) {
  if (!alert || !alert.ok) return { result: alert?.reason || "IGNORED", applicationId: null };
  const sameAmount = (waiting || []).filter((a) => a.payment_status === "zelle_waiting" && a.premium_cents === alert.amountCents);
  const scored = sameAmount
    .map((app) => ({ app, score: scoreWaiting(app, alert) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
  if (scored.length === 0) return { result: "NO_MATCH", applicationId: null };
  if (scored.length > 1 && scored[0].score === scored[1].score) {
    return {
      result: "AMBIGUOUS",
      applicationId: null,
      candidates: scored.map((s) => s.app.id),
    };
  }
  return { result: "MATCHED", applicationId: scored[0].app.id, score: scored[0].score };
}
