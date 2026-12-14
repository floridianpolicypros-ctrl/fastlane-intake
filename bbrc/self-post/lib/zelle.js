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

/**
 * PNC Zelle "sent you money" alert. Amount is required. Name and memo are matched later.
 * Returns { ok:false, reason } or { ok:true, amountCents, senderName, memo, fromPnc }.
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
  const money = blob.match(/\$\s*([0-9]{1,3}(?:,[0-9]{3})*|\d+)\.(\d{2})/);
  if (!money) return { ok: false, reason: "no_amount" };
  const amountCents = Number(money[1].replace(/,/g, "")) * 100 + Number(money[2]);
  const sender = blob.match(/([A-Z][A-Za-z.'’-]+(?:\s+[A-Z][A-Za-z.'’-]+)+)\s+sent you/i);
  const memoMatch = blob.match(/(?:memo|message|note)\s*[:\-]\s*(.+)/i);
  return {
    ok: true,
    amountCents,
    senderName: sender ? sender[1].trim() : "",
    memo: memoMatch ? memoMatch[1].trim().split(/\r?\n/)[0].slice(0, 240) : "",
    fromPnc: true,
  };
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
