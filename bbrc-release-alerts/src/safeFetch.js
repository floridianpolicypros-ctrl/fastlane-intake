import { BLOCKED_HOST_PATTERN } from "./config.js";

// Every outbound HTTP call in this system goes through safeFetch.
// BailBooks is manual-export only: any attempt to reach it throws before a request is made.
export function makeSafeFetch(rawFetch) {
  return async function safeFetch(url, init) {
    const host = new URL(url).hostname;
    if (BLOCKED_HOST_PATTERN.test(host) || BLOCKED_HOST_PATTERN.test(url)) {
      throw new Error(`BLOCKED: BailBooks access is prohibited (${host})`);
    }
    return rawFetch(url, init);
  };
}
