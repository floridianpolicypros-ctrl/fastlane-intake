import { handleSelfPost } from "../self-post/lib/handle.js";
import { D1Repo } from "../self-post/lib/d1-repo.js";

// One public address for search engines: www.24hourbailbondsnearme.com.
// Page views on the old apply. subdomain get a permanent (301) redirect to the
// same path on www. API calls and form posts are never redirected, so payments,
// e-sign callbacks and application submissions keep working on either host.
//
// The home page on apply. is NOT redirected. Until 2026-11-25 GoDaddy sent
// www -> apply. with a permanent 301, and browsers cache that. A returning
// visitor would bounce apply/ -> www/ -> (cached) apply/ forever. apply/ serves
// the home page with its canonical set to www, so search engines still
// consolidate on www. Remove ROOT_EXEMPT after a few months.
const ROOT_EXEMPT = new Set(["/", "/index.html"]);
const CANONICAL_HOST = "www.24hourbailbondsnearme.com";
const OLD_HOSTS = new Set(["apply.24hourbailbondsnearme.com"]);

// The domain once ran a hacked WordPress site with ~20,000 spam posts
// (/?p=123, /?page_id=..). Google still remembers 1,450+ of them. Answer
// those old WordPress addresses with 410 Gone so Google drops them fast.
const WP_QUERY_KEYS = ["p", "page_id", "cat", "tag", "attachment_id", "m", "author"];
function isOldWordPressUrl(url) {
  if (url.pathname.startsWith("/wp-") || url.pathname === "/xmlrpc.php") return true;
  return ROOT_EXEMPT.has(url.pathname) && WP_QUERY_KEYS.some((k) => url.searchParams.has(k));
}

// Google Analytics 4 (approved by Carlos 2026-12-07). Added to every HTML page
// here so no page can miss it. Only the path is sent (no query string), so
// payment or e-sign ids in URLs never reach Google. Lead events: call and text
// taps, and any form submit, are sent as generate_lead.
const GA_ID = "G-5ZBF0Z61WX";
const GA_TAG = `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());
gtag("config","${GA_ID}",{page_location:location.origin+location.pathname});
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href^='tel:'],a[href^='sms:']");if(a)gtag("event","generate_lead",{method:a.href.slice(0,4)==="tel:"?"call":"text",link_url:location.pathname})},true);
document.addEventListener("submit",function(e){gtag("event","generate_lead",{method:"form",form_id:(e.target&&e.target.id)||"form"})},true);</script>`;

async function withAnalytics(response) {
  const type = response.headers.get("Content-Type") || "";
  if (!type.includes("text/html")) return response;
  return new HTMLRewriter()
    .on("head", { element(el) { el.append(GA_TAG, { html: true }); } })
    .transform(response);
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  if (url.pathname === "/api/self-post" || url.pathname.startsWith("/api/self-post/")) {
    const repo = context.env && context.env.SELF_POST_DB ? new D1Repo(context.env.SELF_POST_DB) : null;
    return handleSelfPost(request, context.env || {}, repo);
  }
  const isPageView = request.method === "GET" || request.method === "HEAD";
  if (isPageView && isOldWordPressUrl(url)) {
    return new Response("Gone", {
      status: 410,
      headers: { "Content-Type": "text/plain", "X-Robots-Tag": "noindex" },
    });
  }
  if (OLD_HOSTS.has(url.hostname) && isPageView && !url.pathname.startsWith("/api/") && !ROOT_EXEMPT.has(url.pathname)) {
    url.hostname = CANONICAL_HOST;
    url.protocol = "https:";
    url.port = "";
    // no-store: keep browsers from caching the redirect while hosts are moving,
    // so a later change can never trap a visitor in a stale redirect.
    return new Response(null, {
      status: 301,
      headers: { Location: url.toString(), "Cache-Control": "no-store" },
    });
  }
  const response = await context.next();
  if (!isPageView || url.pathname.startsWith("/api/")) return response;
  maybeRemind(context, url);
  return withAnalytics(response);
}

// 24-hour "still unsigned" reminders (/api/bond?action=remind). Pages has no
// cron, so ordinary page views run the sweep in the background, at most once
// per 15 minutes per isolate. The sweep claims each file with a conditional
// UPDATE, so overlapping sweeps can never send the same reminder twice, and a
// failure here never touches the page being served.
let lastRemindSweep = 0;
function maybeRemind(context, url) {
  const now = Date.now();
  if (now - lastRemindSweep < 15 * 60 * 1000) return;
  lastRemindSweep = now;
  context.waitUntil(fetch(url.origin + "/api/bond?action=remind").catch(() => {}));
}
