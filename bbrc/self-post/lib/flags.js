/** Feature flag and live-send gates. Missing env means OFF. */

export const DEFAULT_ORIGIN = "https://www.24hourbailbondsnearme.com";

export function flowEnabled(env) {
  const v = env && (env.SELF_POST_ENABLED || "");
  return v === "1" || v === "true";
}

/** Real texts, emails, and card charges require both switches plus Carlos's approval. */
export function liveApproved(env) {
  return flowEnabled(env)
    && env.SELF_POST_LIVE === "1"
    && env.SELF_POST_CARLOS_APPROVED === "1";
}

export function canSendSms(env) {
  return liveApproved(env) && !!env.ALLO_API_KEY;
}

export function canSendEmail(env) {
  return liveApproved(env)
    && !!env.GMAIL_CLIENT_ID
    && !!env.GMAIL_CLIENT_SECRET
    && !!env.GMAIL_REFRESH_TOKEN;
}

export function canChargeClover(env) {
  const token = env && (env.CLOVER_API_TOKEN || env.CLOVER_TOKEN);
  const mid = env && (env.CLOVER_MERCHANT_ID || env.CLOVER_MID);
  return liveApproved(env) && !!token && !!mid;
}

export function warrantWaitMinutes(env) {
  const n = Number(env && env.WARRANT_WAIT_MINUTES);
  if (!Number.isFinite(n) || n < 1 || n > 60) return 10;
  return Math.floor(n);
}

export function retentionDays(env) {
  const n = Number(env && env.SELF_POST_RETENTION_DAYS);
  if (!Number.isFinite(n) || n < 30 || n > 3650) return 365;
  return Math.floor(n);
}

export function publicOrigin(env) {
  const raw = env && env.PUBLIC_ORIGIN;
  if (raw && /^https?:\/\//.test(String(raw))) return String(raw).replace(/\/$/, "");
  return DEFAULT_ORIGIN;
}
