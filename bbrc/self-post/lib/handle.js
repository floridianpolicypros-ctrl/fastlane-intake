import { fetchCloverPayment } from "./clover.js";
import { flowEnabled, liveApproved, publicOrigin } from "./flags.js";
import { tokenOk } from "./ids.js";
import { ECASEVIEW_SEARCH_URL } from "./messages.js";
import {
  addExtraSlot, addUpload, applyCloverPayment, beginClover, beginZelle, bookFromText,
  chooseWarrant, decideApproval, handleInboundSms, ingestZelleMail, markArrived,
  markCloverPaid, present, resolveWarrant, saveCosigner, saveEmployment, saveReferences, saveSocial,
  saveVehicle, setBond, setWarrantDate, startApplication, warrantView,
} from "./service.js";
import { verifyFileToken } from "./tokens.js";
import { zelleConfig } from "./zelle.js";

const SECURITY = {
  "cache-control": "no-store",
  "x-robots-tag": "noindex",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...SECURITY, "content-type": "application/json; charset=utf-8" },
  });
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { ...SECURITY, "content-type": "text/html; charset=utf-8" },
  });
}

function partsOf(pathname) {
  const path = pathname.replace(/\/$/, "") || "/";
  if (path === "/api/self-post") return [];
  if (!path.startsWith("/api/self-post/")) return null;
  return path.slice("/api/self-post/".length).split("/").filter(Boolean);
}

function presentedToken(request, url) {
  return request.headers.get("x-ingest-token") || url.searchParams.get("token") || "";
}

function requireIngest(request, url, env) {
  if (!env.INGEST_TOKEN) return json({ ok: false, error: "INGEST_TOKEN is not set." }, 503);
  if (!tokenOk(presentedToken(request, url), env.INGEST_TOKEN)) return json({ ok: false, error: "Unauthorized" }, 401);
  return null;
}

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

function view(result, env) {
  if (!result || !result.application) return result;
  const copy = { ...result, application: present(result.application, env) };
  if (liveApproved(env)) delete copy.taskId;
  if (liveApproved(env)) delete copy.approvalToken;
  return copy;
}

function respond(result, env) {
  const status = result && result.ok === false ? (result.status || 400) : 200;
  return json(view(result, env), status);
}

export async function handleSelfPost(request, env, repo, fetchFn = fetch) {
  const url = new URL(request.url);
  const parts = partsOf(url.pathname);
  if (parts === null) return null;
  const now = new Date();
  const bucket = env.SELF_POST_FILES || null;

  if (parts.length === 0 && request.method === "GET") {
    return json({
      ok: true,
      enabled: flowEnabled(env),
      live: liveApproved(env),
      testMode: flowEnabled(env) && !liveApproved(env),
      zelleConfigured: !!(zelleConfig(env).recipient && zelleConfig(env).name),
      mapsConfigured: !!env.JAIL_MAPS_URL,
      photoConfigured: !!env.JAIL_PHOTO_URL,
    });
  }

  if (!flowEnabled(env)) return json({ ok: false, error: "Not found" }, 404);
  if (!repo) return json({ ok: false, error: "Database is not configured.", code: "D1_UNBOUND" }, 503);

  if (parts[0] === "applications" && parts.length === 1 && request.method === "POST") {
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
    return respond(await startApplication(repo, body, now), env);
  }

  if (parts[0] === "applications" && parts.length >= 2) {
    const id = parts[1];
    const action = parts[2] || "";
    const sub = parts[3] || "";

    if (!action && request.method === "GET") {
      const r = await warrantView(repo, env, id, now, fetchFn);
      if (!r.ok) return json(r, r.status);
      return json({ ok: true, application: present(r.application, env) });
    }
    if (action === "events" && request.method === "GET") {
      const stream = new ReadableStream({
        async start(controller) {
          const enc = new TextEncoder();
          const send = (obj) => controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
          try {
            for (let i = 0; i < 12; i++) {
              const r = await warrantView(repo, env, id, new Date(), fetchFn);
              if (!r.ok) { send(r); break; }
              const app = present(r.application, env);
              send({ ok: true, warrant: app.warrant, bond: app.bond });
              if (app.warrant.status && app.warrant.status !== "pending") break;
              await new Promise((resolve) => setTimeout(resolve, 2000));
            }
          } finally {
            controller.close();
          }
        },
      });
      return new Response(stream, {
        headers: { ...SECURITY, "content-type": "text/event-stream", "cache-control": "no-cache" },
      });
    }
    if (request.method === "POST" && action === "warrant") {
      const body = await readJson(request);
      if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
      const yes = body.yes === true || body.yes === "yes" || body.yes === "1";
      return respond(await chooseWarrant(repo, env, id, yes, now, fetchFn), env);
    }
    if (request.method === "POST" && action === "bond") {
      const body = await readJson(request);
      if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
      return respond(await setBond(repo, id, body.bondAmount, now), env);
    }
    if (request.method === "POST" && action === "warrant-date") {
      const body = await readJson(request);
      if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
      return respond(await setWarrantDate(repo, id, body.warrantIssueDate, now), env);
    }
    if (request.method === "POST" && action === "cosigner") {
      const body = await readJson(request);
      if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
      return respond(await saveCosigner(repo, id, body, now), env);
    }
    if (request.method === "POST" && action === "vehicle") return respond(await saveVehicle(repo, id, await readJson(request) || {}, now), env);
    if (request.method === "POST" && action === "employment") return respond(await saveEmployment(repo, id, await readJson(request) || {}, now), env);
    if (request.method === "POST" && action === "social") return respond(await saveSocial(repo, id, await readJson(request) || {}, now), env);
    if (request.method === "POST" && action === "references") return respond(await saveReferences(repo, id, await readJson(request) || {}, now), env);
    if (request.method === "POST" && action === "book") {
      const body = await readJson(request);
      if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
      return respond(await bookFromText(repo, env, id, String(body.number ?? body.text ?? ""), now, fetchFn), env);
    }
    if (request.method === "POST" && action === "arrived") {
      return respond(await markArrived(repo, env, id, now, fetchFn), env);
    }
    if (request.method === "POST" && action === "uploads") {
      const form = await request.formData();
      const file = form.get("file");
      if (!file || typeof file.arrayBuffer !== "function") return json({ ok: false, error: "Choose a photo." }, 400);
      const r = await addUpload(repo, bucket, id, {
        kind: String(form.get("kind") || ""),
        type: file.type || "",
        bytes: await file.arrayBuffer(),
        profileName: String(form.get("profileName") || ""),
        profileUrl: String(form.get("profileUrl") || ""),
      }, now);
      return respond(r, env);
    }
    if (request.method === "POST" && action === "pay" && sub === "clover") {
      return respond(await beginClover(repo, env, id, now, fetchFn), env);
    }
    if (request.method === "POST" && action === "pay" && sub === "zelle") {
      return respond(await beginZelle(repo, env, id, now), env);
    }
    if (request.method === "GET" && action === "payment") {
      const full = await repo.getApplication(id);
      if (!full) return json({ ok: false, error: "Not found" }, 404);
      const shown = present({ ...full, uploads: full.uploads || [], references: [], reference_count: 0 }, env);
      return json({
        ok: true,
        payment: shown.payment,
        bookingUnlocked: !!full.booking_unlocked,
        offer: full.offer,
        booked: full.booked_slot,
      });
    }
    if (request.method === "POST" && action === "test" && sub === "clover-paid") {
      if (liveApproved(env)) return json({ ok: false, error: "Not found" }, 404);
      const denied = requireIngest(request, url, env);
      if (denied) return denied;
      const app = await repo.getApplication(id);
      if (!app) return json({ ok: false, error: "Not found" }, 404);
      if (!app.premium_cents) return json({ ok: false, error: "No premium to mark paid." }, 400);
      const updated = await markCloverPaid(repo, env, app, now, fetchFn);
      return json({ ok: true, application: present(updated, env) });
    }
  }

  if (parts[0] === "agent" && parts[1] && request.method === "GET") {
    const task = await repo.getWarrantTask(parts[1]);
    if (!task) return json({ ok: false, error: "Not found" }, 404);
    const app = await repo.getApplication(task.application_id);
    if (!app) return json({ ok: false, error: "Not found" }, 404);
    return json({
      ok: true,
      task: { id: task.id, status: task.status },
      defendant: { fullName: app.full_name, dob: app.dob, mobile: app.mobile },
      searchUrl: ECASEVIEW_SEARCH_URL,
      note: "Look the case up yourself. This page does not open the Clerk site.",
    });
  }
  if (parts[0] === "agent" && parts[1] && request.method === "POST") {
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
    return respond(await resolveWarrant(repo, parts[1], body, now), env);
  }

  if (parts[0] === "hooks" && parts[1] === "clover" && request.method === "POST") {
    const raw = await request.text();
    let body = {};
    try { body = JSON.parse(raw); } catch { body = {}; }
    if (body.verificationCode) {
      const { deliver } = await import("./deliver.js");
      await deliver(repo, env, [{
        channel: "email",
        to: env.CARLOS_EMAIL || "bailbondreleasecenter@gmail.com",
        subject: "Clover webhook verification code",
        body: `Clover verification code: ${body.verificationCode}`,
      }], fetchFn, now);
      return new Response("ok", { status: 200, headers: SECURITY });
    }
    if (!env.CLOVER_WEBHOOK_SECRET) return json({ ok: false, error: "Webhook secret is not set." }, 503);
    const auth = request.headers.get("x-clover-auth") || "";
    if (!tokenOk(auth, env.CLOVER_WEBHOOK_SECRET)) return json({ ok: false, error: "Bad signature" }, 403);
    const merchants = body.merchants || {};
    const results = [];
    for (const mid of Object.keys(merchants)) {
      for (const ev of merchants[mid] || []) {
        const objectId = String(ev.objectId || "");
        if (!/^P:/.test(objectId) && !/payment/i.test(String(ev.type || ""))) continue;
        let payment = ev;
        if (env.CLOVER_API_TOKEN || env.CLOVER_TOKEN) {
          const full = await fetchCloverPayment(env, fetchFn, objectId);
          if (full) payment = full;
        }
        results.push(await applyCloverPayment(repo, env, payment, now, fetchFn));
      }
    }
    return json({ ok: true, results });
  }

  if (parts[0] === "ingest" && parts[1] === "zelle" && request.method === "POST") {
    const denied = requireIngest(request, url, env);
    if (denied) return denied;
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
    const result = await ingestZelleMail(repo, env, body, now, fetchFn);
    if (liveApproved(env)) delete result.approvalToken;
    return json(result);
  }

  if (parts[0] === "allo" && parts[1] === "inbound" && request.method === "POST") {
    const denied = requireIngest(request, url, env);
    if (denied) return denied;
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
    const from = body.from || body.phone || body.from_number;
    const text = body.text || body.message || body.body || "";
    return json(await handleInboundSms(repo, env, { from, text }, now, fetchFn));
  }

  if (parts[0] === "approve" && request.method === "GET") {
    const token = url.searchParams.get("token") || "";
    const row = token ? await repo.getApproval(token) : null;
    if (!row) return html("<p>That approval link is closed.</p>", 404);
    const app = await repo.getApplication(row.application_id);
    const name = app ? app.full_name : "this defendant";
    if (row.status !== "pending") return html(`<p>Already ${row.status} for ${escapeHtml(name)}.</p>`);
    return html(`<!doctype html><meta name="robots" content="noindex"><title>Approve Zelle</title>
      <body style="font-family:sans-serif;padding:24px">
      <h1>Zelle payment</h1>
      <p>${escapeHtml(name)} is waiting. Booking stays locked until you approve.</p>
      <form method="POST" action="/api/self-post/approve?token=${encodeURIComponent(token)}">
        <button name="decision" value="approve" type="submit">Approve</button>
        <button name="decision" value="decline" type="submit">Decline</button>
      </form></body>`);
  }
  if (parts[0] === "approve" && request.method === "POST") {
    const token = url.searchParams.get("token") || "";
    let decision = url.searchParams.get("decision") || "";
    const ctype = request.headers.get("content-type") || "";
    if (ctype.includes("application/json")) {
      const body = await readJson(request);
      decision = body && (body.decision || (body.approve ? "approve" : "decline"));
    } else if (ctype.includes("form")) {
      const form = await request.formData();
      decision = String(form.get("decision") || decision);
    }
    const r = await decideApproval(repo, env, token, decision === "approve", now, fetchFn);
    if (!r.ok) return html(`<p>${escapeHtml(r.error)}</p>`, r.status);
    return html(`<p>${r.approved ? "Approved. The defendant can book." : "Declined. Booking stays locked."}</p>`);
  }

  if (parts[0] === "file" && request.method === "GET") {
    const token = url.searchParams.get("token") || "";
    const claims = await verifyFileToken(env.SELF_POST_SIGNING_SECRET, token);
    if (!claims) return json({ ok: false, error: "Link expired or not valid." }, 403);
    if (!bucket) return json({ ok: false, error: "File storage is not configured." }, 503);
    const obj = await bucket.get(claims.key);
    if (!obj) return json({ ok: false, error: "File not found." }, 404);
    const bytes = await obj.arrayBuffer();
    const type = (obj.httpMetadata && obj.httpMetadata.contentType) || "application/octet-stream";
    return new Response(bytes, {
      headers: {
        ...SECURITY,
        "content-type": type,
        "content-disposition": "attachment",
      },
    });
  }

  if (parts[0] === "roster" && request.method === "POST") {
    const denied = requireIngest(request, url, env);
    if (denied) return denied;
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "Bad JSON" }, 400);
    return json(await addExtraSlot(repo, body));
  }
  if (parts[0] === "roster" && request.method === "GET") {
    const denied = requireIngest(request, url, env);
    if (denied) return denied;
    const { upcomingSlots } = await import("./booking.js");
    return json({ ok: true, offer: upcomingSlots({ now, extraSlots: await repo.listSlots(), takenKeys: [] }) });
  }

  if (parts[0] === "test" && parts[1] === "open-tasks" && request.method === "GET") {
    if (liveApproved(env)) return json({ ok: false, error: "Not found" }, 404);
    const denied = requireIngest(request, url, env);
    if (denied) return denied;
    return json({ ok: true, tasks: await repo.listOpenWarrantTasks() });
  }

  return json({ ok: false, error: "Not found" }, 404);
}

function escapeHtml(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export { publicOrigin };
