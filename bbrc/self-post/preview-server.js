/**
 * Local only. Serves the walkthrough with the flag ON and live sends OFF.
 * Nothing here talks to Allo, Clover, Gmail, or Cloudflare.
 *   npm run preview --prefix bbrc/self-post
 *   http://127.0.0.1:8787/self-post
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleSelfPost } from "./lib/handle.js";
import { createMemoryRepo } from "./lib/memory-repo.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = createMemoryRepo();
const files = new Map();
const bucket = {
  async put(key, body) { files.set(key, body); },
  async get(key) {
    const body = files.get(key);
    if (!body) return null;
    return { async arrayBuffer() { return body; }, httpMetadata: { contentType: "application/octet-stream" } };
  },
  async delete(key) { files.delete(key); },
};

const env = {
  SELF_POST_ENABLED: "1",
  SELF_POST_LIVE: "0",
  SELF_POST_CARLOS_APPROVED: "0",
  INGEST_TOKEN: "preview-ingest-token",
  PUBLIC_ORIGIN: "http://127.0.0.1:8787",
  WARRANT_WAIT_MINUTES: "10",
  ZELLE_NAME: "Bail Bond Release Center",
  ZELLE_RECIPIENT: "not-a-real-account",
  JAIL_MAPS_URL: "https://maps.example/pin",
  JAIL_PHOTO_URL: "https://photos.example/door",
  CARLOS_CELL: "+15555550100",
  LOUIS_PHONE: "+15555550101",
  CARLOS_EMAIL: "preview@example.com",
  LOUIS_EMAIL: "louis-preview@example.com",
  SELF_POST_SIGNING_SECRET: "preview-signing-secret",
  SELF_POST_FILES: bucket,
};

function typeFor(file) {
  if (file.endsWith(".html")) return "text/html; charset=utf-8";
  if (file.endsWith(".xml")) return "application/xml";
  if (file.endsWith(".txt")) return "text/plain; charset=utf-8";
  if (file.endsWith(".js")) return "text/javascript";
  return "application/octet-stream";
}

function staticFile(pathname) {
  const rel = decodeURIComponent(pathname).replace(/^\/+/, "");
  let file = path.resolve(root, rel);
  if (!file.startsWith(root)) return null;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    const asHtml = path.resolve(root, rel + ".html");
    file = fs.existsSync(asHtml) ? asHtml : path.join(file, "index.html");
  } else if (!fs.existsSync(file) && fs.existsSync(file + ".html")) {
    file = file + ".html";
  }
  if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return null;
  return file;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:8787");
  try {
    if (url.pathname === "/api/self-post" || url.pathname.startsWith("/api/self-post/")) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (value != null) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
      }
      const request = new Request(url, {
        method: req.method,
        headers,
        body: req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks),
      });
      const response = await handleSelfPost(request, env, repo);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    const file = staticFile(url.pathname);
    if (!file) { res.writeHead(404); res.end("Not found"); return; }
    res.writeHead(200, { "content-type": typeFor(file) });
    fs.createReadStream(file).pipe(res);
  } catch (err) {
    res.writeHead(500, { "content-type": "text/plain" });
    res.end(String(err && err.stack || err));
  }
});

server.listen(8787, "127.0.0.1");
console.log("preview http://127.0.0.1:8787/self-post  (test mode, ingest token preview-ingest-token)");
