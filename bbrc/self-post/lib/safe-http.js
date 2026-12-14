/** Outbound allow-list. The Clerk site and BailBooks are never called. */

const ALLOWED = new Set([
  "api.withallo.com",
  "oauth2.googleapis.com",
  "gmail.googleapis.com",
  "www.clover.com",
  "sandbox.dev.clover.com",
  "api.clover.com",
  "apisandbox.dev.clover.com",
]);

export function assertAllowedOutbound(url) {
  const u = new URL(url);
  const host = u.hostname.toLowerCase();
  if (/bailbooks|ecaseview|mypalmbeachclerk/i.test(host)) {
    throw new Error(`Refusing outbound request to ${host}`);
  }
  if (!ALLOWED.has(host)) throw new Error(`Refusing outbound host ${host}`);
}

export function guardedFetch(fetchFn) {
  return async (url, init) => {
    assertAllowedOutbound(url);
    return fetchFn(url, init);
  };
}
