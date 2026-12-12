import { makeSafeFetch } from "./safeFetch.js";
import { D1Store } from "./store.js";
import { decodePubSub, normalizeReview, parseEmailEvent } from "./gbp.js";
import { handleReview, ingestOptInEmail, ingestVineEmail, pollOnce, handleAlloInbound } from "./engine.js";
import { sendAlloSms, sendEmail, toE164 } from "./outbound.js";

function makeCtx(env) {
  const fetchFn = makeSafeFetch(fetch);
  return {
    store: new D1Store(env.DB),
    fetch: fetchFn,
    now: () => Date.now(),
    sms: (to, msg) => sendAlloSms(env, fetchFn, to, msg),
    email: (m) => sendEmail(env, fetchFn, m),
  };
}

async function googleToken(env, fetchFn) {
  const r = await fetchFn("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GBP_CLIENT_ID, client_secret: env.GBP_CLIENT_SECRET,
      refresh_token: env.GBP_REFRESH_TOKEN, grant_type: "refresh_token",
    }),
  });
  return (await r.json()).access_token;
}

// Pub/Sub gives a review resource name; pull the review and the location's Place ID from Google.
async function fetchReviewFromPubSub(env, ctx, evt) {
  const token = await googleToken(env, ctx.fetch);
  const h = { Authorization: `Bearer ${token}` };
  const review = await (await ctx.fetch(`https://mybusiness.googleapis.com/v4/${evt.reviewName}`, { headers: h })).json();
  const locId = evt.reviewName.split("/locations/")[1].split("/")[0];
  const loc = await (await ctx.fetch(
    `https://mybusinessbusinessinformation.googleapis.com/v1/locations/${locId}?readMask=metadata`, { headers: h })).json();
  return normalizeReview({ placeId: loc?.metadata?.placeId, review });
}

async function syncClover(env, ctx) {
  if (!env.CLOVER_TOKEN || !env.CLOVER_MERCHANT_ID) return;
  const url = `https://api.clover.com/v3/merchants/${env.CLOVER_MERCHANT_ID}/customers?expand=phoneNumbers,emailAddresses&limit=1000`;
  const data = await (await ctx.fetch(url, { headers: { Authorization: `Bearer ${env.CLOVER_TOKEN}` } })).json();
  for (const c of data.elements || []) {
    const name = `${c.firstName || ""} ${c.lastName || ""}`.trim();
    const phone = toE164(c.phoneNumbers?.elements?.[0]?.phoneNumber);
    if (!name || !phone) continue;
    await env.DB.prepare(
      "INSERT INTO clients (full_name,phone,email,source,last_activity_at) SELECT ?,?,?,'clover',? " +
      "WHERE NOT EXISTS (SELECT 1 FROM clients WHERE phone=? AND source='clover')"
    ).bind(name, phone, c.emailAddresses?.elements?.[0]?.emailAddress || null,
      new Date(c.customerSince || Date.now()).toISOString(), phone).run();
  }
}

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method !== "POST") return json({ ok: true, service: "bbrc-release-alerts" });
    if (url.searchParams.get("token") !== env.INGEST_TOKEN) return json({ error: "unauthorized" }, 401);
    const ctx = makeCtx(env);
    const body = await req.json();

    switch (url.pathname) {
      case "/gbp/pubsub": {
        const evt = decodePubSub(body);
        if (!evt || evt.type !== "NEW_REVIEW" || !evt.reviewName) return json({ result: "IGNORED" });
        return json(await handleReview(ctx, await fetchReviewFromPubSub(env, ctx, evt)));
      }
      case "/gbp/email":
        return json(await handleReview(ctx, parseEmailEvent(body)));
      case "/ingest/optin":
        return json(await ingestOptInEmail(ctx, body));
      case "/ingest/vine":
        return json(await ingestVineEmail(ctx, body));
      case "/ingest/client": // Allo contact/SMS events (via Allo webhook or Zapier)
        await env.DB.prepare("INSERT INTO clients (full_name,phone,email,source,last_activity_at) VALUES (?,?,?,'allo',?)")
          .bind(body.full_name, toE164(body.phone), body.email || null, body.last_activity_at || new Date().toISOString()).run();
        return json({ result: "OK" });
      case "/allo/inbound":
        return json(await handleAlloInbound(ctx, body));
      default:
        return json({ error: "not found" }, 404);
    }
  },

  // Cron: */5 * * * *
  async scheduled(event, env, c) {
    const ctx = makeCtx(env);
    c.waitUntil((async () => {
      await pollOnce(ctx);
      if (new Date(event.scheduledTime).getUTCMinutes() < 5) await syncClover(env, ctx); // hourly
    })());
  },
};
