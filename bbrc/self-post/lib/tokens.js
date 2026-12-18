function b64url(bytes) {
  const bin = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlEncodeJson(obj) {
  return b64url(new TextEncoder().encode(JSON.stringify(obj)));
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return b64url(sig);
}

export async function signFileToken(secret, { key, exp }) {
  if (!secret) throw new Error("SELF_POST_SIGNING_SECRET is not set");
  if (!String(key).startsWith("self-post/")) throw new Error("Bad file key");
  const payload = b64urlEncodeJson({ key, exp });
  const sig = await hmac(secret, payload);
  return `${payload}.${sig}`;
}

export async function verifyFileToken(secret, token) {
  if (!secret || !token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = await hmac(secret, payload);
  if (expected.length !== sig.length) return null;
  let x = 0;
  for (let i = 0; i < expected.length; i++) x |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  if (x !== 0) return null;
  let body;
  try {
    const pad = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = pad + "=".repeat((4 - (pad.length % 4)) % 4);
    const json = new TextDecoder().decode(Uint8Array.from(atob(padded), (c) => c.charCodeAt(0)));
    body = JSON.parse(json);
  } catch {
    return null;
  }
  if (!body || !String(body.key || "").startsWith("self-post/")) return null;
  if (!body.exp || Date.now() > body.exp) return null;
  return body;
}
