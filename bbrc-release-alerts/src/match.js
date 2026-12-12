import { CLIENT_RECENCY_DAYS } from "./config.js";

export function normalizeName(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // accents
    .toLowerCase()
    .replace(/[’'`]/g, "") // O'Brien -> obrien
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv"]);

function tokens(name) {
  return normalizeName(name).split(" ").filter((t) => t && !SUFFIXES.has(t));
}

// A display name is matchable only if it looks like a real full name:
// at least two words, no initials, no single nickname like "Pippy".
export function isMatchableDisplayName(display) {
  const t = tokens(display);
  if (t.length < 2) return false;
  if (t.some((x) => x.length < 2)) return false; // "Maria G." -> rejected
  return true;
}

function firstLast(t) {
  return `${t[0]} ${t[t.length - 1]}`;
}

/**
 * Returns { status: "MATCHED", client } or { status: "NEEDS_MANUAL_MATCH", reason, candidates }.
 * Clients come only from Allo and Clover. Never BailBooks.
 */
export function matchReviewer(displayName, clients, now = Date.now()) {
  if (!isMatchableDisplayName(displayName)) {
    return { status: "NEEDS_MANUAL_MATCH", reason: "nickname_initials_or_single_word", candidates: [] };
  }
  const rt = tokens(displayName);
  const full = rt.join(" ");
  const fl = firstLast(rt);
  const cutoff = now - CLIENT_RECENCY_DAYS * 86400000;

  const recent = clients.filter(
    (c) => (c.source === "allo" || c.source === "clover") && Date.parse(c.last_activity_at) >= cutoff
  );

  // Exact full-name match first; fall back to first+last only if reviewer gave exactly two words.
  let hits = recent.filter((c) => tokens(c.full_name).join(" ") === full);
  if (hits.length === 0 && rt.length === 2) {
    hits = recent.filter((c) => {
      const ct = tokens(c.full_name);
      return ct.length >= 2 && firstLast(ct) === fl;
    });
  }

  // Same person can appear in both Allo and Clover: dedupe by phone.
  const byPhone = new Map();
  for (const h of hits) if (h.phone) byPhone.set(h.phone, h);
  const unique = [...byPhone.values()];

  if (unique.length === 1) return { status: "MATCHED", client: unique[0] };
  if (unique.length === 0) return { status: "NEEDS_MANUAL_MATCH", reason: "no_client_match", candidates: [] };
  return {
    status: "NEEDS_MANUAL_MATCH",
    reason: "ambiguous_multiple_matches",
    candidates: unique.map((c) => ({ name: c.full_name, phone_last4: String(c.phone).slice(-4) })),
  };
}
