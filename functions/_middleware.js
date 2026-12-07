// Google Analytics 4 for www.floridianpolicypros.com (approved by Carlos 2026-12-07).
// Added to every HTML page here so no generated page can miss it. Only the path
// is sent (no query string). Lead events: call and text taps, quote-hub clicks
// and form submits are sent as generate_lead.
const GA_ID = "G-M68GK5JBBC";
const GA_TAG = `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());
gtag("config","${GA_ID}",{page_location:location.origin+location.pathname});
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.href,m=h.indexOf("tel:")===0?"call":h.indexOf("sms:")===0?"text":h.indexOf("quote.floridianpolicypros.com")>-1?"quote_hub":null;if(m)gtag("event","generate_lead",{method:m,link_url:location.pathname})},true);
document.addEventListener("submit",function(e){gtag("event","generate_lead",{method:"form",form_id:(e.target&&e.target.id)||"form"})},true);</script>`;

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const response = await context.next();
  if (!(request.method === "GET" || request.method === "HEAD") || url.pathname.startsWith("/api/")) return response;
  const type = response.headers.get("Content-Type") || "";
  if (!type.includes("text/html")) return response;
  return new HTMLRewriter()
    .on("head", { element(el) { el.append(GA_TAG, { html: true }); } })
    .transform(response);
}
