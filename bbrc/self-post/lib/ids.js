export function newId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a, b) {
  const aa = new TextEncoder().encode(String(a ?? ""));
  const bb = new TextEncoder().encode(String(b ?? ""));
  if (!aa.length || !bb.length || aa.length !== bb.length) return false;
  let x = 0;
  for (let i = 0; i < aa.length; i++) x |= aa[i] ^ bb[i];
  return x === 0;
}

export function tokenOk(presented, expected) {
  if (!expected || !presented) return false;
  return safeEqual(presented, expected);
}
