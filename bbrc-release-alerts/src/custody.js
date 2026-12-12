/**
 * Custody status sources. Each adapter returns one of:
 *   { status: "IN_CUSTODY" | "RELEASED" | "NOT_FOUND" }
 *   { status: "BLOCKED", reason }   -> source refused automated access (CAPTCHA, bot wall)
 *   { status: "UNKNOWN" }           -> no new information this cycle
 *
 * NEVER BailBooks. Public county sources and the official Florida VINE feed only.
 * Automation never solves or works around a CAPTCHA.
 */

const CAPTCHA_MARKERS = [/verify you are not a robot/i, /captcha/i, /cf-challenge/i, /are you human/i];

export function looksLikeBotWall(html) {
  return CAPTCHA_MARKERS.some((r) => r.test(html));
}

// PBSO booking blotter (www3.pbso.org/blotter) shows "Verify you are not a robot" on its search
// as of 2026-12-12. This adapter checks once and reports BLOCKED instead of trying to get around it.
export const pbsoAdapter = {
  county: "PALM_BEACH",
  async check(_watch, fetchFn) {
    const res = await fetchFn("https://www3.pbso.org/blotter/", { method: "GET" });
    const html = await res.text();
    if (looksLikeBotWall(html)) return { status: "BLOCKED", reason: "pbso_captcha" };
    return { status: "UNKNOWN" }; // result parsing intentionally not implemented while the CAPTCHA is in place
  },
};

// Martin and St. Lucie: not yet verified. Stay on VINE until a public, bot-wall-free lookup is confirmed.
export const martinAdapter = { county: "MARTIN", async check() { return { status: "UNKNOWN" }; } };
export const stLucieAdapter = { county: "ST_LUCIE", async check() { return { status: "UNKNOWN" }; } };

export const ADAPTERS = { PALM_BEACH: pbsoAdapter, MARTIN: martinAdapter, ST_LUCIE: stLucieAdapter };

/**
 * Florida VINE notification email (registered under bailbondreleasecenter@gmail.com) forwarded
 * to /ingest/vine. Returns { defendant, status } or null.
 */
export function parseVineEmail({ from, subject = "", text = "" }) {
  if (!/vine/i.test(from || "")) return null;
  const body = `${subject}\n${text}`;
  const name = (body.match(/(?:offender|inmate|name)\s*[:\-]\s*([A-Z ,.'-]{3,})/i) || [])[1];
  let status = null;
  if (/\breleased\b|\brelease\b.*\bcompleted\b/i.test(body)) status = "RELEASED";
  else if (/in custody|booked|incarcerated/i.test(body)) status = "IN_CUSTODY";
  if (!name || !status) return null;
  return { defendant: name.trim(), status };
}
