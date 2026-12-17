// V14 dry run: asks the real /api/esign code for the BoldSign field list of a
// packet, with NO BoldSign document, email or text. Usage:
//   node bbrc-tools/preview_fields.mjs <packet> <data.json>  > fields.json
// Then: python3 bbrc-tools/render_preview.py <packet> fields.json out.pdf
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../bbrc");
globalThis.fetch = async (u) => {
  const p = new URL(String(u)).pathname;
  const buf = readFileSync(path.join(root, p));
  return new Response(buf, { status: 200 });
};
const { onRequestPost } = await import(path.join(root, "functions/api/esign.js"));
const [packet, dataFile] = process.argv.slice(2);
const data = JSON.parse(readFileSync(dataFile, "utf8"));
const request = new Request("https://preview.local/api/esign", { method: "POST",
  body: JSON.stringify({ action: "preview", dryRun: true, packet, data, signerName: data.indem_name || "Preview" }) });
const r = await onRequestPost({ request, env: { BOLDSIGN_KEY: "dry-run-no-key" }, waitUntil() {} });
process.stdout.write(await r.text());
