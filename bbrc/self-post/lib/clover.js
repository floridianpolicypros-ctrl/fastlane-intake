import { guardedFetch } from "./safe-http.js";

/** Clover hosted checkout for the premium only. No surcharge line. Merchant id comes from env. */

export function cloverBases(env) {
  const production = String(env.CLOVER_ENV || "sandbox").toLowerCase() === "production";
  return production
    ? { checkout: "https://www.clover.com", api: "https://api.clover.com" }
    : { checkout: "https://sandbox.dev.clover.com", api: "https://apisandbox.dev.clover.com" };
}

export function cloverCredentials(env) {
  return {
    token: env.CLOVER_API_TOKEN || env.CLOVER_TOKEN || "",
    merchantId: env.CLOVER_MERCHANT_ID || env.CLOVER_MID || "",
  };
}

export function checkoutPayload({ fullName, mobile, premiumCents, receiptNo }) {
  const parts = String(fullName || "").trim().split(/\s+/);
  const firstName = parts[0] || "Defendant";
  const lastName = parts.slice(1).join(" ") || firstName;
  return {
    customer: {
      firstName: firstName.slice(0, 40),
      lastName: lastName.slice(0, 40),
      phoneNumber: String(mobile || "").replace(/\D/g, "").slice(0, 15),
    },
    shoppingCart: {
      lineItems: [{
        name: `Bail premium ${receiptNo}`.slice(0, 100),
        price: premiumCents,
        unitQty: 1,
      }],
      note: `Receipt ${receiptNo}`,
    },
  };
}

export function findReceipt(value) {
  const m = JSON.stringify(value ?? "").match(/BBRC-P-\d{6}/);
  return m ? m[0] : "";
}

export async function createCloverCheckout(env, fetchFn, { fullName, mobile, premiumCents, receiptNo }) {
  const net = guardedFetch(fetchFn);
  const { token, merchantId } = cloverCredentials(env);
  const { checkout } = cloverBases(env);
  const payload = checkoutPayload({ fullName, mobile, premiumCents, receiptNo });
  const res = await net(`${checkout}/invoicingcheckoutservice/v1/checkouts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Clover-Merchant-Id": merchantId,
      "User-Agent": "BailBondReleaseCenter/1.0 (Cloudflare Pages)",
    },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 400) }; }
  if (!res.ok) {
    const err = new Error(data.message || data.error || `Clover rejected the checkout (${res.status})`);
    err.detail = data;
    throw err;
  }
  const url = data.href || data.checkoutPageUrl || data.url || (data.checkout && (data.checkout.href || data.checkout.url)) || "";
  return { url, checkoutId: data.checkoutSessionId || data.id || data.checkoutId || "", payload };
}

export async function fetchCloverPayment(env, fetchFn, paymentId) {
  const net = guardedFetch(fetchFn);
  const { token, merchantId } = cloverCredentials(env);
  const { api } = cloverBases(env);
  const id = String(paymentId).replace(/^P:/, "");
  const res = await net(`${api}/v3/merchants/${merchantId}/payments/${id}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchCloverOrder(env, fetchFn, orderId) {
  const net = guardedFetch(fetchFn);
  const { token, merchantId } = cloverCredentials(env);
  if (!token || !merchantId || !orderId) return null;
  const { api } = cloverBases(env);
  const id = String(orderId).replace(/^O:/, "");
  const res = await net(`${api}/v3/merchants/${merchantId}/orders/${id}?expand=lineItems`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!res.ok) return null;
  return res.json();
}
