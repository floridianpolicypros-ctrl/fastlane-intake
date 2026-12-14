/** Parse a defendant's reply. Allo delivers one inbound at a time; we answer one person. */

export function parseSmsReply(text) {
  const raw = String(text || "").trim();
  if (!raw) return { type: "unknown" };
  const u = raw.toUpperCase().replace(/[’']/g, "'");
  if (/^(STOP|UNSUBSCRIBE|CANCEL|END|QUIT)\b/.test(u)) return { type: "stop" };
  if (/^(HELP|INFO)\b/.test(u)) return { type: "help" };
  if (/^(HERE|ARRIVED|I AM HERE|I'M HERE|AT THE JAIL|IM HERE)\b/.test(u)) return { type: "arrived" };
  const slot = raw.match(/^\s*(?:option\s*)?#?(\d{1,2})\b/i);
  if (slot) return { type: "slot", number: Number(slot[1]) };
  return { type: "unknown" };
}

export function assertSingleRecipient(to) {
  if (Array.isArray(to)) {
    throw new Error("Refusing a group text. Allo sends one person at a time.");
  }
  if (to == null || to === "") return;
  const s = String(to);
  if (s.includes(",") || s.includes(";")) {
    throw new Error("Refusing a group text. Allo sends one person at a time.");
  }
}
