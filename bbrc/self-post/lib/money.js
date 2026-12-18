/** State-filed premium. 10% of the bond. A $2,000 bond is a $200 premium. No card surcharge. */

export const STATE_RATE = 0.1;
export const SAMPLE_BOND_CENTS = 200_000;
export const SAMPLE_PREMIUM_CENTS = 20_000;

/** Exactly this bond amount is never offered on the self-post flow. */
const NOT_OFFERED_BOND_CENTS = 100_000;

export const RATE_COPY =
  "The premium is 10% of the bond. That is the rate on file with the State of Florida, and a licensed agent confirms it before anything is charged. A $2,000 bond is a $200 premium. There is no credit card surcharge.";

export function dollarsToCents(input) {
  if (input == null || input === "") return null;
  const s = String(input).replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [d, c = ""] = s.split(".");
  return Number(d) * 100 + Number(c.padEnd(2, "0"));
}

export function formatUsd(cents) {
  const n = Number(cents);
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  const dollars = Math.floor(abs / 100);
  const rem = String(abs % 100).padStart(2, "0");
  const withCommas = String(dollars).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}$${withCommas}.${rem}`;
}

export function quotePremium(bondCents) {
  if (bondCents == null || bondCents === "") {
    return { ok: true, premiumCents: null, needsAgent: true, cardSurchargeCents: 0 };
  }
  const n = Number(bondCents);
  if (!Number.isInteger(n) || n <= 0) {
    return { ok: false, error: "Enter the bond amount in dollars.", code: "bad_amount" };
  }
  if (n === NOT_OFFERED_BOND_CENTS) {
    return {
      ok: false,
      code: "not_offered",
      error: "Call (561) 833-4388 and a licensed agent will confirm the bond.",
    };
  }
  const premiumCents = Math.round(n * STATE_RATE);
  return {
    ok: true,
    bondCents: n,
    premiumCents,
    cardSurchargeCents: 0,
    chargeCents: premiumCents,
    rateLabel: RATE_COPY,
  };
}

export function assertSampleRate() {
  const q = quotePremium(SAMPLE_BOND_CENTS);
  if (!q.ok || q.premiumCents !== SAMPLE_PREMIUM_CENTS || q.chargeCents !== SAMPLE_PREMIUM_CENTS) {
    throw new Error("Sample premium drifted from the state-filed 10% rate.");
  }
  if (q.cardSurchargeCents !== 0) throw new Error("Card surcharge is not allowed.");
}
