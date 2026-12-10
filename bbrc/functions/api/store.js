/* ============================================================
   SERVER COPY OF EVERY SUBMISSION  —  /api/store
   ------------------------------------------------------------
   Until now the only record of a finished application was the
   agency email. If that email bounced, landed in spam, or was
   deleted, the application, the licence photos and the selfie
   were gone. The indemnitor and defendant forms now also post
   the same package here after they send the email, and it is
   kept in D1 (the same DB binding as the counters).

   Tables (created on first use):
     submissions       one row per application: who, when, the
                       receipt number, the data sheet text, whether
                       the email and e-sign went out
     submission_files  the PDFs and photos, base64, split into
                       chunks because D1 caps a single value at 2 MB

   The form sends the social security number as last 4 only, so
   nothing here ever holds the full number.

   The page never waits on this or shows its result: a storage
   problem must never stop a client from finishing.
   ============================================================ */

const CHUNK = 900 * 1024;          // base64 chars per row, well under D1's 2 MB limit
const MAX_TOTAL = 30 * 1024 * 1024; // refuse anything bigger than a real application

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.DB) return j({ ok: false, error: "D1 binding 'DB' not configured" });

  const len = Number(request.headers.get("content-length") || 0);
  if (len > MAX_TOTAL) return j({ ok: false, error: "too large" }, 413);

  let b;
  try { b = await request.json(); } catch { return j({ ok: false, error: "Bad JSON" }, 400); }

  const kind = String(b.kind || "").slice(0, 20);
  if (kind !== "indemnitor" && kind !== "defendant") return j({ ok: false, error: "unknown kind" }, 400);

  await ensureTables(env.DB);

  const s = v => (v == null ? "" : String(v)).slice(0, 500);

  /* /api/send already saved this application server-side (with its files)
     and gave the page this id. Only add what the server could not know:
     the e-sign result, payment method, real receipt flags, page and device.
     If the row is somehow missing, fall through and save a full copy. */
  const sid = String(b.storeId || "").slice(0, 60);
  if (sid) {
    const upd = () => env.DB.prepare(
      `UPDATE submissions SET ref = COALESCE(NULLIF(?, ''), ref), coll_ref = ?, ref_is_tmp = ?,
         client = COALESCE(NULLIF(?, ''), client), email = COALESCE(NULLIF(?, ''), email),
         phone = COALESCE(NULLIF(?, ''), phone), premium = COALESCE(NULLIF(?, ''), premium),
         pay_method = ?, emailed = ?, email_error = ?, esign_id = ?, esign_ok = ?, page = ?, ua = ?
       WHERE id = ?`
    ).bind(
      s(b.ref), s(b.coll), b.tmp ? 1 : 0, s(b.client), s(b.email), s(b.phone), s(b.premium),
      s(b.payMethod), b.emailed ? 1 : 0, s(b.emailError),
      s(b.esign && (b.esign.id || b.esign.documentId)), b.esign && b.esign.ok ? 1 : 0,
      s(b.page), s(b.ua), sid
    ).run();
    let r = await upd();
    // The server copy may still be writing; give it a moment once.
    if (!(r.meta && r.meta.changes > 0)) { await new Promise(res => setTimeout(res, 2500)); r = await upd(); }
    if (r.meta && r.meta.changes > 0) return j({ ok: true, id: sid, updated: true });
  }

  const id = crypto.randomUUID();
  const files = Array.isArray(b.attachments) ? b.attachments.slice(0, 20) : [];

  await env.DB.prepare(
    `INSERT INTO submissions (id, kind, ref, coll_ref, ref_is_tmp, defendant, client, email, phone,
       bond, premium, pay_method, subject, body, emailed, email_error, esign_id, esign_ok,
       file_count, ip, page, ua, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    id, kind, s(b.ref), s(b.coll), b.tmp ? 1 : 0, s(b.defendant), s(b.client), s(b.email), s(b.phone),
    s(b.bond), s(b.premium), s(b.payMethod), s(b.subject), String(b.text || "").slice(0, 60000),
    b.emailed ? 1 : 0, s(b.emailError),
    s(b.esign && (b.esign.id || b.esign.documentId)), b.esign && b.esign.ok ? 1 : 0,
    files.length, request.headers.get("cf-connecting-ip") || "", s(b.page), s(b.ua), Date.now()
  ).run();

  const stmts = [];
  files.forEach((f, i) => {
    const data = String((f && f.contentBase64) || "");
    const name = s(f && f.filename) || ("file-" + i);
    const parts = Math.max(1, Math.ceil(data.length / CHUNK));
    for (let p = 0; p < parts; p++) {
      stmts.push(env.DB.prepare(
        "INSERT INTO submission_files (submission_id, file_no, filename, part, parts, data) VALUES (?,?,?,?,?,?)"
      ).bind(id, i, name, p, parts, data.slice(p * CHUNK, (p + 1) * CHUNK)));
    }
  });
  // Small batches keep each request well inside D1's limits.
  for (let k = 0; k < stmts.length; k += 5) await env.DB.batch(stmts.slice(k, k + 5));

  return j({ ok: true, id, files: files.length });
}

async function ensureTables(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY, kind TEXT, ref TEXT, coll_ref TEXT, ref_is_tmp INTEGER,
      defendant TEXT, client TEXT, email TEXT, phone TEXT, bond TEXT, premium TEXT, pay_method TEXT,
      subject TEXT, body TEXT, emailed INTEGER, email_error TEXT, esign_id TEXT, esign_ok INTEGER,
      file_count INTEGER, ip TEXT, page TEXT, ua TEXT, created_at INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS submission_files (
      submission_id TEXT, file_no INTEGER, filename TEXT, part INTEGER, parts INTEGER, data TEXT,
      PRIMARY KEY (submission_id, file_no, part))`),
    db.prepare("CREATE INDEX IF NOT EXISTS submissions_created ON submissions (created_at)")
  ]);
}

function j(o, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
}
