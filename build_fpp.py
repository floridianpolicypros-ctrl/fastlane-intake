#!/usr/bin/env python3
"""Builds the static Floridian Policy Pros site into fpp/.

Every page is plain HTML: all text, titles, descriptions and structured data
are in the file itself, so search engines and AI assistants that do not run
JavaScript can read everything. Run: python3 build_fpp.py
"""
import json, html, datetime, pathlib

OUT = pathlib.Path(__file__).parent / "fpp"
SITE = "https://www.floridianpolicypros.com"
TODAY = datetime.date.today().isoformat()
PHONE = "561-777-0777"
TEL = "tel:+15617770777"
QUOTE_URL = "https://quote.floridianpolicypros.com/"
LOGIN_URL = "https://customerservice.agentinsure.com/EzlynxCustomerService/floridianpolicypros/Account/LogIn"
EMAIL = "carlos@floridianpolicypros.com"
ADDRESS = "800 S Congress Ave, Suite B, West Palm Beach, FL 33406"
LEGAL_NAME = "Floridian Policy Pros"
NAP_PHONE = "(561) 777-0777"
OFFICE_STEM = "west-palm-beach-insurance-agency-consultation-room-floridian-policy-pros"
LICENSE = "Florida agency license L110695"
HOURS = "Open 7 days, 9 AM to 5 PM"

ORG_ID = SITE + "/#agency"
ORG = {
    "@type": ["InsuranceAgency", "LocalBusiness"],
    "@id": ORG_ID,
    "name": "Floridian Policy Pros",
    "legalName": "Floridian Policy Pros",
    "alternateName": LEGAL_NAME,
    "slogan": "Shining light on all your insurance needs.",
    "description": "Independent insurance agency in West Palm Beach, Florida. We shop 30+ A-rated carriers for homeowners, flood, auto and business insurance across Palm Beach County. Se habla español.",
    "url": SITE + "/",
    "logo": SITE + "/img/logo.png",
    "image": [SITE + "/img/og.jpg",
              SITE + "/img/" + OFFICE_STEM + "-1600w.jpg"],
    "photo": {"@type": "ImageObject", "@id": SITE + "/#office-photo",
              "contentUrl": SITE + "/img/" + OFFICE_STEM + "-1600w.jpg",
              "url": SITE + "/img/" + OFFICE_STEM + "-1600w.webp",
              "encodingFormat": "image/jpeg", "width": 1600, "height": 1066,
              "name": "Floridian Policy Pros consultation room, West Palm Beach, FL",
              "caption": "Client consultation room at Floridian Policy Pros, 800 S Congress Ave, Suite B, West Palm Beach, FL 33406",
              "description": "Independent insurance agency office in West Palm Beach serving Palm Beach County with homeowners, flood, auto and business insurance.",
              "representativeOfPage": False, "creditText": "Floridian Policy Pros",
              "creator": {"@id": ORG_ID}, "license": SITE + "/privacy"},
    "telephone": "+1-561-777-0777",
    "email": EMAIL,
    "foundingDate": "2020",
    "address": {"@type": "PostalAddress", "streetAddress": "800 S Congress Ave, Suite B", "addressLocality": "West Palm Beach",
                "addressRegion": "FL", "postalCode": "33406", "addressCountry": "US"},
    "openingHoursSpecification": [{"@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        "opens": "09:00", "closes": "17:00"}],
    "areaServed": [{"@type": "State", "name": "Florida", "sameAs": "https://en.wikipedia.org/wiki/Florida"},
                   {"@type": "AdministrativeArea", "name": "Palm Beach County, Florida"},
                   {"@type": "City", "name": "West Palm Beach"}, {"@type": "City", "name": "Wellington"},
                   {"@type": "City", "name": "Lake Worth Beach"}, {"@type": "City", "name": "Boynton Beach"},
                   {"@type": "City", "name": "Delray Beach"}, {"@type": "City", "name": "Boca Raton"},
                   {"@type": "City", "name": "Palm Beach Gardens"}, {"@type": "City", "name": "Jupiter"},
                   {"@type": "City", "name": "Royal Palm Beach"}, {"@type": "City", "name": "Greenacres"},
                   {"@type": "City", "name": "Palm Springs"}, {"@type": "City", "name": "Riviera Beach"}],
    "knowsLanguage": ["en", "es"],
    "priceRange": "Free quotes",
    "identifier": {"@type": "PropertyValue", "name": "Florida DFS agency license", "value": "L110695"},
    "founder": {"@type": "Person", "name": "Carlos Sevilla", "jobTitle": "Licensed Florida insurance agent"},
    "sameAs": ["https://www.instagram.com/floridianpolicypros/",
               "https://www.facebook.com/profile.php?id=61558585990114",
               "https://www.yelp.com/biz/floridian-policy-pros-west-palm-beach",
               "https://ezlocal.com/fl/west-palm-beach/independent-insurance-agency/0919953986",
               "https://g.page/r/CQSdbFe48xNYEBM",
               "https://www.youtube.com/channel/UC2DOJArlx52loC1sQs25J8w"],
    "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Insurance", "itemListElement": [
        {"@type": "Offer", "itemOffered": {"@type": "Service", "name": n}} for n in
        ["Homeowners insurance", "Flood insurance", "Auto insurance", "Condo insurance", "Renters insurance",
         "Business insurance", "Commercial auto insurance", "General liability insurance", "Workers' compensation insurance",
         "Boat, motorcycle and RV insurance", "Life insurance"]]},
}

ALT = {"/": "/seguro-en-espanol", "/homeowners-insurance": "/es/seguro-de-casa", "/flood-insurance": "/es/seguro-de-inundacion",
       "/auto-insurance": "/es/seguro-de-auto", "/contact-us": "/es/contacto",
       "/blog/leaving-citizens-insurance-florida": "/es/salir-de-citizens", "/blog/wind-mitigation-inspection-florida": "/es/mitigacion-de-viento",
       "/blog/condo-insurance-florida": "/es/seguro-de-condominio", "/blog/hurricane-insurance-checklist-florida": "/es/lista-seguro-huracan"}
ALT.update({v: k for k, v in list(ALT.items())})
NAV_ES = [("/seguro-en-espanol", "Inicio"), ("/es/seguro-de-casa", "Casa"), ("/es/seguro-de-inundacion", "Inundación"),
          ("/es/seguro-de-auto", "Auto"), ("/es/contacto", "Contacto"), ("/", "English")]
NAV = [("/", "Home"), ("/homeowners-insurance", "Homeowners"), ("/flood-insurance", "Flood"),
       ("/auto-insurance", "Auto"), ("/business-insurance", "Business"), ("/faq", "FAQ"),
       ("/about", "About"), ("/contact-us", "Contact"), ("/seguro-en-espanol", "Español")]

CSS = """
:root{--navy:#0D2458;--gold:#F1B80B;--sky:#2E8BD8;--ink:#1b2533;--muted:#5b6b82;--line:#dfe6f0;--bg:#f6f8fc}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;font-family:Montserrat,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:var(--ink);background:#fff;line-height:1.6;font-size:16.5px}
a{color:var(--sky)}
.bar{background:var(--navy);color:#fff;font-size:13.5px}
.bar .in{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;max-width:1080px;margin:0 auto;padding:7px 18px}
.bar a{color:#fff;text-decoration:none;font-weight:700}
header.site{border-bottom:1px solid var(--line);background:#fff}
header.site .in{max-width:1080px;margin:0 auto;padding:10px 18px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--navy);font-weight:800;font-size:19px}
.brand img{height:60px;width:auto}
nav.main{display:flex;flex-wrap:wrap;gap:2px}
nav.main a{color:var(--navy);text-decoration:none;font-weight:600;font-size:14px;padding:7px 10px;border-radius:8px}
nav.main a:hover,nav.main a.on{background:#eef3fb}
.hero{background:linear-gradient(135deg,#0D2458 0%,#173a80 60%,#2E8BD8 100%);color:#fff}
.hero .in{max-width:1080px;margin:0 auto;padding:46px 18px 42px}
.kicker{color:var(--gold);font-weight:800;letter-spacing:.08em;font-size:13px;text-transform:uppercase;margin:0 0 8px}
h1{font-size:clamp(28px,4.6vw,44px);line-height:1.15;margin:0 0 14px;font-weight:800}
.hero p.lead{font-size:18px;max-width:720px;margin:0 0 22px;color:#e3ecfa}
.btns{display:flex;flex-wrap:wrap;gap:10px}
.btn{display:inline-block;text-decoration:none;font-weight:800;border-radius:10px;padding:13px 20px;font-size:15.5px}
.btn.gold{background:var(--gold);color:#1a1400}.btn.white{background:#fff;color:var(--navy)}.btn.line{border:2px solid #fff;color:#fff}
.btn.navy{background:var(--navy);color:#fff}
.trust{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:20px;font-size:14px;color:#cfe0f7;padding:0;list-style:none}
.trust li:before{content:"\\2713  ";color:var(--gold);font-weight:800}
main .in{max-width:1080px;margin:0 auto;padding:34px 18px}
h2{color:var(--navy);font-size:clamp(22px,3vw,28px);line-height:1.25;margin:34px 0 12px}
h3{color:var(--navy);font-size:18px;margin:22px 0 6px}
.answer{background:#f1f6fe;border-left:5px solid var(--sky);padding:14px 18px;border-radius:8px;font-size:17px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;margin:16px 0}
.card{border:1px solid var(--line);border-radius:14px;padding:18px;background:#fff;text-decoration:none;color:inherit;display:block}
a.card:hover{border-color:var(--sky);box-shadow:0 4px 14px rgba(13,36,88,.08)}
.card h3{margin:0 0 6px}.card p{margin:0;color:var(--muted);font-size:15px}
.facts{width:100%;border-collapse:collapse;margin:12px 0;font-size:15px}
.facts th,.facts td{border:1px solid var(--line);padding:9px 11px;text-align:left;vertical-align:top}
.facts th{background:var(--bg);color:var(--navy);width:34%}
.faq details{border:1px solid var(--line);border-radius:10px;padding:12px 16px;margin:8px 0;background:#fff}
.faq summary{font-weight:700;color:var(--navy);cursor:pointer}
.faq details p{margin:8px 0 0}
.cta{background:var(--navy);color:#fff;border-radius:16px;padding:26px;margin:36px 0 10px}
.cta h2{color:#fff;margin-top:0}.cta p{color:#d9e5f7}
.note{font-size:13.5px;color:var(--muted)}
main figure{margin:18px 0 6px;max-width:800px}main figure img{width:100%;height:auto;border-radius:14px;display:block}main figcaption{margin-top:8px;font-size:15px;color:var(--muted)}
ul.checks{padding-left:20px}ul.checks li{margin:5px 0}
footer.site{background:#0a1b44;color:#c9d6ee;font-size:14.5px;margin-top:30px}
footer.site .in{max-width:1080px;margin:0 auto;padding:30px 18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px}
footer.site a{color:#fff}footer.site h4{color:var(--gold);margin:0 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:.06em}
footer.site ul{list-style:none;padding:0;margin:0}footer.site li{margin:4px 0}
.legal{border-top:1px solid #1f3266;text-align:center;padding:14px 18px;font-size:12.5px;color:#9fb0d0}
.callfab{position:fixed;right:14px;bottom:14px;background:var(--gold);color:#1a1400;font-weight:800;text-decoration:none;border-radius:999px;padding:13px 18px;box-shadow:0 6px 18px rgba(0,0,0,.25);z-index:9}
section.lead{border:1px solid var(--line);border-radius:16px;padding:22px;background:var(--bg);margin:30px 0}
.lead h2{margin-top:0}.lead form{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.lead label{display:flex;flex-direction:column;font-weight:700;font-size:16px;color:var(--navy);gap:5px}
.lead input,.lead select,.lead textarea{font:inherit;font-weight:400;padding:11px 12px;border:1px solid #c9d4e4;border-radius:10px;background:#fff;color:var(--ink);width:100%}
.lead .full{grid-column:1/-1}.lead .consent{flex-direction:row;align-items:flex-start;gap:8px;font-weight:400;color:var(--muted);font-size:13px}
.lead .consent input{width:auto;margin-top:3px}.lead button{font:inherit;font-weight:800;background:var(--gold);color:#1a1400;border:0;border-radius:10px;padding:14px 20px;cursor:pointer;font-size:16px}
.lead .hp{position:absolute;left:-9999px}.lead .msg{grid-column:1/-1;font-weight:700;margin:0}
@media(min-width:900px){.callfab{display:none}}
@media(max-width:700px){nav.main{width:100%;overflow-x:auto;flex-wrap:nowrap}nav.main a{white-space:nowrap}.brand img{height:48px}.bar,nav.main a,.kicker,.trust,.card p,.facts,.note,main figcaption,footer.site,footer.site h4,.legal,.lead .consent{font-size:16px}}
"""

# Consultation room at 800 S Congress Ave, Suite B. Alt and caption use the official NAP.
OFFICE_FIGURE = f"""<figure>
<picture>
<source type="image/webp" srcset="/img/{OFFICE_STEM}-800w.webp 800w, /img/{OFFICE_STEM}-1200w.webp 1200w, /img/{OFFICE_STEM}-1600w.webp 1600w" sizes="(max-width:800px) 100vw, 800px">
<source type="image/jpeg" srcset="/img/{OFFICE_STEM}-800w.jpg 800w, /img/{OFFICE_STEM}-1200w.jpg 1200w, /img/{OFFICE_STEM}-1600w.jpg 1600w" sizes="(max-width:800px) 100vw, 800px">
<img src="/img/{OFFICE_STEM}-1200w.jpg" width="1200" height="800" loading="lazy" decoding="async" alt="Client consultation room at Floridian Policy Pros insurance agency, {ADDRESS}, {NAP_PHONE}, where agents review home, flood, auto and business insurance quotes for Palm Beach County residents">
</picture>
<figcaption>Meet with a Floridian Policy Pros agent in person at {ADDRESS} or call {NAP_PHONE}.</figcaption>
</figure>"""


def esc(s):
    return html.escape(s, quote=True)


def faq_schema(faqs, url):
    return {"@type": "FAQPage", "@id": url + "#faq", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]}


def faq_html(faqs, heading="Frequently asked questions"):
    items = "".join(f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in faqs)
    return f'<h2 id="faq">{esc(heading)}</h2><div class="faq">{items}</div>'


def cta_block(lang="en"):
    if lang == "es":
        return (f'<section class="cta"><h2>Cotice gratis hoy</h2><p>Comparamos más de 30 aseguradoras con calificación A. '
                f'Llame al {PHONE} o pida su cotización en línea. Se habla español.</p><div class="btns">'
                f'<a class="btn gold" href="{TEL}">Llamar {PHONE}</a><a class="btn white" href="{QUOTE_URL}" rel="noopener">Cotización en línea</a></div></section>')
    return (f'<section class="cta"><h2>Get a free quote today</h2><p>We shop 30+ A-rated carriers for you. '
            f'Call {PHONE} or start your quote online. Se habla español.</p><div class="btns">'
            f'<a class="btn gold" href="{TEL}">Call {PHONE}</a><a class="btn white" href="{QUOTE_URL}" rel="noopener">Instant online quote</a></div></section>')


def lead_form(source, lang="en", default="Homeowners"):
    """On-site quote request. Posts to /api/lead, which alerts the agency by email and text."""
    es = lang == "es"
    opts = [("Homeowners", "Casa"), ("Flood", "Inundación"), ("Auto", "Auto"), ("Condo or renters", "Condominio o inquilino"),
            ("Business", "Negocio"), ("Wind mitigation review", "Revisión de mitigación de viento"),
            ("Citizens review", "Revisión de Citizens"), ("Other", "Otro")]
    o = "".join(f'<option value="{esc(en)}"{" selected" if en == default else ""}>{esc(sp if es else en)}</option>' for en, sp in opts)
    t = (lambda en, sp: sp if es else en)
    return f"""<section class="lead" id="quote"><h2>{t("Request a free quote", "Pida una cotización gratis")}</h2>
<p>{t("Tell us what you need and a licensed agent will call you back, usually the same day. Prefer to talk now? Call", "Díganos qué necesita y un agente con licencia le llamará, normalmente el mismo día. ¿Prefiere hablar ahora? Llame al")} <a href="{TEL}">{PHONE}</a>.</p>
<form method="post" action="/api/lead" data-lead>
<input type="hidden" name="source" value="{esc(source)}"><input type="hidden" name="lang" value="{lang}">
<label class="hp" aria-hidden="true">Company<input name="company" tabindex="-1" autocomplete="off"></label>
<label>{t("Full name", "Nombre completo")}<input name="name" required autocomplete="name" maxlength="80"></label>
<label>{t("Mobile phone", "Teléfono celular")}<input name="phone" type="tel" required autocomplete="tel" maxlength="20" inputmode="tel"></label>
<label>{t("Email (optional)", "Correo (opcional)")}<input name="email" type="email" autocomplete="email" maxlength="120"></label>
<label>{t("ZIP code", "Código postal")}<input name="zip" inputmode="numeric" pattern="[0-9]{{5}}" maxlength="5" autocomplete="postal-code"></label>
<label>{t("Coverage", "Cobertura")}<select name="coverage">{o}</select></label>
<label>{t("Best time to call", "Mejor hora para llamar")}<select name="time"><option>{t("Any time", "Cualquier hora")}</option><option>{t("Morning", "Mañana")}</option><option>{t("Afternoon", "Tarde")}</option></select></label>
<label class="full">{t("Anything we should know? (optional)", "¿Algo que debamos saber? (opcional)")}<textarea name="note" rows="3" maxlength="600"></textarea></label>
<label class="consent full"><input type="checkbox" name="consent" value="yes" required> {t("I agree that Floridian Policy Pros may call, text or email me about my insurance quote. Consent is not a condition of purchase. Message and data rates may apply.", "Acepto que Floridian Policy Pros me llame, envíe mensajes de texto o correos sobre mi cotización. El consentimiento no es condición de compra. Pueden aplicar tarifas de mensajes y datos.")}</label>
<div class="full"><button type="submit">{t("Request my quote", "Pedir mi cotización")}</button></div>
<p class="msg" role="status" aria-live="polite"></p>
</form></section>"""


def page(path, title, desc, h1, lead, body, faqs=None, kicker="Floridian Policy Pros", crumbs=None,
         lang="en", extra_schema=None, article=None, hero_buttons=True, sitemap_priority="0.8",
         form=None, form_default="Homeowners", primary_image=False):
    url = SITE + (path if path != "/" else "/")
    webpage = {"@type": "WebPage", "@id": url + "#webpage", "url": url, "name": title, "description": desc,
               "isPartOf": {"@id": SITE + "/#website"}, "about": {"@id": ORG_ID},
               "inLanguage": "es-US" if lang == "es" else "en-US", "dateModified": TODAY}
    if primary_image:
        webpage["primaryImageOfPage"] = {"@id": SITE + "/#office-photo"}
    graph = [ORG, {"@type": "WebSite", "@id": SITE + "/#website", "url": SITE + "/", "name": "Floridian Policy Pros",
                   "publisher": {"@id": ORG_ID}, "inLanguage": ["en-US", "es-US"]},
             webpage]
    if crumbs:
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + p} for i, (p, n) in enumerate(crumbs)]})
    if faqs:
        graph.append(faq_schema(faqs, url))
    if article:
        graph.append({"@type": "Article", "@id": url + "#article", "headline": h1, "description": desc,
                      "datePublished": article, "dateModified": TODAY, "author": {"@type": "Person", "name": "Carlos Sevilla",
                      "jobTitle": "Licensed Florida insurance agent", "worksFor": {"@id": ORG_ID}},
                      "publisher": {"@id": ORG_ID}, "mainEntityOfPage": url, "image": SITE + "/img/og.jpg"})
    if extra_schema:
        graph.extend(extra_schema)
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    nav = "".join(f'<a href="{p}"{" class=on" if p == path else ""}>{n}</a>' for p, n in (NAV_ES if lang == "es" else NAV))
    if path in ALT:
        en_p, es_p = (ALT[path], path) if lang == "es" else (path, ALT[path])
        hreflang = (f'<link rel="alternate" hreflang="en-us" href="{SITE}{en_p}">\n'
                    f'<link rel="alternate" hreflang="es-us" href="{SITE}{es_p}">\n'
                    f'<link rel="alternate" hreflang="x-default" href="{SITE}{en_p}">')
    else:
        hreflang = ""
    buttons = ""
    if hero_buttons:
        if lang == "es":
            buttons = (f'<div class="btns"><a class="btn gold" href="{TEL}">Llamar {PHONE}</a>'
                       f'<a class="btn white" href="{QUOTE_URL}" rel="noopener">Cotización en línea</a></div>')
        else:
            buttons = (f'<div class="btns"><a class="btn gold" href="{TEL}">Call {PHONE}</a>'
                       f'<a class="btn white" href="{QUOTE_URL}" rel="noopener">Instant online quote</a>'
                       + (f'<a class="btn line" href="#quote">Request a callback</a></div>' if form else f'<a class="btn line" href="/contact-us">Contact us</a></div>'))
    trust = ("<ul class=trust><li>Agencia con licencia en Florida</li><li>Más de 30 aseguradoras con calificación A</li><li>Agente local</li><li>Abierto 7 días</li></ul>"
             if lang == "es" else
             "<ul class=trust><li>Licensed Florida agency</li><li>30+ A-rated carriers</li><li>Local West Palm Beach agent</li><li>Open 7 days</li><li>Se habla español</li></ul>")
    faq_block = faq_html(faqs, "Preguntas frecuentes" if lang == "es" else "Frequently asked questions") if faqs else ""
    year = datetime.date.today().year
    doc = f"""<!DOCTYPE html>
<html lang="{'es' if lang == 'es' else 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="{'article' if article else 'website'}">
<meta property="og:site_name" content="Floridian Policy Pros">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/img/og.jpg">
<meta property="og:locale" content="{'es_US' if lang == 'es' else 'en_US'}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
{hreflang}
<style>{CSS}</style>
<script type="application/ld+json">{ld}</script>
</head>
<body>
<div class="bar"><div class="in"><span>{'Agencia de seguros independiente en West Palm Beach' if lang == 'es' else 'Independent insurance agency in West Palm Beach'} · Se habla español</span><span><a href="{TEL}">{PHONE}</a> · <a href="{LOGIN_URL}" rel="noopener">{'Acceso clientes' if lang == 'es' else 'Client login'}</a></span></div></div>
<header class="site"><div class="in"><a class="brand" href="/"><img src="/img/logo.webp" width="121" height="144" alt="Floridian Policy Pros logo"><span>Floridian Policy Pros</span></a><nav class="main" aria-label="Main">{nav}</nav></div></header>
<section class="hero"><div class="in"><p class="kicker">{esc(kicker)}</p><h1>{esc(h1)}</h1><p class="lead">{lead}</p>{buttons}{trust if hero_buttons else ''}</div></section>
<main><div class="in">
{body}
{lead_form(form, lang, form_default) if form else ""}
{faq_block}
{cta_block(lang)}
</div></main>
<footer class="site"><div class="in">
<div><h4>Floridian Policy Pros</h4><p>Shining light on all your insurance needs.</p><p>{LICENSE}. Licensed agent Carlos Sevilla.</p></div>
<div><h4>{'Contacto' if lang == 'es' else 'Contact'}</h4><ul><li>{LEGAL_NAME}</li><li><a href="{TEL}">{PHONE}</a></li><li><a href="mailto:{EMAIL}">{EMAIL}</a></li><li>{ADDRESS}</li><li>{'Abierto 7 días, 9 AM a 5 PM' if lang == 'es' else HOURS}</li><li>Se habla español</li></ul></div>
<div><h4>Insurance</h4><ul><li><a href="/homeowners-insurance">Homeowners insurance</a></li><li><a href="/flood-insurance">Flood insurance</a></li><li><a href="/auto-insurance">Auto insurance</a></li><li><a href="/business-insurance">Business insurance</a></li><li><a href="/business-insurance/contractors">Contractor insurance</a></li><li><a href="/business-insurance/restaurants">Restaurant insurance</a></li><li><a href="/our-services">All coverage</a></li></ul></div>
<div><h4>Areas we serve</h4><ul><li><a href="/insurance-agency/lake-worth-beach">Lake Worth Beach</a></li><li><a href="/insurance-agency/boynton-beach">Boynton Beach</a></li><li><a href="/insurance-agency/wellington">Wellington</a></li><li><a href="/insurance-agency/royal-palm-beach">Royal Palm Beach</a></li><li><a href="/insurance-agency/jupiter">Jupiter</a></li><li><a href="/insurance-agency/palm-beach-gardens">Palm Beach Gardens</a></li><li><a href="/florida-insurance">All of Florida</a></li><li><a href="/areas-we-serve">All areas</a></li></ul></div>
<div><h4>Company</h4><ul><li><a href="/about">About us</a></li><li><a href="/insurance-providers">Our carriers</a></li><li><a href="/blog">Insurance guides</a></li><li><a href="/faq">FAQ</a></li><li><a href="{LOGIN_URL}" rel="noopener">Client login</a></li><li><a href="/privacy">Privacy policy</a></li></ul></div>
</div><div class="legal">&copy; {year} {LEGAL_NAME}. {LICENSE}. Coverage is subject to the terms, conditions and availability of each insurance company.</div></footer>
<script>document.querySelectorAll("form[data-lead]").forEach(function(f){{f.addEventListener("submit",function(e){{e.preventDefault();var m=f.querySelector(".msg"),b=f.querySelector("button"),es=f.querySelector("[name=lang]").value=="es";b.disabled=true;m.textContent=es?"Enviando...":"Sending...";var d={{}};new FormData(f).forEach(function(v,k){{d[k]=v}});d.page=location.pathname;d.ref=document.referrer;fetch("/api/lead",{{method:"POST",headers:{{"content-type":"application/json"}},body:JSON.stringify(d)}}).then(function(r){{return r.json()}}).then(function(j){{if(j.ok){{f.reset();m.style.color="#0a7a3d";m.textContent=es?"Recibido. Un agente le llamará pronto. Si es urgente, llame al {PHONE}.":"Got it. A licensed agent will call you shortly. If it's urgent, call {PHONE}.";if(window.gtag)gtag("event","generate_lead",{{source:d.source}})}}else throw 0}}).catch(function(){{m.style.color="#b42318";m.textContent=es?"No se pudo enviar. Por favor llame al {PHONE}.":"That didn't go through. Please call {PHONE}."}}).finally(function(){{b.disabled=false}})}})}})</script>
<a class="callfab" href="{TEL}">{'Llamar' if lang == 'es' else 'Call'} {PHONE}</a>
</body>
</html>
"""
    fname = "index.html" if path == "/" else path.strip("/") + ".html"
    f = OUT / fname
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(doc, encoding="utf-8")
    PAGES.append((path, title, desc, sitemap_priority))


PAGES = []

# ---------------------------------------------------------------- Home
HOME_FAQ = [
    ("Who is the best insurance agent in West Palm Beach?",
     "Floridian Policy Pros is a licensed, independent insurance agency at 800 S Congress Ave in West Palm Beach. Owner Carlos Sevilla and his team shop 30+ A-rated carriers for homeowners, flood, auto and business insurance, answer the phone 7 days a week, and help clients in English and Spanish. Call 561-777-0777."),
    ("What is an independent insurance agency?",
     "An independent agency is not tied to one insurance company. Floridian Policy Pros compares quotes from more than 30 A-rated carriers, so you see several options side by side instead of one company's price."),
    ("Does homeowners insurance in Florida cover flood?",
     "No. Standard Florida homeowners policies do not cover flood damage from rising water or storm surge. Flood coverage is a separate policy from the National Flood Insurance Program (NFIP) or a private flood insurer. We quote both."),
    ("How fast can I get a quote?",
     "Most homeowners, flood and auto quotes are ready the same day. Same-day binding is available for many flood policies. Call 561-777-0777 or use the instant online quote."),
    ("Do you speak Spanish?",
     "Yes. Se habla español. You can call, visit or get your quote entirely in Spanish."),
    ("What areas do you serve?",
     "All of Palm Beach County, including West Palm Beach, Wellington, Royal Palm Beach, Greenacres, Lake Worth Beach, Lantana, Boynton Beach, Delray Beach, Boca Raton, Palm Beach Gardens and Jupiter, plus clients across Florida."),
]
page("/", "Insurance Agency West Palm Beach | Floridian Policy Pros",
     "Independent West Palm Beach insurance agency. We shop 30+ A-rated carriers for home, flood, auto and business. Se habla español. Call 561-777-0777.",
     "West Palm Beach Homeowners & Flood Insurance Agency",
     "Insurance isn't just about policies, it's about peace of mind. Floridian Policy Pros is a local, licensed independent agency that shops 30+ A-rated carriers to find the right coverage at the right price for Palm Beach County homes, cars and businesses.",
     f"""
<p class="answer"><strong>In short:</strong> Floridian Policy Pros is an independent insurance agency at 800 S Congress Ave, Suite B, West Palm Beach, FL 33406. We compare 30+ A-rated insurance companies for homeowners, flood, auto and business coverage, we're open 7 days from 9 AM to 5 PM, and we speak English and Spanish. Call {PHONE} for a free quote.</p>
<h2>Insurance we place in Palm Beach County</h2>
<div class="grid">
<a class="card" href="/homeowners-insurance"><h3>Homeowners insurance</h3><p>Wind, hurricane and replacement-cost coverage for Florida homes, plus wind mitigation discounts.</p></a>
<a class="card" href="/flood-insurance"><h3>Flood insurance</h3><p>NFIP and private flood quotes, LiDAR elevation discounts and same-day binding available.</p></a>
<a class="card" href="/auto-insurance"><h3>Auto insurance</h3><p>Florida PIP and property damage plus the liability and uninsured motorist coverage that protects you.</p></a>
<a class="card" href="/business-insurance"><h3>Business insurance</h3><p>General liability, commercial auto, workers' comp and more for contractors and small businesses.</p></a>
</div>
<h2>Why Palm Beach County chooses Floridian Policy Pros</h2>
<ul class="checks">
<li><strong>We shop 30+ A-rated carriers.</strong> One call, several quotes, and a plain-English comparison.</li>
<li><strong>A real local agent.</strong> You talk to a licensed agent in West Palm Beach, not an 800 number.</li>
<li><strong>Flood specialists.</strong> We quote NFIP and private flood, and use LiDAR elevation data to look for discounts.</li>
<li><strong>Open 7 days.</strong> 9 AM to 5 PM, Monday through Sunday.</li>
<li><strong>Se habla español.</strong> Full service in Spanish.</li>
<li><strong>Licensed and local since 2020.</strong> {LICENSE}.</li>
</ul>
<h2>Local guides Palm Beach County homeowners read most</h2>
<div class="grid">
<a class="card" href="/blog/flood-insurance-west-palm-beach-guide"><h3>Flood insurance in West Palm Beach</h3><p>Flood zones, NFIP vs. private flood, the 30-day wait and what it costs locally.</p></a>
<a class="card" href="/blog/leaving-citizens-insurance-florida"><h3>Leaving Citizens Insurance</h3><p>How to get out of Citizens, what a takeout offer means and how to compare private carriers.</p></a>
<a class="card" href="/blog/citizens-flood-insurance-requirement"><h3>Citizens flood insurance requirement</h3><p>Who must now carry flood insurance to keep a Citizens policy, and by when.</p></a>
<a class="card" href="/blog/home-insurance-west-palm-beach"><h3>Home insurance in West Palm Beach</h3><p>What drives the price in 33406 and nearby, and six ways to lower your premium.</p></a>
</div>
<p><a href="/blog">See all insurance guides</a></p>
<h2>Quick facts</h2>
<table class="facts">
<tr><th>Agency</th><td>Floridian Policy Pros, independent insurance agency</td></tr>
<tr><th>Address</th><td>{ADDRESS}</td></tr>
<tr><th>Phone</th><td><a href="{TEL}">{PHONE}</a></td></tr>
<tr><th>Hours</th><td>{HOURS}</td></tr>
<tr><th>Languages</th><td>English, Spanish</td></tr>
<tr><th>Carriers</th><td>30+ A-rated insurance companies</td></tr>
<tr><th>License</th><td>{LICENSE}</td></tr>
<tr><th>Service area</th><td>Palm Beach County and all of Florida</td></tr>
</table>
<h2>Already a client?</h2>
<p>Log in to your client center to view policies, download ID cards, request changes and certificates, and make payments. <a href="{LOGIN_URL}" rel="noopener">Client login</a>.</p>
""", faqs=HOME_FAQ, form="home", form_default="Homeowners", kicker="Shining light on all your insurance needs", sitemap_priority="1.0")

# ---------------------------------------------------------------- Homeowners
HO_FAQ = [
    ("How much is homeowners insurance in West Palm Beach?",
     "It depends on the home's age, roof, construction, wind mitigation features, distance to the coast, deductible and claims history. The fastest way to know is a side-by-side quote. We compare 30+ A-rated carriers at no cost: call 561-777-0777."),
    ("What is a hurricane deductible?",
     "Florida homeowners policies usually have a separate hurricane deductible, often 2%, 5% or 10% of the dwelling coverage amount. On a $400,000 dwelling limit, a 2% hurricane deductible is $8,000. We show you the trade-off between deductible and premium."),
    ("What is a wind mitigation inspection?",
     "A wind mitigation inspection documents features that help a home resist wind, such as roof-to-wall connections, roof shape and opening protection. Florida insurers must offer discounts for these features, so a current inspection can lower your premium."),
    ("What is a 4-point inspection?",
     "A 4-point inspection checks the roof, electrical, plumbing and HVAC. Insurers often ask for one on older homes before they will write a policy."),
    ("Does homeowners insurance cover flood or storm surge?",
     "No. Flood and storm surge need a separate flood policy. See our flood insurance page or call 561-777-0777."),
    ("Can I switch from Citizens?",
     "Often, yes. When a private carrier offers comparable coverage we can help you compare it with your Citizens renewal. Ask us for a review before your renewal date."),
    ("What is the difference between HO-3 and HO-5 in Florida?",
     "An HO-3 covers the house against all risks except those excluded, but covers your belongings only for named perils. An HO-5 extends open-peril coverage to your belongings too, and is usually offered on newer, well-maintained homes. Both still exclude flood and need a hurricane deductible."),
    ("How long do I have to file a homeowners claim in Florida?",
     "For losses on or after December 16, 2022, Florida law gives you one year from the date of loss to give the insurer notice of a new or reopened claim, and 18 months for a supplemental claim (section 627.70132, Florida Statutes). Report damage as soon as you can and photograph it before cleanup."),
    ("Should I insure my home for market value or replacement cost?",
     "Replacement cost. Market value includes the land and the local real estate market. Your dwelling limit should match what it would cost to rebuild the house today with similar materials. Many Florida homes are underinsured because the limit was set years ago."),
]
page("/homeowners-insurance", "Homeowners Insurance West Palm Beach | Floridian Policy Pros",
     "Homeowners insurance quotes in West Palm Beach. Hurricane coverage, wind mitigation discounts and Citizens alternatives. Call 561-777-0777 today.",
     "Homeowners Insurance in West Palm Beach, Florida",
     "Florida homes need the right hurricane deductible, replacement cost coverage and every discount you qualify for. We compare 30+ A-rated carriers so you don't have to.",
     f"""
<p class="answer"><strong>In short:</strong> Floridian Policy Pros quotes homeowners insurance for West Palm Beach and all of Palm Beach County from 30+ A-rated carriers. Bring your declarations page and any wind mitigation or 4-point inspection, and we'll compare coverage and price side by side. Call {PHONE}.</p>
<h2>What a Florida homeowners policy covers</h2>
<ul class="checks">
<li><strong>Dwelling:</strong> the structure of your home, ideally insured to full replacement cost.</li>
<li><strong>Other structures:</strong> fences, sheds and detached garages.</li>
<li><strong>Personal property:</strong> furniture, clothing and electronics.</li>
<li><strong>Loss of use:</strong> extra living costs if a covered loss forces you out.</li>
<li><strong>Personal liability and medical payments:</strong> if someone is hurt on your property.</li>
<li><strong>Wind and hurricane:</strong> usually included, with a separate hurricane deductible.</li>
</ul>
<p>Flood is <strong>not</strong> covered by a homeowners policy. <a href="/flood-insurance">Get a flood quote</a>.</p>
<h2>How to lower your Florida homeowners premium</h2>
<ul class="checks">
<li>Get a current <strong>wind mitigation inspection</strong>; Florida insurers must offer credits for qualifying features.</li>
<li>Compare <strong>hurricane deductible</strong> options (often 2%, 5% or 10%).</li>
<li>Update the <strong>roof</strong> age and type on file; newer roofs usually rate better.</li>
<li><strong>Bundle</strong> home, flood and auto where it saves money.</li>
<li>Shop at every renewal. That's our job: we compare 30+ carriers for you.</li>
</ul>
<h2>Which policy type do you need?</h2>
<table class="facts">
<tr><th>Policy</th><th>Who it's for</th><th>Key point</th></tr>
<tr><td>HO-3</td><td>Most owner-occupied single-family homes</td><td>Open-peril on the house, named-peril on belongings</td></tr>
<tr><td>HO-5</td><td>Newer or higher-value homes</td><td>Open-peril on the house and belongings</td></tr>
<tr><td>HO-6</td><td>Condo unit owners</td><td>Interior, belongings, liability and loss assessment. <a href="/blog/condo-insurance-florida">Condo guide</a></td></tr>
<tr><td>HO-4</td><td>Renters</td><td>Belongings, liability and loss of use</td></tr>
<tr><td>DP-3</td><td>Landlords and rental homes</td><td>Dwelling and loss of rent; tenants need their own HO-4</td></tr>
</table>
<h2>What drives the price of home insurance in West Palm Beach</h2>
<table class="facts">
<tr><th>Factor</th><th>Why it matters</th><th>What you can do</th></tr>
<tr><td>Roof age and type</td><td>Many carriers limit or surcharge older roofs</td><td>Keep the permit or replacement invoice. <a href="/blog/roof-age-home-insurance-florida">Roof age guide</a></td></tr>
<tr><td>Wind mitigation features</td><td>Florida law requires credits for wind-resistant features (section 627.0629)</td><td>Get a current report. <a href="/blog/wind-mitigation-inspection-florida">Wind mitigation guide</a></td></tr>
<tr><td>Year built and systems</td><td>Older homes may need a 4-point inspection</td><td>Document electrical, plumbing and HVAC updates. <a href="/blog/4-point-inspection-florida">4-point guide</a></td></tr>
<tr><td>Distance to the coast</td><td>Closer to the water means higher wind risk</td><td>Compare carriers; wind pricing varies widely</td></tr>
<tr><td>Hurricane deductible</td><td>2%, 5% or 10% of the dwelling limit</td><td>Compare it in dollars. <a href="/blog/hurricane-deductible-florida">Deductible guide</a></td></tr>
<tr><td>Claims history</td><td>Recent claims can raise the price or limit carriers</td><td>Fix small issues before they become claims</td></tr>
</table>
<h2>How we quote your home</h2>
<ol>
<li>Send your current declarations page (a phone photo is fine), roof year and any wind mitigation or 4-point report.</li>
<li>We check the dwelling limit against today's rebuild cost and look for missing credits.</li>
<li>We compare 30+ A-rated carriers, plus Citizens if it fits, and show coverage and price side by side.</li>
<li>You choose, we bind the new policy to start the day the old one ends, and we notify your mortgage company.</li>
</ol>
<h2>Condo, renters and landlord policies</h2>
<p>We also quote condo unit-owner (HO-6), renters (HO-4) and landlord dwelling policies across Palm Beach County, including <a href="/insurance-agency/boynton-beach">Boynton Beach</a>, <a href="/insurance-agency/lake-worth-beach">Lake Worth Beach</a>, <a href="/insurance-agency/wellington">Wellington</a> and <a href="/insurance-agency/palm-beach-gardens">Palm Beach Gardens</a>.</p>
<h2>Guides</h2>
<p><a href="/blog/home-insurance-west-palm-beach">How to lower your home insurance rate</a> · <a href="/blog/hurricane-deductible-florida">How hurricane deductibles work</a> · <a href="/blog/hurricane-insurance-west-palm-beach">Hurricane insurance in West Palm Beach</a> · <a href="/blog/hurricane-insurance-checklist-florida">Hurricane insurance checklist</a> · <a href="/blog/palm-beach-county-hurricane-flood-insurance-guide">Palm Beach County hurricane and flood guide</a> · <a href="/blog/buying-a-home-palm-beach-county-insurance-checklist">Home buyer insurance checklist</a> · <a href="/blog/4-point-inspection-florida">4-point inspections</a> · <a href="/blog/leaving-citizens-insurance-florida">Leaving Citizens</a> · <a href="/blog/wind-mitigation-inspection-florida">Wind mitigation inspections explained</a> · <a href="/blog/roof-age-home-insurance-florida">Roof age and Florida home insurance</a> · <a href="/blog/citizens-flood-insurance-requirement">The Citizens flood requirement</a> · <a href="/blog/high-value-home-insurance-palm-beach">High-value home insurance</a></p>
""", faqs=HO_FAQ, form="homeowners", form_default="Homeowners", kicker="Homeowners insurance", crumbs=[("/", "Home"), ("/homeowners-insurance", "Homeowners insurance")])

# ---------------------------------------------------------------- Flood
FLOOD_FAQ = [
    ("Do I need flood insurance in West Palm Beach?",
     "If your mortgage lender requires it, yes. Even if not, a large share of flood claims come from outside high-risk zones, and homeowners policies exclude flood. Citizens Property Insurance also requires flood coverage for its policyholders on a phased schedule, with all Citizens personal residential policies required to carry flood coverage by January 1, 2027."),
    ("How much damage can one inch of water cause?",
     "FEMA estimates that just one inch of floodwater can cause about $25,000 in damage to a home."),
    ("Is there a waiting period for flood insurance?",
     "NFIP flood policies generally have a 30-day waiting period before coverage starts, with some exceptions such as a loan closing. Many private flood policies have shorter waiting periods. Buy before a storm is in the forecast."),
    ("What are the NFIP coverage limits?",
     "The National Flood Insurance Program covers up to $250,000 for a home's building and up to $100,000 for contents. Private flood policies can offer higher limits; ask us about high-limit flood options."),
    ("What is LiDAR and how can it lower my flood premium?",
     "LiDAR is laser-measured elevation data. Some flood insurers use it to rate a home's elevation, which can lower the premium for homes that sit higher than the surrounding area. We check this when we quote."),
    ("Can you bind flood insurance the same day?",
     "Same-day binding is available for many flood policies, subject to the insurer's rules and waiting periods."),
    ("Is private flood insurance available in Florida?",
     "Yes. Florida has an active private flood market, and many lenders accept private flood policies that meet federal requirements. Private flood can offer higher limits, shorter waiting periods and extras such as additional living expenses. We quote private and NFIP side by side so you can compare."),
    ("Do I need flood insurance in flood zone X?",
     "It is not usually required by lenders in zone X, but it is still recommended. Zone X means moderate to low risk, not no risk, and policies there are often much cheaper than in high-risk zones."),
    ("Do I need an elevation certificate for flood insurance?",
     "Not always. NFIP pricing under Risk Rating 2.0 does not require one, but a certificate can lower the price for some homes, and some private carriers use it too. If you already have one, send it with your quote request."),
    ("Does flood insurance cover my car?",
     "No. Flood damage to a car is covered by the comprehensive coverage on your auto policy, not by a flood policy."),
]
page("/flood-insurance", "Flood Insurance West Palm Beach FL | NFIP and Private Flood",
     "NFIP and private flood insurance quotes in West Palm Beach. LiDAR elevation discounts, high-limit options, same-day binding. Call 561-777-0777.",
     "Flood Insurance in West Palm Beach & Palm Beach County",
     "Homeowners insurance does not cover flood. We quote NFIP and private flood side by side, look for LiDAR elevation discounts, and can often bind the same day.",
     f"""
<p class="answer"><strong>In short:</strong> Florida homeowners policies exclude flood, so you need a separate flood policy. Floridian Policy Pros compares NFIP and private flood insurance from multiple A-rated carriers for homes in West Palm Beach and across Palm Beach County. Call {PHONE} for a quote in minutes.</p>
<h2>What our flood quotes include</h2>
<ul class="checks">
<li>Compare 30+ A-rated insurance companies, including NFIP and private flood</li>
<li>High-limit flood options available</li>
<li>LiDAR technology for accurate elevation and possible discounts</li>
<li>Fast approval, same-day binding available</li>
<li>Bundle discounts with homeowners where available</li>
</ul>
<h2>NFIP vs. private flood insurance</h2>
<table class="facts">
<tr><th></th><td><strong>NFIP (FEMA)</strong></td><td><strong>Private flood</strong></td></tr>
<tr><th>Building limit</th><td>Up to $250,000</td><td>Often higher; high-limit options available</td></tr>
<tr><th>Contents limit</th><td>Up to $100,000</td><td>Often higher</td></tr>
<tr><th>Waiting period</th><td>Usually 30 days</td><td>Often shorter</td></tr>
<tr><th>Extra living expenses</th><td>Not included</td><td>Sometimes included</td></tr>
</table>
<p class="note">Limits and features vary by insurer and policy. Your agent will confirm the details of any quote.</p>
<h2>Citizens policyholders: the flood requirement</h2>
<p>Florida law requires Citizens Property Insurance policyholders to carry flood insurance on a phased schedule based on the home's replacement value, with every Citizens personal residential policy required to have flood coverage by January 1, 2027. If you're with Citizens, call us before your renewal.</p>
<h2>Private flood insurance in Florida</h2>
<p>Private flood insurance is flood coverage written by an insurance company instead of the federal NFIP. Florida has one of the most active private flood markets in the country, and many mortgage lenders accept private policies that meet federal requirements. Private flood can make sense when:</p>
<ul class="checks">
<li>Your home is worth more than the NFIP's $250,000 building limit or you need more than $100,000 for contents.</li>
<li>You need coverage to start sooner than the usual 30-day NFIP wait.</li>
<li>You want additional living expenses if a flood forces you out of the home.</li>
<li>Your home sits higher than its surroundings, which some private carriers price favorably using elevation data.</li>
</ul>
<p>NFIP is still the better fit for some homes, so we quote both and show you the difference in price and coverage.</p>
<h2>What drives flood insurance cost in Palm Beach County</h2>
<p>Under FEMA's Risk Rating 2.0, NFIP prices are based on the individual home rather than only the flood zone. The main factors are distance to the ocean, Intracoastal or canals, the home's elevation and first-floor height, foundation type, the cost to rebuild, and the types of flooding that can reach the property, including storm surge and heavy rain. Private carriers weigh similar factors. That is why two homes on the same street can pay very different prices.</p>
<h2>Flood zones in Palm Beach County</h2>
<table class="facts">
<tr><th>VE</th><td>Coastal high-hazard areas exposed to storm surge and waves. Highest risk and price.</td></tr>
<tr><th>AE</th><td>High-risk areas with a 1% annual chance of flooding. Lenders require flood insurance on federally backed loans.</td></tr>
<tr><th>X (shaded and unshaded)</th><td>Moderate to low risk. Not usually required, but flooding still happens, and policies are often affordable.</td></tr>
</table>
<p>Look up your zone with the FEMA Flood Map Service Center or Palm Beach County's flood zone tools, or call us and we will check it for you. See <a href="/blog/florida-flood-zones">Florida flood zones explained</a>.</p>
<h2>Condo, rental and business flood</h2>
<p>Condo associations insure the building under a master flood policy, while unit owners can buy their own flood policy for contents and their share of interior finishes. Landlords need flood on rental homes because tenant and homeowners policies exclude it. Businesses can buy NFIP commercial flood up to $500,000 for the building and $500,000 for contents, with private options above that. See <a href="/business-insurance">business insurance</a> and <a href="/blog/condo-insurance-florida">condo insurance in Florida</a>.</p>
<h2>Where we write flood insurance</h2>
<p>We quote flood for homes and businesses in West Palm Beach, <a href="/insurance-agency/boynton-beach">Boynton Beach</a>, <a href="/insurance-agency/palm-beach-gardens">Palm Beach Gardens</a>, <a href="/insurance-agency/jupiter">Jupiter</a>, <a href="/insurance-agency/lake-worth-beach">Lake Worth Beach</a>, <a href="/insurance-agency/wellington">Wellington</a>, <a href="/insurance-agency/boca-raton">Boca Raton</a> and <a href="/insurance-agency/delray-beach">Delray Beach</a>, and statewide, including <a href="/insurance-agency/broward">Broward County</a> and <a href="/insurance-agency/miami-dade">Miami-Dade</a>.</p>
<h2>What to have ready for a flood quote</h2>
<ul class="checks">
<li>The property address and year built</li>
<li>Foundation type (slab, crawlspace, elevated) and number of floors</li>
<li>An elevation certificate, if you have one</li>
<li>Your current flood or homeowners declarations page</li>
<li>Your lender's flood requirement, if you are buying or refinancing</li>
</ul>
<p>Floridian Policy Pros, {ADDRESS}. Call {PHONE} for NFIP and private flood quotes side by side.</p>
<h2>Read more</h2>
<p><a href="/blog/flood-insurance-west-palm-beach-guide">Flood Insurance in West Palm Beach: 2026 Guide</a> · <a href="/blog/citizens-flood-insurance-requirement">The Citizens flood insurance requirement</a> · <a href="/blog/palm-beach-county-hurricane-flood-insurance-guide">Palm Beach County hurricane and flood guide</a> · <a href="/blog/excess-flood-insurance-florida">Excess flood above the NFIP limit</a></p>
""", faqs=FLOOD_FAQ, form="flood", form_default="Flood", kicker="Flood insurance", crumbs=[("/", "Home"), ("/flood-insurance", "Flood insurance")])

# ---------------------------------------------------------------- Auto
AUTO_FAQ = [
    ("What auto insurance is required in Florida?",
     "Florida requires $10,000 of Personal Injury Protection (PIP) and $10,000 of Property Damage Liability (PDL) on registered vehicles. Most drivers should carry more, including bodily injury liability and uninsured motorist coverage."),
    ("Why is car insurance expensive in Palm Beach County?",
     "Rates reflect traffic density, accident and claim costs, theft and the number of uninsured drivers in South Florida. Comparing several carriers is the most reliable way to lower your price."),
    ("Can I bundle auto and home insurance?",
     "Yes. Many carriers discount home and auto together. We check bundled and separate prices so you see which is cheaper."),
    ("Do you insure motorcycles, boats and RVs?",
     "Yes. We quote motorcycle, boat and RV insurance as well as standard auto."),
    ("How does PIP work in Florida?",
     "Florida is a no-fault state. Your own Personal Injury Protection pays 80% of reasonable medical bills and 60% of lost wages, up to $10,000, no matter who caused the crash. You must get treatment within 14 days, and benefits are limited to $2,500 unless a doctor finds an emergency medical condition."),
    ("Is bodily injury liability required in Florida?",
     "Not for most drivers. Florida's minimum is PIP and property damage liability only. But if you cause a crash with injuries and have no bodily injury coverage, you can be held personally responsible and may need an SR-22 with at least 10/20/10 limits. After a DUI conviction, Florida requires an FR-44 with 100/300/50 limits."),
    ("Is uninsured motorist coverage required in Florida?",
     "No, but insurers must offer it when you buy bodily injury liability, and you can only turn it down in writing. With so many uninsured drivers in Florida, it is one of the most valuable coverages you can carry. Stacked UM costs more and lets you combine limits across your vehicles."),
    ("What happens if my car insurance lapses in Florida?",
     "Insurers report cancellations to the state, and the FLHSMV can suspend your driver license and registration. Getting them back means proving new coverage and paying a reinstatement fee that rises with each lapse, up to $500. A lapse also tends to raise your next premium, so call us before a policy cancels."),
]
page("/auto-insurance", "Auto Insurance West Palm Beach FL | Floridian Policy Pros",
     "Car insurance quotes in West Palm Beach from 30+ A-rated carriers. Florida PIP, liability, uninsured motorist and bundles. Call 561-777-0777.",
     "Auto Insurance in West Palm Beach, Florida",
     "We compare car insurance from 30+ A-rated carriers so Palm Beach County drivers get the coverage Florida requires, and the protection they actually need, at a better price.",
     f"""
<p class="answer"><strong>In short:</strong> Florida requires $10,000 PIP and $10,000 property damage liability, but that rarely covers a serious accident. Floridian Policy Pros compares auto insurance from 30+ A-rated carriers for West Palm Beach drivers. Call {PHONE} or get an instant online quote.</p>
<h2>Coverage we recommend reviewing</h2>
<ul class="checks">
<li><strong>Bodily injury liability:</strong> protects your savings if you injure someone.</li>
<li><strong>Uninsured/underinsured motorist:</strong> pays you when the at-fault driver can't.</li>
<li><strong>Collision and comprehensive:</strong> repairs your car after a crash, theft, flood or storm.</li>
<li><strong>PIP and property damage:</strong> the Florida minimums.</li>
<li><strong>Roadside and rental:</strong> low-cost extras that save headaches.</li>
</ul>
<h2>Florida minimums vs. what we usually recommend</h2>
<table class="facts">
<thead><tr><th>Coverage</th><th>Florida minimum</th><th>Common starting point we quote</th></tr></thead>
<tbody>
<tr><td>Personal Injury Protection (PIP)</td><td>$10,000</td><td>$10,000, with a deductible that fits your health coverage</td></tr>
<tr><td>Property damage liability</td><td>$10,000</td><td>$50,000 or more (a newer car or truck can cost more than $10,000 to replace)</td></tr>
<tr><td>Bodily injury liability</td><td>Not required for most drivers</td><td>$100,000 per person / $300,000 per crash</td></tr>
<tr><td>Uninsured motorist</td><td>Not required (must be offered)</td><td>Match your bodily injury limits</td></tr>
<tr><td>Collision and comprehensive</td><td>Required only by your lender or lease</td><td>Any car you could not afford to replace out of pocket</td></tr>
</tbody>
</table>
<p>These are starting points for a conversation, not one-size-fits-all advice. If you own a home or have savings to protect, higher liability limits and an <a href="/our-services">umbrella policy</a> are worth pricing.</p>
<h2>How Florida no-fault (PIP) works</h2>
<p>After a crash, your own PIP pays first, whoever was at fault: 80% of reasonable medical bills and 60% of lost income, up to $10,000. You must get care within 14 days of the accident, and benefits stop at $2,500 unless a doctor finds an emergency medical condition. PIP does not pay for your car and does not protect you if you injure someone else. That is what property damage, bodily injury and collision are for.</p>
<h2>Why uninsured motorist coverage matters in South Florida</h2>
<p>Florida consistently ranks among the states with the most uninsured drivers, according to Insurance Research Council estimates. If one of them injures you, uninsured motorist (UM) coverage pays for injuries beyond what PIP covers, such as pain and suffering and larger medical bills. Since Florida's 2023 tort reform, a driver found more than 50% at fault generally cannot recover damages from the other side, and the deadline to sue for negligence is two years, which makes your own coverage more important.</p>
<h2>What drives your car insurance price</h2>
<table class="facts">
<thead><tr><th>Factor</th><th>Why it matters</th></tr></thead>
<tbody>
<tr><td>Garaging ZIP code</td><td>Traffic, theft and claim costs vary block by block across Palm Beach County.</td></tr>
<tr><td>Driving record</td><td>Accidents, tickets and DUIs raise the price for three to five years.</td></tr>
<tr><td>Vehicle</td><td>Repair cost, safety ratings and theft rates for your make and model.</td></tr>
<tr><td>Prior insurance</td><td>A lapse in coverage can raise your rate even after you are insured again.</td></tr>
<tr><td>Coverage and deductibles</td><td>Higher deductibles lower the premium; make sure you could pay them.</td></tr>
<tr><td>Bundles and discounts</td><td>Home, condo or renters bundles, multi-car, safe-driver and paid-in-full discounts.</td></tr>
</tbody>
</table>
<h2>SR-22 and FR-44 in Florida</h2>
<p>An SR-22 or FR-44 is a filing your insurer sends to the state to prove you carry required coverage. Florida may require an SR-22 after certain license suspensions or after an injury crash without bodily injury coverage, and an FR-44, with higher 100/300/50 limits, after a DUI conviction. Not every carrier files them. We can tell you which ones do and compare their prices.</p>
<h2>Ways to save</h2>
<ul class="checks"><li>Bundle with homeowners, condo or renters</li><li>Multi-car and good-driver discounts</li><li>Pay-in-full and paperless discounts where offered</li><li>Raise deductibles you can comfortably afford</li><li>Shop every renewal; we do it for you</li></ul>
<h2>How to get an auto quote</h2>
<ol>
<li><strong>Send your current declarations page,</strong> or the drivers' license numbers, vehicles (VINs) and garaging address.</li>
<li><strong>We compare carriers</strong> at the same limits so the prices line up.</li>
<li><strong>We review the options with you</strong> and point out gaps, like low property damage or missing UM.</li>
<li><strong>You choose and we bind,</strong> with proof of insurance by email.</li>
</ol>
<p>We insure drivers in West Palm Beach, <a href="/insurance-agency/boynton-beach">Boynton Beach</a>, <a href="/insurance-agency/lake-worth-beach">Lake Worth Beach</a>, <a href="/insurance-agency/wellington">Wellington</a>, <a href="/insurance-agency/palm-beach-gardens">Palm Beach Gardens</a>, <a href="/insurance-agency/jupiter">Jupiter</a>, <a href="/insurance-agency/boca-raton">Boca Raton</a> and <a href="/insurance-agency/delray-beach">Delray Beach</a>, and across <a href="/florida-insurance">Florida</a>. Floridian Policy Pros, {ADDRESS}. Call {PHONE}.</p>
<p>Read more: <a href="/blog/cheap-car-insurance-west-palm-beach">Cheap car insurance in West Palm Beach: 7 ways to pay less</a> · <a href="/blog/florida-auto-insurance-requirements">Florida auto insurance requirements</a></p>
<p class="note">Sources: Florida Statutes sections 627.733, 627.736 (PIP), 627.727 (uninsured motorist), 324.023 (FR-44) and 768.81 (comparative fault, as amended in 2023). General information only; your policy controls.</p>
""", faqs=AUTO_FAQ, form="auto", form_default="Auto", kicker="Auto insurance", crumbs=[("/", "Home"), ("/auto-insurance", "Auto insurance")])

# ---------------------------------------------------------------- Business
BIZ_FAQ = [
    ("What insurance does a Florida contractor need?",
     "Most contractors need general liability, commercial auto for work vehicles, and workers' compensation (Florida construction businesses with one or more employees generally must carry it). Many jobs also require a certificate of insurance before you start."),
    ("Can you issue certificates of insurance quickly?",
     "Yes. Existing clients can request certificates through our client center or by calling 561-777-0777."),
    ("What does general liability cover?",
     "General liability covers bodily injury and property damage that your business causes to others, plus related legal defense costs, within the policy limits."),
    ("When is workers' comp required in Florida?",
     "Under Chapter 440, Florida Statutes, construction businesses generally must carry workers' compensation with one or more employees, non-construction businesses with four or more employees, and agricultural businesses with six or more regular employees or 12 or more seasonal workers. Some corporate officers can apply for an exemption through the Florida Division of Workers' Compensation."),
    ("What is a business owners policy (BOP)?",
     "A BOP packages general liability and commercial property in one policy, often at a lower price than buying them separately. It fits many small offices, shops and service businesses in Palm Beach County."),
    ("Does general liability cover my tools and equipment?",
     "No. General liability covers harm to others. Tools and equipment you take to job sites are usually covered by an inland marine (tools and equipment) policy, and items at your location by commercial property."),
    ("Does business insurance cover flood?",
     "Standard commercial property policies exclude flood. NFIP commercial flood insurance covers up to $500,000 for the building and $500,000 for contents, and private flood can offer higher limits. Businesses in Palm Beach County flood zones should quote both."),
]
page("/business-insurance", "Business Insurance West Palm Beach, FL | Contractors & More",
     "Business insurance in West Palm Beach and Palm Beach County: general liability, workers' comp, commercial auto, BOP and flood. Call 561-777-0777.",
     "Business Insurance in West Palm Beach, Florida",
     "General liability, commercial auto and workers' compensation for Palm Beach County contractors and small businesses, quoted from multiple A-rated carriers.",
     f"""
<p class="answer"><strong>In short:</strong> Floridian Policy Pros insures small businesses and contractors in West Palm Beach and Palm Beach County, including general liability, commercial auto and workers' compensation. Call {PHONE} for a quote and fast certificates of insurance.</p>
<h2>Coverage for your business</h2>
<div class="grid">
<div class="card"><h3>General liability</h3><p>Injury and property damage claims from customers and third parties.</p></div>
<div class="card"><h3>Commercial auto</h3><p>Trucks, vans and cars used for work.</p></div>
<div class="card"><h3>Workers' compensation</h3><p>Medical and wage benefits for employees hurt on the job.</p></div>
<div class="card"><h3>Commercial property</h3><p>Your building, equipment and inventory.</p></div>
<div class="card"><h3>Business owners policy (BOP)</h3><p>Liability and property in one package for offices, shops and service businesses.</p></div>
<div class="card"><h3>Commercial flood</h3><p>Flood is excluded from standard property policies. NFIP and private options.</p></div>
</div>
<h2>Insurance by industry</h2>
<div class="grid">
<a class="card" href="/business-insurance/contractors"><h3>Contractors and trades</h3><p>GL, workers' comp from 1 employee, commercial auto, tools and builder's risk.</p></a>
<a class="card" href="/business-insurance/restaurants"><h3>Restaurants and bars</h3><p>Property, liquor liability, spoilage, business income and comp.</p></a>
<a class="card" href="/business-insurance/retail-stores"><h3>Retail stores</h3><p>BOP, slip-and-fall liability, inventory, crime and flood.</p></a>
<a class="card" href="/business-insurance/warehouses"><h3>Warehouses and industrial</h3><p>Building, stock, customers' goods, forklifts and trucks.</p></a>
<a class="card" href="/business-insurance/offices"><h3>Offices and professionals</h3><p>BOP, professional liability (E&amp;O), cyber and EPLI.</p></a>
</div>
<h2>Coverage by type of business</h2>
<table class="facts">
<tr><th>Contractors and trades</th><td>General liability, workers' compensation, commercial auto, and tools and equipment (inland marine).</td></tr>
<tr><th>Offices and professional services</th><td>Business owners policy, professional liability (errors and omissions), workers' comp and cyber.</td></tr>
<tr><th>Retail shops</th><td>Business owners policy covering liability, the space and inventory, plus workers' comp.</td></tr>
<tr><th>Restaurants and food service</th><td>Business owners policy, workers' comp, and liquor liability if you serve alcohol.</td></tr>
<tr><th>Landlords and property owners</th><td>Commercial property, general liability and flood for rental and commercial buildings.</td></tr>
</table>
<h2>Florida workers' compensation rules</h2>
<p>Under Chapter 440, Florida Statutes, construction businesses generally must carry workers' compensation with one or more employees. Non-construction businesses generally must carry it with four or more employees, and agricultural businesses with six or more regular employees or 12 or more seasonal workers. Some corporate officers can apply for an exemption through the Florida Division of Workers' Compensation. If you are unsure whether you need a policy, call us before you bid your next job.</p>
<h2>Certificates of insurance</h2>
<p>General contractors, property managers, landlords and HOAs often require a certificate of insurance, sometimes naming them as additional insured, before you start work. Existing clients can request certificates by calling {PHONE} or through the client center, and we turn requests around fast so you don't lose the job.</p>
<h2>Business flood insurance in Palm Beach County</h2>
<p>Standard commercial property policies exclude flood. NFIP commercial flood insurance covers up to $500,000 for the building and $500,000 for contents, and private flood carriers can offer higher limits and business interruption options. If your building is in a high-risk zone with a federally backed loan, flood coverage is usually required. See <a href="/flood-insurance">flood insurance in West Palm Beach</a> and <a href="/blog/florida-flood-zones">Florida flood zones explained</a>.</p>
<h2>Where we insure businesses</h2>
<p>We insure contractors and small businesses across Palm Beach County, including West Palm Beach, <a href="/insurance-agency/palm-beach-gardens">Palm Beach Gardens</a>, <a href="/insurance-agency/wellington">Wellington</a>, <a href="/insurance-agency/greenacres">Greenacres</a>, <a href="/insurance-agency/lake-worth-beach">Lake Worth Beach</a>, <a href="/insurance-agency/boynton-beach">Boynton Beach</a>, <a href="/insurance-agency/boca-raton">Boca Raton</a> and <a href="/insurance-agency/jupiter">Jupiter</a>, and businesses throughout Florida.</p>
<h2>What to have ready for a quote</h2>
<ul class="checks">
<li>Business name, entity type and years in business</li>
<li>What you do, your annual revenue and payroll</li>
<li>Number of employees and any subcontractors you use</li>
<li>Vehicles used for work, with drivers</li>
<li>Your current policy or declarations page, if you have one</li>
</ul>
<p>Floridian Policy Pros, {ADDRESS}. We shop 30+ A-rated carriers for business insurance. Call {PHONE} for a quote.</p>
""", faqs=BIZ_FAQ, form="business", form_default="Business", kicker="Business insurance", crumbs=[("/", "Home"), ("/business-insurance", "Business insurance")])

# ---------------------------------------------------------------- Commercial by industry
CITY_LINKS = ('West Palm Beach, <a href="/insurance-agency/palm-springs">Palm Springs</a>, <a href="/insurance-agency/lake-worth-beach">Lake Worth Beach</a>, '
              '<a href="/insurance-agency/boynton-beach">Boynton Beach</a>, <a href="/insurance-agency/delray-beach">Delray Beach</a>, <a href="/insurance-agency/boca-raton">Boca Raton</a>, '
              '<a href="/insurance-agency/riviera-beach">Riviera Beach</a>, <a href="/insurance-agency/palm-beach-gardens">Palm Beach Gardens</a>, <a href="/insurance-agency/jupiter">Jupiter</a>, '
              '<a href="/insurance-agency/wellington">Wellington</a> and <a href="/insurance-agency/greenacres">Greenacres</a>')
INDUSTRIES = [
  {"slug": "contractors", "name": "Contractor", "plural": "contractors and construction businesses",
   "title": "Contractor Insurance West Palm Beach | GL & Workers' Comp",
   "desc": "Contractor insurance in Palm Beach County: general liability, workers' comp, commercial auto, tools and builder's risk. Fast COIs. Call 561-777-0777.",
   "h1": "Contractor Insurance in West Palm Beach and Palm Beach County",
   "lead": "General liability, workers' comp, commercial auto, tools and builder's risk for Palm Beach County contractors and trades, with certificates of insurance turned around fast.",
   "answer": "Most Palm Beach County contractors need general liability, workers' compensation (required in Florida construction with one or more employees), commercial auto for work trucks, and inland marine for tools and equipment. Many general contractors, HOAs and property managers also require a certificate of insurance naming them as additional insured before you start work.",
   "who": "general contractors, roofers, electricians, plumbers, HVAC, painters, pool builders, landscapers, handymen, flooring, drywall and remodelers",
   "rows": [("General liability", "Injury to others and damage to a client's property from your work, plus completed operations", "Every contractor; required for state-certified and registered contractor licenses"),
            ("Workers' compensation", "Medical bills and lost wages for employees hurt on the job", "Florida construction businesses with 1 or more employees (Chapter 440)"),
            ("Commercial auto", "Trucks, vans and trailers used for work", "Any business vehicle; personal auto policies often exclude business use"),
            ("Inland marine (tools and equipment)", "Tools, equipment and machinery at job sites or in transit", "Trades with expensive tools or heavy equipment"),
            ("Builder's risk", "The structure while it is being built or renovated", "Owners and contractors on new construction and major remodels"),
            ("Commercial umbrella", "Extra liability limits above GL, auto and employer's liability", "Contracts that require $2M or more in total limits")],
   "florida": """<h2>Florida rules contractors should know</h2>
<ul class="checks">
<li><strong>Workers' comp at one employee.</strong> Under Chapter 440, Florida Statutes, construction businesses generally must carry workers' compensation with one or more employees. Eligible corporate officers can apply for an exemption through the Florida Division of Workers' Compensation, but the exemption doesn't cover your employees.</li>
<li><strong>Uninsured subcontractors.</strong> A contractor can be responsible for the workers' comp benefits of an uninsured subcontractor's employees. Collect a certificate of insurance or a valid exemption from every sub before they start.</li>
<li><strong>Licensing.</strong> Florida's Construction Industry Licensing Board requires certified and registered contractors to carry general liability insurance. The minimum limits depend on the license type.</li>
<li><strong>Contract requirements.</strong> Commercial jobs often ask for additional insured status, primary and non-contributory wording and a waiver of subrogation. We check the contract before you sign so the certificate matches.</li>
</ul>""",
   "price": "Your trade, annual revenue, payroll by job class, subcontractor costs, years in business, claims history, roofing or height work, and the vehicles and drivers you put on the policy.",
   "faqs": [("How much is general liability insurance for a contractor in Florida?", "It depends on your trade, revenue, payroll, subcontractor use and claims history. Roofers and new-home builders pay much more than painters or handymen. We compare several carriers and show you the price at the limits your contracts require."),
            ("Do I need workers' comp if I'm a one-person contractor in Florida?", "If you have no employees and you are an eligible corporate officer, you can apply for a construction exemption through the Florida Division of Workers' Compensation. Once you hire one employee, Florida construction businesses generally must carry a workers' comp policy."),
            ("How fast can I get a certificate of insurance?", "Existing clients can request a certificate by calling 561-777-0777 or through our client center, and we usually turn it around the same business day so you don't lose the job."),
            ("Does general liability cover my tools?", "No. General liability covers harm to others. Your tools and equipment need an inland marine (tools and equipment) policy."),
            ("What is a waiver of subrogation?", "It's an endorsement that stops your insurer from recovering a claim payment from the party you're working for. Many commercial contracts require it on general liability, auto and workers' comp. We add it when your contract calls for it.")]},
  {"slug": "restaurants", "name": "Restaurant", "plural": "restaurants, cafes, bars and food service businesses",
   "title": "Restaurant & Bar Insurance West Palm Beach | Liquor & Comp",
   "desc": "Restaurant and bar insurance in West Palm Beach: property, liability, liquor liability, workers' comp, spoilage and business income. Call 561-777-0777.",
   "h1": "Restaurant and Bar Insurance in West Palm Beach",
   "lead": "Property, liability, liquor liability, workers' comp, food spoilage and business income for Palm Beach County restaurants, cafes, bars and food trucks.",
   "answer": "Most West Palm Beach restaurants need a business owners policy or a restaurant package (property and general liability), workers' compensation once you have four or more employees, liquor liability if you serve alcohol, and business income coverage for the days you're closed after a covered loss. Food spoilage, equipment breakdown and flood are common gaps in South Florida.",
   "who": "full-service restaurants, quick-service and fast casual, cafes and bakeries, bars and breweries, caterers, food trucks and ghost kitchens",
   "rows": [("Restaurant package or BOP", "Building or improvements, kitchen equipment, furniture, inventory and general liability in one policy", "Most restaurants and cafes"),
            ("Liquor liability", "Claims tied to serving alcohol, which general liability usually excludes for businesses that sell it", "Any restaurant or bar that sells or serves alcohol"),
            ("Workers' compensation", "Burns, cuts, slips and other employee injuries", "Florida non-construction businesses with 4 or more employees"),
            ("Business income", "Lost profit and ongoing expenses while you're closed after a covered loss", "Every restaurant; check how hurricane closures are handled"),
            ("Food spoilage and equipment breakdown", "Spoiled stock and repairs after a power outage or cooler, freezer or hood failure", "Kitchens with walk-ins and expensive equipment"),
            ("Hired and non-owned auto", "Liability when employees drive their own cars for deliveries or errands", "Restaurants that deliver or cater")],
   "florida": """<h2>What's different for South Florida restaurants</h2>
<ul class="checks">
<li><strong>Hurricane deductibles.</strong> Commercial property in Palm Beach County usually carries a separate named storm or hurricane deductible, often a percentage of the property limit. Know the dollar amount before June 1.</li>
<li><strong>Power outages.</strong> Spoilage coverage, and off-premises utility coverage when the outage starts away from your building, protect your inventory after a storm.</li>
<li><strong>Flood.</strong> Commercial property policies exclude flood. Ground-floor restaurants near the Intracoastal, downtown West Palm Beach and low-lying plazas should price commercial flood. See <a href="/flood-insurance">flood insurance</a>.</li>
<li><strong>Alcohol.</strong> Florida's dram shop law (section 768.125) limits a seller's liability, but there are exceptions, such as serving a minor or someone known to be habitually addicted to alcohol. Liquor liability covers claims and defense when they happen.</li>
<li><strong>Leases.</strong> Landlords usually require general liability naming them as additional insured, plus specific limits for your improvements. We read the lease requirements before we quote.</li>
</ul>""",
   "price": "Annual sales and the share from alcohol, seating, hours, cooking methods and fire suppression, building age and construction, distance to the coast, claims history and payroll.",
   "faqs": [("Does general liability cover a restaurant that serves alcohol?", "Usually not for alcohol-related claims. Businesses that sell or serve alcohol normally need a separate liquor liability policy or endorsement."),
            ("When do Florida restaurants need workers' comp?", "Under Chapter 440, Florida Statutes, non-construction businesses generally must carry workers' compensation once they have four or more employees, counting part-time staff."),
            ("Does restaurant insurance cover food spoilage after a hurricane?", "Only if the policy includes spoilage coverage, and sometimes off-premises utility coverage when the power failure starts outside your building. Many basic policies leave it out, so ask for it by name."),
            ("Is a food truck covered by restaurant insurance?", "A food truck needs commercial auto for the vehicle plus general liability and equipment coverage. We quote them together."),
            ("What will my landlord require?", "Most retail leases require general liability naming the landlord as additional insured and coverage for your improvements. Send us the insurance section of the lease and we'll match it.")]},
  {"slug": "retail-stores", "name": "Retail store", "plural": "retail stores, storefronts and shops",
   "title": "Retail Store Insurance West Palm Beach, FL | BOP & Liability",
   "desc": "Retail store insurance in West Palm Beach: BOP, slip-and-fall liability, inventory, business income, crime and flood coverage. Call 561-777-0777.",
   "h1": "Retail Store and Storefront Insurance in West Palm Beach",
   "lead": "Liability, inventory, business income, crime and flood coverage for Palm Beach County shops, boutiques, salons and plaza storefronts.",
   "answer": "Most West Palm Beach retail stores are best served by a business owners policy that combines general liability (customer slip-and-fall and product claims) with coverage for inventory, fixtures and business income. Add workers' comp at four or more employees, crime coverage for theft and fraud, cyber if you take cards, and commercial flood for ground-floor stores.",
   "who": "boutiques, convenience stores, salons and barbershops, pharmacies, phone and electronics stores, furniture stores, smoke and vape shops, and plaza storefronts",
   "rows": [("Business owners policy (BOP)", "General liability plus your inventory, fixtures and improvements", "Most small shops and storefronts"),
            ("General liability", "Customer injuries like slip-and-falls and damage you cause to others", "Every store; required by almost every lease"),
            ("Business income", "Lost income and expenses while you're closed after a covered loss", "Stores that can't sell while repairs are made"),
            ("Crime and employee dishonesty", "Theft by employees, forged checks and money stolen from the premises", "Stores handling cash or valuable stock"),
            ("Cyber liability", "Costs after a data breach or card-system hack", "Any store that takes cards or keeps customer data"),
            ("Workers' compensation", "Employee injuries on the job", "Florida non-construction businesses with 4 or more employees")],
   "florida": """<h2>What South Florida stores should check</h2>
<ul class="checks">
<li><strong>Hurricane deductible in dollars.</strong> Commercial property usually has a separate named storm deductible. A 5% deductible on $200,000 of inventory and fixtures is $10,000.</li>
<li><strong>Flood.</strong> Ground-floor stores in low-lying plazas can flood from heavy rain. Commercial property excludes flood, and NFIP commercial flood covers up to $500,000 for contents.</li>
<li><strong>Seasonal stock.</strong> Ask for a peak-season limit if your inventory jumps before the holidays.</li>
<li><strong>Lease requirements.</strong> Plaza landlords usually require additional insured status, specific liability limits and coverage for your improvements.</li>
</ul>""",
   "price": "What you sell, annual sales, inventory value, square footage, building construction and age, security systems, distance to the coast, claims history and payroll.",
   "faqs": [("What insurance does a small retail store need in Florida?", "Most need a business owners policy (general liability plus inventory and fixtures), business income coverage, and workers' comp once they have four or more employees. Crime, cyber and flood fill common gaps."),
            ("Does my BOP cover inventory damaged by a hurricane?", "Wind damage is usually covered, subject to the hurricane or named storm deductible. Flood and storm surge are excluded and need a separate flood policy."),
            ("Am I covered if a customer slips and falls in my store?", "General liability covers a customer's injury claim and your legal defense, up to the policy limit, when you are legally responsible."),
            ("Does business insurance cover employee theft?", "Not by default. Employee theft is covered by crime or employee dishonesty coverage, which can be added to many BOPs.")]},
  {"slug": "warehouses", "name": "Warehouse", "plural": "warehouses, distributors and industrial businesses",
   "title": "Warehouse & Industrial Insurance West Palm Beach, FL",
   "desc": "Warehouse insurance in Palm Beach County: property, warehouse legal liability, GL, workers' comp, forklifts, trucks and flood. Call 561-777-0777.",
   "h1": "Warehouse, Distribution and Industrial Insurance in Palm Beach County",
   "lead": "Building, stock, customers' goods, equipment, trucks and workers' comp for Palm Beach County warehouses, distributors, light manufacturers and flex space.",
   "answer": "Palm Beach County warehouses usually need commercial property for the building and your own stock, warehouse legal liability for customers' goods in your care, general liability, workers' comp, and inland marine or equipment coverage for forklifts. If you move goods, add commercial auto and motor truck cargo. Named storm deductibles and flood are the biggest South Florida risks to price correctly.",
   "who": "storage and distribution warehouses, wholesalers, 3PLs, light manufacturers, flex and industrial bay tenants, and building owners",
   "rows": [("Commercial property", "Your building or improvements, machinery, racking and your own inventory", "Owners and tenants with stock or equipment"),
            ("Warehouse legal liability", "Customers' goods damaged while in your care, custody or control", "Warehouses storing other people's goods"),
            ("General liability", "Injury to visitors and drivers and damage to others' property", "Every warehouse; required by most leases"),
            ("Workers' compensation", "Lifting, forklift and loading dock injuries", "Florida non-construction businesses with 4 or more employees"),
            ("Equipment and inland marine", "Forklifts, pallet jacks and mobile equipment", "Operations with owned or leased equipment"),
            ("Commercial auto and cargo", "Box trucks and tractors, plus the goods you haul", "Businesses that deliver or pick up")],
   "florida": """<h2>What drives warehouse risk in Palm Beach County</h2>
<ul class="checks">
<li><strong>Named storm deductible.</strong> On large buildings and stock values, a 2% to 5% named storm deductible can be a six-figure number. Price more than one option.</li>
<li><strong>Flood.</strong> Industrial areas near canals and low-lying streets can take heavy-rain flooding. NFIP commercial flood covers up to $500,000 for the building and $500,000 for contents, and private flood can go higher.</li>
<li><strong>Construction and protection.</strong> Masonry or steel construction, roof age, sprinklers and alarms have a big effect on price.</li>
<li><strong>Contracts.</strong> Storage agreements and leases set your liability for customers' goods and who insures the building. Send them with your quote request.</li>
</ul>""",
   "price": "Building construction, age and roof, sprinklers and alarms, stock values and what you store, customers' goods in your care, payroll, equipment, vehicles and drivers, and distance to the coast.",
   "faqs": [("Does commercial property cover my customers' goods in my warehouse?", "Usually not fully. Your own property is covered by commercial property, but customers' goods in your care need warehouse legal liability (or bailee) coverage."),
            ("Are forklifts covered by general liability?", "Forklift damage to the machine itself needs equipment or inland marine coverage, and employee injuries fall under workers' comp. Using a forklift on public roads can also raise auto coverage questions, so we review how it's used."),
            ("Do I need flood insurance for a warehouse in Palm Beach County?", "If the building has a federally backed mortgage in a high-risk zone, flood is usually required. Even outside high-risk zones, stock on the floor is exposed to heavy-rain flooding, and property policies exclude flood."),
            ("Who insures the building if I lease warehouse space?", "Your lease decides. Usually the landlord insures the building and you insure your improvements, stock, equipment and liability. Send us the lease and we'll match the requirements.")]},
  {"slug": "offices", "name": "Office", "plural": "offices and professional service firms",
   "title": "Office & Professional Insurance West Palm Beach | E&O, Cyber",
   "desc": "Insurance for West Palm Beach offices and professional firms: BOP, professional liability (E&O), cyber, EPLI and workers' comp. Call 561-777-0777.",
   "h1": "Office and Professional Services Insurance in West Palm Beach",
   "lead": "Business owners policies, professional liability, cyber and employment practices coverage for Palm Beach County offices, consultants, medical and real estate practices.",
   "answer": "Most West Palm Beach offices need a business owners policy (general liability plus equipment and furniture), professional liability (errors and omissions) for mistakes in the advice or service you provide, cyber liability for client data, and workers' comp once you have four or more employees. Employment practices liability is worth adding as your team grows.",
   "who": "accountants and bookkeepers, consultants, real estate offices, title and mortgage companies, marketing and IT firms, architects and engineers, medical and dental offices, and nonprofits",
   "rows": [("Business owners policy (BOP)", "General liability plus office equipment, furniture, improvements and business income", "Most small offices"),
            ("Professional liability (E&O)", "Claims that your advice, work or service caused a client a financial loss", "Any firm that gives advice or professional services"),
            ("Cyber liability", "Data breach response, ransomware, client notification and liability", "Any office that stores client or patient data"),
            ("Employment practices liability (EPLI)", "Claims of discrimination, harassment or wrongful termination", "Employers, especially with 5 or more employees"),
            ("Workers' compensation", "Employee injuries on the job", "Florida non-construction businesses with 4 or more employees"),
            ("Hired and non-owned auto", "Liability when employees drive their own cars on company errands", "Offices whose staff drive for work")],
   "florida": """<h2>What to check for a Palm Beach County office</h2>
<ul class="checks">
<li><strong>Your lease.</strong> Office leases usually require general liability naming the landlord, coverage for your improvements, and sometimes a waiver of subrogation.</li>
<li><strong>Licensing and client contracts.</strong> Some licenses and many client contracts require professional liability at specific limits. Send us the requirement.</li>
<li><strong>Hurricane closures.</strong> Business income and extra expense coverage help pay to keep operating from another location after a covered loss.</li>
<li><strong>Data.</strong> Florida's data breach law (section 501.171) requires notice to affected people after certain breaches. Cyber coverage pays for that response.</li>
</ul>""",
   "price": "Your profession and services, revenue, number of employees, client contract requirements, claims history, the data you store, and the value of your equipment and improvements.",
   "faqs": [("What's the difference between general liability and professional liability?", "General liability covers bodily injury and property damage, like a client tripping in your office. Professional liability (E&O) covers financial loss a client claims your advice or service caused. Most professional firms need both."),
            ("Does a BOP cover my laptops and office equipment?", "Yes, business personal property in a BOP covers equipment and furniture at your office for covered losses. Laptops taken off-site may need an extension."),
            ("Do I need cyber insurance for a small office?", "If you store client names, Social Security numbers, financial or health information, a single breach can cost more than most small offices can absorb. Cyber liability covers notification, recovery and claims."),
            ("When does a Florida office need workers' comp?", "Under Chapter 440, Florida Statutes, non-construction businesses generally must carry workers' compensation once they have four or more employees, including part-time staff.")]},
]
for ind in INDUSTRIES:
    path = "/business-insurance/" + ind["slug"]
    rows = "\n".join(f"<tr><td><strong>{a}</strong></td><td>{b}</td><td>{c}</td></tr>" for a, b, c in ind["rows"])
    others = " · ".join(f'<a href="/business-insurance/{o["slug"]}">{o["name"]} insurance</a>' for o in INDUSTRIES if o is not ind)
    page(path, ind["title"], ind["desc"], ind["h1"], ind["lead"], f"""
<p class="answer"><strong>In short:</strong> {ind["answer"]} Floridian Policy Pros compares 30+ A-rated carriers for {ind["plural"]} from our office at {ADDRESS}. Call {PHONE}.</p>
<h2>{ind["name"]} insurance coverage at a glance</h2>
<table class="facts">
<tr><th>Coverage</th><th>What it pays for</th><th>Who needs it</th></tr>
{rows}
</table>
<p>We insure {ind["who"]}.</p>
{ind["florida"]}
<h2>What affects the price</h2>
<p>{ind["price"]} We quote several carriers at once and show coverage and price side by side, so you're not comparing a cheap policy with missing coverage against a complete one.</p>
<h2>What to send for a quote</h2>
<ul class="checks">
<li>Business name, entity type and years in business</li>
<li>What you do, annual revenue and payroll</li>
<li>Your current declarations pages, if you have them</li>
<li>Any lease or contract insurance requirements</li>
<li>Building or space details: address, square footage, year built and roof age</li>
</ul>
<h2>Where we insure {ind["plural"]}</h2>
<p>We work with {ind["plural"]} across Palm Beach County, including {CITY_LINKS}, and throughout Florida by phone and online. Se habla español.</p>
<p>Other industries: {others} · <a href="/business-insurance">All business insurance</a></p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros ({LICENSE}). Sources: Chapter 440, Florida Statutes (workers' compensation); FEMA NFIP commercial flood limits. General information, not a coverage determination; your policy wording controls.</p>
""", faqs=ind["faqs"], form="biz-" + ind["slug"], form_default="Business", kicker="Commercial insurance",
         crumbs=[("/", "Home"), ("/business-insurance", "Business insurance"), (path, ind["name"] + " insurance")],
         extra_schema=[{"@type": "Service", "@id": SITE + path + "#service", "name": ind["name"] + " insurance in West Palm Beach, FL",
                        "serviceType": ind["name"] + " insurance", "provider": {"@id": ORG_ID},
                        "areaServed": [{"@type": "City", "name": "West Palm Beach, Florida"}, {"@type": "AdministrativeArea", "name": "Palm Beach County, Florida"}]}],
         sitemap_priority="0.8")

# ---------------------------------------------------------------- Services hub (old WordPress URL)
SVC_FAQ = [
    ("What types of insurance does Floridian Policy Pros offer?",
     "Homeowners, condo, renters, landlord, flood, auto, motorcycle, boat, RV, umbrella, business and life insurance. We are an independent agency, so we compare 30+ A-rated carriers instead of selling one company's policies."),
    ("Do you only insure people in West Palm Beach?",
     "No. Our office is in West Palm Beach and most clients are in Palm Beach County, but we are licensed in Florida and quote clients statewide by phone and online."),
    ("Can you quote in Spanish?",
     "Yes. Hablamos espa\u00f1ol. We explain coverage and quotes in English or Spanish."),
    ("Does it cost anything to get a quote?",
     "No. Quotes and policy reviews are free. You only pay the premium for a policy you choose to buy."),
]
page("/our-services", "Insurance Services | Floridian Policy Pros, West Palm Beach",
     "Home, flood, auto, condo, renters, business, boat, motorcycle, RV and life insurance in Palm Beach County. Call 561-777-0777 for a free quote.",
     "Our Insurance Services",
     "One local agency for the coverage Palm Beach County families and businesses need, compared across 30+ A-rated carriers.",
     f"""
<div class="grid">
<a class="card" href="/homeowners-insurance"><h3>Homeowners</h3><p>Hurricane-ready coverage and wind mitigation discounts.</p></a>
<a class="card" href="/flood-insurance"><h3>Flood</h3><p>NFIP and private flood, same-day binding available.</p></a>
<a class="card" href="/auto-insurance"><h3>Auto</h3><p>Car, motorcycle, boat and RV.</p></a>
<a class="card" href="/business-insurance"><h3>Business</h3><p>General liability, commercial auto, workers' comp.</p></a>
<a class="card" href="/business-insurance/contractors"><h3>Contractors</h3><p>GL, workers' comp, tools and certificates.</p></a>
<a class="card" href="/business-insurance/restaurants"><h3>Restaurants and retail</h3><p>Property, liability, liquor and spoilage.</p></a>
<a class="card" href="/homeowners-insurance"><h3>Condo and renters</h3><p>HO-6 and HO-4 policies.</p></a>
<a class="card" href="/contact-us"><h3>Life</h3><p>Ask us about life insurance options.</p></a>
<a class="card" href="/blog/leaving-citizens-insurance-florida"><h3>Citizens review</h3><p>Compare Citizens against private carriers.</p></a>
<a class="card" href="/blog/wind-mitigation-inspection-florida"><h3>Wind mitigation review</h3><p>Make sure every credit you earned is applied.</p></a>
<a class="card" href="/business-insurance/offices"><h3>Offices and professionals</h3><p>BOP, cyber, E&amp;O and EPLI.</p></a>
<a class="card" href="/business-insurance/warehouses"><h3>Warehouses</h3><p>Property, stock, liability and cargo.</p></a>
</div>
<p class="answer"><strong>In short:</strong> Floridian Policy Pros is an independent insurance agency at {ADDRESS}. We quote homeowners, condo, renters, landlord, flood, auto, motorcycle, boat, RV, umbrella, business and life insurance, comparing 30+ A-rated carriers in one conversation. We serve Palm Beach County and clients across Florida, in English and Spanish. Call {PHONE}.</p>
<h2>Personal insurance</h2>
<table class="facts">
<tr><th><a href="/homeowners-insurance">Homeowners (HO-3, HO-5)</a></th><td>Dwelling, contents, liability and loss of use, with wind mitigation and roof credits applied.</td></tr>
<tr><th><a href="/blog/condo-insurance-florida">Condo (HO-6)</a></th><td>Walls-in coverage, loss assessment and the gaps the master policy leaves.</td></tr>
<tr><th>Renters (HO-4)</th><td>Belongings and liability for tenants, often under the cost of a dinner out each month.</td></tr>
<tr><th>Landlord (DP-3)</th><td>Rental homes and condos you own, including loss of rent.</td></tr>
<tr><th><a href="/flood-insurance">Flood</a></th><td>NFIP and private flood, including policies that meet the Citizens requirement.</td></tr>
<tr><th><a href="/auto-insurance">Auto</a></th><td>Cars, trucks, motorcycles, boats and RVs, with SR-22 and FR-44 filings where needed.</td></tr>
<tr><th>Umbrella</th><td>Extra liability above home and auto for families with savings or a home to protect.</td></tr>
</table>
<h2>Business insurance</h2>
<p>General liability, business owners policies (BOP), commercial property, commercial auto, workers' compensation, professional liability, cyber and flood for Palm Beach County businesses. See coverage by industry: <a href="/business-insurance/contractors">contractors</a>, <a href="/business-insurance/restaurants">restaurants</a>, <a href="/business-insurance/retail-stores">retail stores</a>, <a href="/business-insurance/warehouses">warehouses</a> and <a href="/business-insurance/offices">offices</a>. Existing clients can request certificates of insurance by calling {PHONE}.</p>
<h2>How we work</h2>
<ol>
<li><strong>Tell us what you have.</strong> Send your current declarations page or answer a few questions online.</li>
<li><strong>We shop the market.</strong> We compare 30+ A-rated carriers at matching coverage so the prices line up.</li>
<li><strong>We explain the options</strong> in plain English or Spanish, including what each policy does not cover.</li>
<li><strong>You choose, we bind,</strong> and we re-shop at renewal if your price jumps.</li>
</ol>
<p>Free guides: <a href="/blog/hurricane-insurance-west-palm-beach">hurricane insurance</a>, <a href="/blog/citizens-flood-insurance-requirement">the Citizens flood requirement</a>, <a href="/blog/florida-flood-zones">Florida flood zones</a>, <a href="/blog/roof-age-home-insurance-florida">roof age</a> and <a href="/blog/4-point-inspection-florida">4-point inspections</a>. Serving <a href="/areas-we-serve">Palm Beach County</a> and <a href="/florida-insurance">all of Florida</a>.</p>
""", faqs=SVC_FAQ, kicker="Coverage", crumbs=[("/", "Home"), ("/our-services", "Services")], sitemap_priority="0.7")

# ---------------------------------------------------------------- Carriers (old URL, no carrier names)
page("/insurance-providers", "We Shop 30+ A-Rated Carriers | Floridian Policy Pros",
     "An independent West Palm Beach agency comparing 30+ A-rated carriers for home, flood, auto and business coverage. Call 561-777-0777 for a quote.",
     "We Shop 30+ A-Rated Carriers",
     "As an independent Florida agency, we compare coverage from more than 30 A-rated insurance carriers to find the right fit for your home, flood, auto and business needs.",
     f"""
<p class="answer"><strong>In short:</strong> Floridian Policy Pros is not tied to one insurance company. We compare more than 30 A-rated carriers and show you the options side by side. Call {PHONE} for a free comparison.</p>
<h2>Why shopping many carriers matters in Florida</h2>
<p>Florida's insurance market changes fast. Carriers open and close to new business, change their rules on roof age and location, and re-rate at renewal. Working with many carriers means that when one company's price jumps, we can look for a better fit instead of leaving you stuck.</p>
<h2>Need to make a payment, file a claim or renew?</h2>
<p>Call us at <a href="{TEL}">{PHONE}</a> or use the <a href="{LOGIN_URL}" rel="noopener">client login</a>.</p>
""", kicker="Our carriers", crumbs=[("/", "Home"), ("/insurance-providers", "Our carriers")], sitemap_priority="0.6")

# ---------------------------------------------------------------- About
page("/about", "About Floridian Policy Pros | West Palm Beach Agency",
     "Licensed independent insurance agency in West Palm Beach, owned by agent Carlos Sevilla, serving Palm Beach County since 2020. Call 561-777-0777.",
     "About Floridian Policy Pros",
     "A local, licensed, owner-operated insurance agency in West Palm Beach, serving Palm Beach County since 2020.",
     f"""
<p class="answer"><strong>In short:</strong> Floridian Policy Pros is an independent insurance agency founded in 2020 and owned by licensed Florida agent Carlos Sevilla. The office is at {ADDRESS}. We shop 30+ A-rated carriers for home, flood, auto and business insurance and serve clients in English and Spanish.</p>
<h2>Our story</h2>
<p>Floridian Policy Pros was built for Florida homeowners and drivers who were tired of 800 numbers and surprise renewals. Our motto is simple: shining light on all your insurance needs. That means plain-English explanations, side-by-side quotes and a local agent who picks up the phone.</p>
{OFFICE_FIGURE}
<h2>Licensing</h2>
<table class="facts">
<tr><th>Agency license</th><td>Florida Department of Financial Services agency license L110695</td></tr>
<tr><th>Licensed agent</th><td>Carlos Sevilla, Florida general lines (property and casualty) agent</td></tr>
<tr><th>Founded</th><td>2020</td></tr>
<tr><th>Office</th><td>{ADDRESS}</td></tr>
<tr><th>Languages</th><td>English and Spanish</td></tr>
</table>
<p class="note">You can verify any Florida insurance license on the Florida Department of Financial Services licensee search.</p>
""", kicker="About us", crumbs=[("/", "Home"), ("/about", "About")], sitemap_priority="0.7", primary_image=True)

# ---------------------------------------------------------------- Contact (old WordPress URL)
page("/contact-us", "Contact Us | Floridian Policy Pros, West Palm Beach",
     "Call 561-777-0777 or visit 800 S Congress Ave, Suite B, West Palm Beach, FL 33406. Open 7 days, 9 AM to 5 PM. Se habla español.",
     "Contact Floridian Policy Pros",
     f"Call <a href=\"{TEL}\" style=\"color:#fff\">{PHONE}</a>, email us, or stop by the office. Open 7 days, 9 AM to 5 PM. Se habla español.",
     f"""
<table class="facts">
<tr><th>Phone</th><td><a href="{TEL}">{PHONE}</a></td></tr>
<tr><th>Email</th><td><a href="mailto:{EMAIL}">{EMAIL}</a></td></tr>
<tr><th>Business name</th><td>{LEGAL_NAME}</td></tr>
<tr><th>Office</th><td>{ADDRESS} (<a href="https://www.google.com/maps/search/?api=1&amp;query=Floridian+Policy+Pros+800+S+Congress+Ave+West+Palm+Beach+FL+33406" rel="noopener">directions</a>)</td></tr>
<tr><th>Hours</th><td>{HOURS}</td></tr>
<tr><th>Languages</th><td>English, Spanish</td></tr>
<tr><th>Online quote</th><td><a href="{QUOTE_URL}" rel="noopener">Instant online quote</a></td></tr>
<tr><th>Current clients</th><td><a href="{LOGIN_URL}" rel="noopener">Client login</a>: policies, ID cards, changes, certificates and payments</td></tr>
</table>
<h2>Visit our office</h2>
{OFFICE_FIGURE}
""", form="contact", form_default="Homeowners", kicker="Contact", crumbs=[("/", "Home"), ("/contact-us", "Contact")], sitemap_priority="0.7", primary_image=True)

# ---------------------------------------------------------------- FAQ hub
ALL_FAQ = HOME_FAQ[1:] + HO_FAQ[:4] + FLOOD_FAQ[:4] + AUTO_FAQ[:2] + BIZ_FAQ[:1]
page("/faq", "Florida Insurance FAQ | Floridian Policy Pros",
     "Florida insurance answers: hurricane deductibles, wind mitigation, flood waiting periods, NFIP limits and PIP. Questions? Call 561-777-0777.",
     "Florida Insurance Questions, Answered",
     "Straight answers from a licensed West Palm Beach agency. Don't see your question? Call 561-777-0777.",
     "", faqs=ALL_FAQ, kicker="FAQ", crumbs=[("/", "Home"), ("/faq", "FAQ")], sitemap_priority="0.7")

# ---------------------------------------------------------------- Spanish
ES_FAQ = [
    ("¿El seguro de casa en Florida cubre inundaciones?",
     "No. La póliza de propietario de vivienda no cubre inundaciones ni marejada ciclónica. Se necesita una póliza de inundación aparte, del NFIP o de una aseguradora privada. Cotizamos ambas."),
    ("¿Hablan español?",
     "Sí. Puede llamar, visitar la oficina o hacer toda su cotización en español. Llame al 561-777-0777."),
    ("¿Cuántas aseguradoras comparan?",
     "Comparamos más de 30 aseguradoras con calificación A para seguro de casa, inundación, auto y negocio."),
    ("¿Qué seguro de auto exige Florida?",
     "Florida exige $10,000 de Protección de Lesiones Personales (PIP) y $10,000 de responsabilidad por daños a la propiedad (PDL). Recomendamos más cobertura para proteger su patrimonio."),
]
page("/seguro-en-espanol", "Seguros en Español West Palm Beach | Floridian Policy Pros",
     "Agencia de seguros en West Palm Beach. Comparamos más de 30 aseguradoras para casa, inundación, auto y negocio. Llame al 561-777-0777.",
     "Seguros en West Palm Beach, en Español",
     "Floridian Policy Pros es una agencia de seguros independiente con licencia en Florida. Comparamos más de 30 aseguradoras para encontrar la mejor cobertura al mejor precio. Se habla español.",
     f"""
<p class="answer"><strong>En resumen:</strong> Floridian Policy Pros está en {ADDRESS}. Cotizamos seguro de casa, inundación, auto y negocio con más de 30 aseguradoras con calificación A. Abierto 7 días, de 9 AM a 5 PM. Llame al {PHONE}.</p>
<h2>Seguros que ofrecemos</h2>
<ul class="checks">
<li><strong><a href="/es/seguro-de-casa">Seguro de casa</a>:</strong> cobertura contra huracanes y descuentos por inspección de mitigación de viento.</li>
<li><strong><a href="/es/seguro-de-inundacion">Seguro de inundación</a>:</strong> NFIP y privado, descuentos por elevación con LiDAR, emisión el mismo día disponible.</li>
<li><strong><a href="/es/seguro-de-auto">Seguro de auto</a>:</strong> PIP, responsabilidad civil, conductor sin seguro, colisión y comprensivo.</li>
<li><strong>Seguro de negocio:</strong> responsabilidad general, auto comercial y compensación de trabajadores.</li>
</ul>
<h2>Guías en español</h2>
<ul>
<li><a href="/es/salir-de-citizens">Cómo salir de Citizens: regla del 20% y takeouts</a></li>
<li><a href="/es/mitigacion-de-viento">Inspección de mitigación de viento y descuentos</a></li>
<li><a href="/es/seguro-de-condominio">Seguro de condominio (HO-6)</a></li>
<li><a href="/es/lista-seguro-huracan">Lista de seguro para huracanes</a></li>
</ul>
""", faqs=ES_FAQ, form="espanol", kicker="Se habla español", crumbs=[("/", "Inicio"), ("/seguro-en-espanol", "Español")], lang="es", sitemap_priority="0.8")


# ---------------------------------------------------------------- Spanish service pages
page("/es/seguro-de-casa", "Seguro de Casa West Palm Beach | Floridian Policy Pros",
     "Seguro de casa en West Palm Beach: cobertura de huracán, descuentos por mitigación de viento y alternativas a Citizens. Llame al 561-777-0777.",
     "Seguro de Casa en West Palm Beach",
     "Comparamos más de 30 aseguradoras con calificación A para encontrar la cobertura correcta contra huracanes al mejor precio. Se habla español.",
     f"""
<p class="answer"><strong>En resumen:</strong> Floridian Policy Pros cotiza seguro de casa en West Palm Beach y todo el condado de Palm Beach con más de 30 aseguradoras. Traiga su página de declaraciones y su inspección de mitigación de viento o de 4 puntos, y le mostramos las opciones lado a lado. Llame al {PHONE}.</p>
<h2>Qué cubre una póliza de casa en Florida</h2>
<ul class="checks">
<li><strong>Vivienda:</strong> la estructura de su casa, idealmente asegurada a costo de reemplazo.</li>
<li><strong>Otras estructuras:</strong> cercas, cobertizos y garajes separados.</li>
<li><strong>Bienes personales:</strong> muebles, ropa y electrónicos.</li>
<li><strong>Pérdida de uso:</strong> gastos de vivienda si una pérdida cubierta le obliga a salir.</li>
<li><strong>Responsabilidad civil:</strong> si alguien se lesiona en su propiedad.</li>
<li><strong>Viento y huracán:</strong> normalmente incluido, con un deducible de huracán aparte (a menudo 2%, 5% o 10%).</li>
</ul>
<p>La póliza de casa <strong>no</strong> cubre inundaciones. <a href="/es/seguro-de-inundacion">Cotice seguro de inundación</a>.</p>
<h2>Cómo bajar su prima</h2>
<ul class="checks">
<li>Una <strong>inspección de mitigación de viento</strong> actual: las aseguradoras en Florida deben ofrecer descuentos.</li>
<li>Comparar opciones de <strong>deducible de huracán</strong>.</li>
<li>Actualizar la edad y el tipo de <strong>techo</strong>.</li>
<li><strong>Combinar</strong> casa, inundación y auto cuando ahorra dinero.</li>
</ul>
""", faqs=[
    ("¿Cuánto cuesta el seguro de casa en West Palm Beach?", "Depende de la edad de la casa, el techo, la construcción, las características de mitigación de viento, la distancia a la costa, el deducible y el historial de reclamos. Comparamos más de 30 aseguradoras sin costo. Llame al 561-777-0777."),
    ("¿Qué es un deducible de huracán?", "Es un deducible aparte para daños de huracán, normalmente 2%, 5% o 10% del límite de vivienda. Con un límite de $400,000, un deducible de 2% es $8,000."),
    ("¿Qué es una inspección de mitigación de viento?", "Documenta las características que ayudan a la casa a resistir el viento, como amarres del techo, forma del techo y protección de aberturas. Las aseguradoras en Florida deben ofrecer descuentos por estas características."),
    ("¿Puedo salirme de Citizens?", "Muchas veces sí. Cuando una aseguradora privada ofrece cobertura comparable, le ayudamos a compararla con su renovación de Citizens."),
], form="es-casa", lang="es", kicker="Seguro de casa", crumbs=[("/seguro-en-espanol", "Inicio"), ("/es/seguro-de-casa", "Seguro de casa")])

page("/es/seguro-de-inundacion", "Seguro de Inundación West Palm Beach | Floridian Policy Pros",
     "Seguro de inundación NFIP y privado en West Palm Beach. Descuentos por elevación LiDAR y límites altos. Llame al 561-777-0777.",
     "Seguro de Inundación en West Palm Beach",
     "El seguro de casa no cubre inundaciones. Cotizamos NFIP e inundación privada lado a lado y buscamos descuentos por elevación.",
     f"""
<p class="answer"><strong>En resumen:</strong> Las pólizas de casa en Florida excluyen inundaciones, así que necesita una póliza de inundación aparte. FEMA estima que una pulgada de agua puede causar unos $25,000 en daños. Las pólizas del NFIP normalmente tienen un periodo de espera de 30 días. Llame al {PHONE}.</p>
<h2>NFIP o inundación privada</h2>
<table class="facts">
<tr><th></th><td><strong>NFIP (FEMA)</strong></td><td><strong>Privado</strong></td></tr>
<tr><th>Límite de vivienda</th><td>Hasta $250,000</td><td>A menudo mayor; opciones de límite alto</td></tr>
<tr><th>Límite de contenido</th><td>Hasta $100,000</td><td>A menudo mayor</td></tr>
<tr><th>Periodo de espera</th><td>Normalmente 30 días</td><td>A menudo más corto</td></tr>
</table>
<h2>Clientes de Citizens</h2>
<p>La ley de Florida exige que los asegurados de Citizens tengan seguro de inundación. Para el 1 de enero de 2027, toda póliza residencial personal de Citizens debe tener cobertura de inundación. Si está con Citizens, llámenos antes de su renovación.</p>
""", faqs=[
    ("¿Necesito seguro de inundación en West Palm Beach?", "Si su prestamista lo exige, sí. Aun si no, muchos reclamos ocurren fuera de las zonas de alto riesgo y la póliza de casa no cubre inundaciones. Citizens también lo exige a sus asegurados."),
    ("¿Hay un periodo de espera?", "Las pólizas del NFIP normalmente esperan 30 días antes de empezar, con algunas excepciones. Muchas pólizas privadas tienen esperas más cortas. Compre antes de que haya una tormenta en el pronóstico."),
    ("¿Qué es LiDAR?", "Son datos de elevación medidos con láser. Algunas aseguradoras de inundación los usan para calificar la elevación de la casa, lo que puede bajar la prima."),
], form="es-inundacion", form_default="Flood", lang="es", kicker="Seguro de inundación", crumbs=[("/seguro-en-espanol", "Inicio"), ("/es/seguro-de-inundacion", "Seguro de inundación")])

page("/es/seguro-de-auto", "Seguro de Auto West Palm Beach | Floridian Policy Pros",
     "Seguro de auto en West Palm Beach con más de 30 aseguradoras. PIP, responsabilidad civil y conductor sin seguro. Llame al 561-777-0777.",
     "Seguro de Auto en West Palm Beach",
     "Comparamos seguro de auto con más de 30 aseguradoras para que tenga la cobertura que exige Florida y la protección que realmente necesita.",
     f"""
<p class="answer"><strong>En resumen:</strong> Florida exige $10,000 de Protección de Lesiones Personales (PIP) y $10,000 de responsabilidad por daños a la propiedad (PDL), pero eso rara vez cubre un accidente serio. Comparamos más de 30 aseguradoras. Llame al {PHONE}.</p>
<h2>Coberturas que recomendamos revisar</h2>
<ul class="checks">
<li><strong>Responsabilidad por lesiones corporales:</strong> protege sus ahorros si lesiona a alguien.</li>
<li><strong>Conductor sin seguro:</strong> le paga cuando el culpable no puede.</li>
<li><strong>Colisión y comprensivo:</strong> repara su carro tras un choque, robo, inundación o tormenta.</li>
<li><strong>PIP y daños a la propiedad:</strong> los mínimos de Florida.</li>
</ul>
""", faqs=[
    ("¿Qué seguro de auto exige Florida?", "Florida exige $10,000 de PIP y $10,000 de responsabilidad por daños a la propiedad en vehículos registrados. Recomendamos más cobertura, incluyendo responsabilidad por lesiones y conductor sin seguro."),
    ("¿Puedo combinar seguro de auto y casa?", "Sí. Muchas aseguradoras dan descuento al combinar. Le mostramos el precio combinado y separado para que vea cuál es más barato."),
], form="es-auto", form_default="Auto", lang="es", kicker="Seguro de auto", crumbs=[("/seguro-en-espanol", "Inicio"), ("/es/seguro-de-auto", "Seguro de auto")])

page("/es/contacto", "Contacto | Floridian Policy Pros, West Palm Beach",
     "Llame al 561-777-0777 o visítenos en 800 S Congress Ave, Suite B, West Palm Beach, FL 33406. Abierto 7 días, 9 AM a 5 PM. Se habla español.",
     "Contacte a Floridian Policy Pros",
     f"Llame al <a href=\"{TEL}\" style=\"color:#fff\">{PHONE}</a>, escríbanos o visite la oficina. Abierto 7 días, de 9 AM a 5 PM. Se habla español.",
     f"""
<table class="facts">
<tr><th>Teléfono</th><td><a href="{TEL}">{PHONE}</a></td></tr>
<tr><th>Correo</th><td><a href="mailto:{EMAIL}">{EMAIL}</a></td></tr>
<tr><th>Oficina</th><td>{ADDRESS}</td></tr>
<tr><th>Horario</th><td>Abierto 7 días, 9 AM a 5 PM</td></tr>
<tr><th>Idiomas</th><td>Español e inglés</td></tr>
<tr><th>Clientes actuales</th><td><a href="{LOGIN_URL}" rel="noopener">Acceso clientes</a>: pólizas, tarjetas, cambios y pagos</td></tr>
</table>
""", form="es-contacto", lang="es", kicker="Contacto", crumbs=[("/seguro-en-espanol", "Inicio"), ("/es/contacto", "Contacto")], sitemap_priority="0.7")

# ---------------------------------------------------------------- Blog
GUIDE_FAQ = FLOOD_FAQ[:4] + [
    ("How do I find my flood zone in West Palm Beach?",
     "Search your address on FEMA's Flood Map Service Center at msc.fema.gov. Zones X (shaded or unshaded) are moderate to low risk; zones A and AE are high-risk areas where federally backed mortgages require flood insurance; zone VE is a coastal high-hazard area with wave action. Send us your address and we will look it up with you."),
    ("Does the NFIP pay for a hotel if my home floods?",
     "No. NFIP policies do not pay additional living expenses while your home is repaired. Some private flood policies include it, which is one reason we quote both."),
    ("Why did my flood insurance price change?",
     "Since FEMA's Risk Rating 2.0, NFIP premiums are based on each property's own risk, such as distance to water, elevation, rebuild cost and foundation type, not only the flood zone. For most primary residences, annual NFIP increases on an existing policy are capped by law at 18%."),
]
page("/blog/flood-insurance-west-palm-beach-guide", "Flood Insurance in West Palm Beach: 2026 Local Guide",
     "Do you need flood insurance in West Palm Beach? Flood zones, NFIP vs. private, the 30-day wait and the Citizens rule. Call 561-777-0777.",
     "Flood Insurance in West Palm Beach: 2026 Guide",
     "Everything Palm Beach County homeowners should know before hurricane season, from a licensed local agent.",
     f"""
<p class="answer"><strong>The short answer:</strong> If you own a home in West Palm Beach, you should at least price flood insurance. Homeowners policies exclude flood, FEMA estimates one inch of water can cause about $25,000 in damage, NFIP policies usually take 30 days to start, and Citizens policyholders must carry flood coverage by January 1, 2027.</p>
<h2>1. Your homeowners policy does not cover flood</h2>
<p>Wind damage from a hurricane is usually covered by your homeowners policy. Rising water and storm surge are not. That gap is why so many Florida homeowners are surprised after a storm.</p>
<h2>2. Flood zones are not the whole story</h2>
<p>Lenders require flood insurance in high-risk zones, but flooding happens outside them too. Heavy rain, blocked drainage and king tides flood streets across Palm Beach County. Low-risk-zone policies are often affordable, so it's worth getting a price.</p>
<h2>3. NFIP or private flood?</h2>
<p>The NFIP covers up to $250,000 for the building and $100,000 for contents, usually with a 30-day wait. Private flood policies may offer higher limits, extra living expenses and shorter waits. We quote both and lay them out side by side.</p>
<h2>4. Citizens policyholders must add flood</h2>
<p>Under Florida law, Citizens Property Insurance requires its personal residential policyholders to carry flood insurance on a phased schedule tied to the home's replacement value. By January 1, 2027, every Citizens personal residential policy must have flood coverage.</p>
<h2>5. How to lower your flood premium</h2>
<ul class="checks"><li>Ask about LiDAR elevation rating</li><li>Provide an elevation certificate if you have one</li><li>Compare NFIP and private quotes</li><li>Choose a deductible you can afford</li><li>Buy early, before a storm is in the forecast</li></ul>
<h2>6. How to check your flood zone</h2>
<p>Search your address on the <a href="https://msc.fema.gov/portal/home" rel="noopener">FEMA Flood Map Service Center</a>. Here is what the zone letters mean for a West Palm Beach home:</p>
<table class="facts">
<tr><th>Zone X</th><td>Moderate to low risk. Flood insurance is usually optional and often the lowest-priced, but floods still happen here.</td></tr>
<tr><th>Zone A or AE</th><td>High risk (the 1% annual-chance floodplain). Lenders with federally backed mortgages require flood insurance.</td></tr>
<tr><th>Zone VE</th><td>Coastal high-hazard area with storm-surge wave action. Highest risk and usually the highest price.</td></tr>
</table>
<p>Your hurricane <em>evacuation</em> zone is a different map. Check it on Palm Beach County's Know Your Zone page; it does not set your flood insurance price. More detail: <a href="/blog/florida-flood-zones">Florida flood zones explained</a>.</p>
<h2>7. What drives the price</h2>
<p>Since FEMA's Risk Rating 2.0, NFIP premiums are priced on each home's own risk instead of the zone alone: distance to the coast, canals or Lake Worth Lagoon, ground and first-floor elevation, the cost to rebuild, and the foundation type. For most primary residences, the law caps annual NFIP increases on an existing policy at 18%. Private flood carriers use their own models, so the same home can price very differently. That is why we quote both.</p>
<h2>8. What flood insurance covers</h2>
<ul class="checks">
<li><strong>Building coverage:</strong> the structure and its systems, such as electrical, plumbing, HVAC, water heater, built-in appliances and permanently installed flooring.</li>
<li><strong>Contents coverage:</strong> furniture, clothing and electronics. It is a separate limit, so choose it on purpose.</li>
<li><strong>Not covered by the NFIP:</strong> hotel or rent while you are displaced, cars (auto comprehensive covers those), and most items in a basement.</li>
</ul>
<h2>9. Buying a home in West Palm Beach?</h2>
<p>Quote flood as soon as you are under contract. The usual 30-day NFIP wait does not apply when the policy is bought in connection with a loan closing, and a seller may be able to assign an existing NFIP policy. See our <a href="/blog/buying-a-home-palm-beach-county-insurance-checklist">Palm Beach County home buyer insurance checklist</a>.</p>
<p><strong>Get a flood quote:</strong> call <a href="{TEL}">{PHONE}</a>, 7 days a week, use the form on this page, or <a href="/flood-insurance">see our flood insurance page</a>. Related: <a href="/blog/citizens-flood-insurance-requirement">the Citizens flood requirement</a> and the <a href="/blog/palm-beach-county-hurricane-flood-insurance-guide">Palm Beach County hurricane and flood guide</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Updated December 2026. Sources: FEMA FloodSmart and Flood Map Service Center, FEMA Risk Rating 2.0, Florida Statutes section 627.351(6) on Citizens Property Insurance Corporation. Coverage depends on your policy.</p>
""", faqs=GUIDE_FAQ, form="guide-flood-wpb", form_default="Flood", kicker="Insurance guide", article="2026-11-25",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/flood-insurance-west-palm-beach-guide", "Flood insurance guide")],
     hero_buttons=True, sitemap_priority="0.7")


# ---------------------------------------------------------------- AI-question guides (GEO)
WIND_FAQ = [
    ("What is a wind mitigation inspection in Florida?",
     "A wind mitigation inspection documents the features of a home that help it resist hurricane winds, recorded on the state's Uniform Mitigation Verification Inspection Form (OIR-B1-1802). Florida law requires insurers to offer premium discounts for qualifying features, so the report can lower the wind portion of a homeowners premium."),
    ("What does a wind mitigation inspection check?",
     "It checks the building code the home was built under, roof covering, roof deck attachment, roof-to-wall attachment (toe nails, clips, single or double wraps), roof shape (hip roofs rate best), secondary water resistance, and opening protection such as impact windows or hurricane shutters."),
    ("How long is a wind mitigation report good for?",
     "A wind mitigation report is generally accepted for up to five years, as long as nothing on the home has changed. Get a new one after a new roof, new windows or added shutters."),
    ("Who can do a wind mitigation inspection?",
     "Florida-licensed professionals such as home inspectors, building code inspectors, general or building contractors, engineers and architects can complete the form."),
    ("How much can a wind mitigation inspection save?",
     "It depends on the home and the carrier. Homes with hip roofs, clips or wraps and full opening protection often see the largest credits on the wind portion of the premium. Send us your report and we'll show the difference across carriers."),
    ("How much does a wind mitigation inspection cost in Palm Beach County?",
     "Many Palm Beach County inspectors charge roughly $75 to $150, and less when it is bundled with a 4-point inspection. These are typical estimates; prices vary by inspector and home size."),
    ("Is a wind mitigation inspection worth it?",
     "For most Florida homes, yes. The inspection is a one-time cost that is usually accepted for up to five years, and the credits apply to the wind portion of the premium every year. Homes built under the 2001 Florida Building Code or later, or with clips, wraps or impact protection, tend to benefit most."),
    ("Can a wind mitigation inspection raise my premium?",
     "It should not raise your rate for the features it records, but it documents what the home actually has. If your current policy assumes features the home doesn't have, the insurer may adjust. Send us the report first and we will review it with you."),
    ("Does a wind mitigation inspection help with Citizens?",
     "Yes. Citizens and private carriers both apply wind mitigation credits. A current report also helps when we shop your policy to move you out of Citizens."),
]
page("/blog/wind-mitigation-inspection-florida", "Florida Wind Mitigation Inspection: Checks and Savings",
     "What a Florida wind mitigation inspection checks, how long it lasts and how it lowers home insurance. Free policy review: 561-777-0777.",
     "Wind Mitigation Inspections in Florida, Explained",
     "The one-page report that can lower your homeowners premium, explained by a licensed Palm Beach County agent.",
     f"""
<p class="answer"><strong>The short answer:</strong> A wind mitigation inspection records your home's hurricane-resistant features on Florida's OIR-B1-1802 form. Florida insurers must offer discounts for qualifying features, the report is generally valid for up to five years, and it often lowers the wind portion of a homeowners premium. Call {PHONE} and we'll price your report across 30+ carriers.</p>
<h2>What the inspector looks at</h2>
<table class="facts">
<tr><th>Building code</th><td>Homes built under the 2001 Florida Building Code or later usually rate best.</td></tr>
<tr><th>Roof covering</th><td>Whether the roof covering meets current code, with permit dates.</td></tr>
<tr><th>Roof deck attachment</th><td>How the roof sheathing is nailed to the trusses.</td></tr>
<tr><th>Roof-to-wall attachment</th><td>Toe nails, clips, single wraps or double wraps. Clips and wraps earn more credit.</td></tr>
<tr><th>Roof geometry</th><td>Hip roofs resist wind better than gable roofs.</td></tr>
<tr><th>Secondary water resistance</th><td>A sealed roof deck that keeps water out if shingles blow off.</td></tr>
<tr><th>Opening protection</th><td>Impact-rated windows and doors or approved hurricane shutters on all openings.</td></tr>
</table>
<h2>How to get the most from your report</h2>
<ul class="checks">
<li>Get a new inspection after a roof replacement, new windows or new shutters.</li>
<li>Keep permits and product approvals for windows, doors and shutters. Inspectors need proof.</li>
<li>Send the report to your agent before renewal so it is applied.</li>
<li>Compare carriers. Each one prices the same credits differently.</li>
</ul>
<h2>Is a wind mitigation inspection worth it?</h2>
<p>For most Florida homes, yes. The inspection is a one-time cost, the report is usually accepted for up to five years, and the credits apply to the wind portion of the premium every year. In Palm Beach County, where wind is a large part of most homeowners premiums, even partial credits for roof shape or roof-to-wall attachment can add up. Homes built under the 2001 Florida Building Code or later, and homes with clips, wraps or full impact protection, tend to benefit most.</p>
<h2>What it costs and how long it takes</h2>
<p>Many Palm Beach County inspectors charge roughly $75 to $150 for a wind mitigation inspection, and less when it is bundled with a 4-point inspection in the same visit. The inspection usually takes under an hour, including attic photos of the roof-to-wall connections, and the report typically arrives within a day or two. Prices are typical estimates and vary by inspector and home size.</p>
<h2>Who can sign the OIR-B1-1802 form</h2>
<p>Under Florida law, the form must be completed by a qualified Florida-licensed professional, such as a home inspector, a building code inspector, a general, building or residential contractor, a professional engineer or an architect. The inspector signs the form and attaches photos for each feature claimed.</p>
<h2>Free inspections and grants</h2>
<p>When state funding is available, the My Safe Florida Home program offers free wind mitigation inspections and matching grants for upgrades such as impact windows, doors and roof-to-wall improvements to eligible homeowners. Check the program's website for current funding and eligibility before you pay for an inspection.</p>
<h2>Wind mitigation for Palm Beach County homes</h2>
<p>Many homes in West Palm Beach, Lake Worth Beach, Palm Springs and Boynton Beach were built before 2002, so the roof-to-wall attachment, roof shape and opening protection fields drive most of the savings. If you replaced your roof after 2002 under a permit, the inspector can often credit the roof covering and secondary water resistance too. Newer homes in Wellington, Palm Beach Gardens and western communities often qualify for building-code credits.</p>
<p>Floridian Policy Pros, {ADDRESS}. Send us your wind mitigation report or call {PHONE} and we will price it across 30+ A-rated carriers.</p>
<p>Related: <a href="/blog/4-point-inspection-florida">4-point inspections</a>, <a href="/blog/leaving-citizens-insurance-florida">leaving Citizens</a>, <a href="/blog/roof-age-home-insurance-florida">Roof age and Florida home insurance</a> and <a href="/homeowners-insurance">homeowners insurance in West Palm Beach</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Source: Florida Office of Insurance Regulation, Uniform Mitigation Verification Inspection Form OIR-B1-1802; Florida Statutes section 627.0629. Discounts vary by insurer.</p>
""", faqs=WIND_FAQ, form="guide-wind-mitigation", form_default="Wind mitigation review", kicker="Insurance guide", article="2026-11-25",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/wind-mitigation-inspection-florida", "Wind mitigation")], sitemap_priority="0.7")

ROOF_FAQ = [
    ("Can a Florida insurer refuse my home because of roof age?",
     "Under Florida law, an insurer may not refuse to write or renew a homeowners policy solely because of roof age if the roof is less than 15 years old. For a roof 15 years or older, the insurer must let you have an authorized inspection, and may not refuse coverage based on roof age alone if the inspection shows at least five years of remaining useful life."),
    ("What roof age do Florida home insurers prefer?",
     "Preferences vary by carrier and roof type. Many carriers price newer shingle roofs most favorably, while tile and metal roofs are often accepted at older ages. Because rules differ so much, comparing several carriers matters most for homes with older roofs."),
    ("Will a new roof lower my homeowners insurance?",
     "Usually. A new roof can open up more carriers, improve the price, and qualify for better wind mitigation credits. Get a new wind mitigation inspection after the roof is finished and send it to your agent."),
    ("What is a roof certification or 4-point inspection?",
     "A 4-point inspection reviews the roof, electrical, plumbing and HVAC, and a roof certification estimates the roof's remaining life. Insurers often ask for one or both on older homes."),
    ("How old can a roof be for insurance in Florida?",
     "There is no single cutoff. Florida law bars insurers from refusing to write or renew a homeowners policy solely because the roof is under 15 years old, and a roof 15 years or older that passes an inspection showing at least five years of remaining useful life can't be refused on age alone. Above that, each carrier sets its own rules by roof material."),
    ("How long does a shingle roof last in Florida?",
     "Asphalt shingle roofs in South Florida often last about 15 to 20 years because of sun, heat and storms. Tile and metal roofs usually last longer. The inspection, not the calendar, decides what an insurer will accept."),
    ("How do I find my roof's age in Palm Beach County?",
     "Look up the roof permit by address with the building department that covers the home: the city's building department for addresses inside a city, or Palm Beach County Planning, Zoning and Building for unincorporated areas. Insurers usually use the permit's final inspection date as the roof's age."),
    ("What if my insurer non-renews me because of my roof?",
     "If the roof is 15 years or older, ask for an inspection showing its remaining useful life. Then compare other carriers, because roof rules differ a lot from one company to the next. Call 561-777-0777 and we will check which carriers accept your roof."),
]
page("/blog/roof-age-home-insurance-florida", "Roof Age and Home Insurance in Florida: The 15-Year Rule",
     "Can a Florida insurer drop you for an old roof? The 15-year rule, inspections and options for older roofs. Call 561-777-0777 for a quote.",
     "Roof Age and Home Insurance in Florida",
     "Why your roof's age matters so much to Florida insurers, and what you can do about it.",
     f"""
<p class="answer"><strong>The short answer:</strong> Florida insurers may not refuse to write or renew a homeowners policy solely because the roof is under 15 years old. For older roofs, you're entitled to an inspection, and a roof with at least five years of remaining useful life can't be refused on age alone. Each carrier still prices roof age differently, so comparing carriers is the best way to save. Call {PHONE}.</p>
<h2>Why roof age drives Florida home insurance</h2>
<p>The roof is the first line of defense against hurricane wind and rain, and roof claims are among the most expensive in Florida. That's why carriers ask for the roof's year, material and condition before they quote.</p>
<h2>What you can do</h2>
<ul class="checks">
<li><strong>Know your roof's permit date and material.</strong> Your county permit record is the proof carriers accept.</li>
<li><strong>Get a roof inspection or certification</strong> if your roof is 15 years or older.</li>
<li><strong>Get a wind mitigation inspection</strong> after any roof work to capture the credits. <a href="/blog/wind-mitigation-inspection-florida">How wind mitigation works</a>.</li>
<li><strong>Shop more than one carrier.</strong> We compare 30+ A-rated carriers, which matters most when a roof is older.</li>
</ul>
<h2>How old can a roof be for insurance in Florida?</h2>
<p>There is no single age limit that applies to every company. Florida law (section 627.7011, Florida Statutes) sets the floor:</p>
<ul class="checks">
<li><strong>Under 15 years old:</strong> an insurer may not refuse to write or renew a homeowners policy solely because of the roof's age.</li>
<li><strong>15 years or older:</strong> you can have the roof inspected by an authorized inspector. If the inspection shows at least five years of remaining useful life, the insurer may not refuse coverage based on roof age alone.</li>
</ul>
<p>Above that floor, every carrier writes its own roof guidelines. Some accept older tile or metal roofs, some price older shingle roofs much higher, and some limit how roof claims are paid. That is why the same home can get very different answers from different companies.</p>
<h2>Typical roof life by material in South Florida</h2>
<table class="facts">
<tr><th>Asphalt shingle</th><td>Often about 15 to 20 years in South Florida heat and storms.</td></tr>
<tr><th>Concrete or clay tile</th><td>The tiles can last 30 years or more, but the underlayment beneath them often needs replacing sooner.</td></tr>
<tr><th>Metal</th><td>Often 30 years or more with good fasteners and maintenance.</td></tr>
<tr><th>Flat or low-slope</th><td>Often about 10 to 20 years, depending on the membrane.</td></tr>
</table>
<p class="note">These ranges are general industry estimates, not insurer rules. The inspection and the carrier's guidelines decide what is accepted.</p>
<h2>Roof age and how roof claims are paid</h2>
<p>Some Florida homeowners policies pay roof claims on a payment schedule or at actual cash value once the roof reaches a certain age, instead of full replacement cost. Check your declarations page and endorsements for roof payment terms before storm season, and ask us to compare policies that pay replacement cost on your roof.</p>
<h2>Finding your roof's age in Palm Beach County</h2>
<p>Carriers usually treat the roof permit's final inspection date as the roof's age. Roof permits are issued by the building department that covers the home: the city's building department for addresses inside West Palm Beach, Boynton Beach, Boca Raton and other cities, or Palm Beach County Planning, Zoning and Building for unincorporated areas. Search by address, save the permit number and final date, and keep a copy with your policy. If no permit is on record, a roof inspection or certification can document the age and condition.</p>
<h2>Buying a home with an older roof</h2>
<p>Order the 4-point and wind mitigation reports during your inspection period, then send them to us before you are locked in. Knowing which carriers accept the roof, and what the premium will be, before closing avoids surprises with your lender. See the <a href="/blog/buying-a-home-palm-beach-county-insurance-checklist">Palm Beach County home buyer insurance checklist</a> and <a href="/blog/4-point-inspection-florida">what a 4-point inspection checks</a>.</p>
<p>Floridian Policy Pros, {ADDRESS}. Call {PHONE} or get a free quote online.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Source: Florida Statutes section 627.7011 (roof age and inspections, 2022). This is general information, not legal advice; coverage depends on your policy and insurer.</p>
""", faqs=ROOF_FAQ, form="guide-roof-age", form_default="Homeowners", kicker="Insurance guide", article="2026-11-25",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/roof-age-home-insurance-florida", "Roof age")], sitemap_priority="0.7")

CIT_FAQ = [
    ("Does Citizens require flood insurance?",
     "Yes. Florida law requires Citizens Property Insurance personal residential policyholders to carry flood insurance on a phased schedule. Properties in a FEMA Special Flood Hazard Area were required first, in 2023. For everyone else the requirement phases in by the home's replacement cost: $600,000 or more by January 1, 2024, $500,000 or more by January 1, 2025, $400,000 or more by January 1, 2026, and all Citizens personal residential policies by January 1, 2027."),
    ("Can I use private flood insurance to meet the Citizens requirement?",
     "Flood coverage from the NFIP or a private flood insurer can be used, as long as it meets Citizens' requirements. We quote both and confirm the policy qualifies."),
    ("What happens if I don't add flood coverage to my Citizens policy?",
     "Citizens may not renew a policy that is required to have flood coverage and doesn't. Add flood before your renewal date, and remember NFIP policies usually have a 30-day waiting period."),
    ("Is it cheaper to leave Citizens?",
     "Sometimes. Private carriers may offer comparable coverage at a competitive price. We compare your Citizens renewal plus a flood policy against private options so you can see the full cost."),
    ("My Citizens policy renews in early 2027. When should I buy flood?",
     "Now. NFIP flood policies usually start 30 days after purchase, so a policy bought in December will not be in force for an early January renewal. Buy flood at least 30 to 45 days before your Citizens renewal date, then send the flood declarations page to your agent so it is on file before the renewal."),
    ("How much flood coverage does Citizens require?",
     "Generally, the flood policy's building coverage must at least match your Citizens dwelling coverage or the NFIP maximum of $250,000 for a home, whichever is less. Your renewal notice and agent can confirm the exact amount for your policy. Contents coverage is optional but recommended."),
    ("I am in flood zone X. Do I still need flood for Citizens?",
     "Yes. By January 1, 2027, the requirement applies to every Citizens personal residential policy no matter the flood zone. The good news is that flood in zone X is often one of the least expensive coverages you can buy."),
    ("What does flood insurance cost to meet the Citizens rule?",
     "It depends on the home's elevation, distance to water, rebuilding cost and zone. In our experience many zone X homes in Palm Beach County price in the hundreds of dollars a year, while high-risk zone homes can cost much more. That is an estimate, not a quote; send us the address and we will price NFIP and private flood side by side."),
]
page("/blog/citizens-flood-insurance-requirement", "Citizens Flood Insurance Requirement: Jan 1, 2027 Deadline",
     "Every Citizens home policy needs flood by January 1, 2027. Deadlines, how much coverage, the 30-day wait and what to do now. Call 561-777-0777.",
     "The Citizens Flood Insurance Requirement, Explained",
     "Every Citizens personal residential policy must carry flood coverage by January 1, 2027. Here's what that means for you.",
     f"""
<p class="answer"><strong>The short answer:</strong> If you're insured with Citizens Property Insurance, Florida law requires you to carry flood insurance. The requirement started in 2023 for homes in high-risk flood zones, phased in by home value through 2026, and applies to every Citizens personal residential policy by January 1, 2027. NFIP or qualifying private flood coverage works. Call {PHONE} for a flood quote before your renewal.</p>
<h2>The Citizens flood deadlines</h2>
<table class="facts">
<tr><th>FEMA high-risk flood zone (SFHA)</th><td>New policies from April 1, 2023; renewals from July 1, 2023</td></tr>
<tr><th>Replacement cost $600,000+</th><td>January 1, 2024</td></tr>
<tr><th>Replacement cost $500,000+</th><td>January 1, 2025</td></tr>
<tr><th>Replacement cost $400,000+</th><td>January 1, 2026</td></tr>
<tr><th>All personal residential policies</th><td>January 1, 2027</td></tr>
</table>
<h2>The final phase: January 1, 2027</h2>
<p>This is the phase that reaches most Citizens customers. Starting with policies that renew on or after January 1, 2027, every Citizens personal residential policy needs flood coverage, whatever the home's value and whatever its flood zone. That includes homes in zone X that no lender ever asked to carry flood. The requirement is checked at renewal, so your deadline is your first renewal date on or after January 1, 2027, not January 1 itself.</p>
<h2>What to do now</h2>
<ol>
<li><strong>Find your renewal date</strong> on your Citizens declarations page or renewal notice.</li>
<li><strong>Count back at least 30 days.</strong> NFIP flood policies usually take 30 days to start. Private flood waiting periods vary and are sometimes shorter.</li>
<li><strong>Get NFIP and private flood quotes side by side.</strong> Private flood can be cheaper or offer higher limits, especially for elevated or newer homes.</li>
<li><strong>Send the flood declarations page to your agent</strong> so proof of flood is on file before the Citizens renewal.</li>
<li><strong>Check whether leaving Citizens is cheaper.</strong> A private homeowners policy plus flood can beat Citizens plus flood. See <a href="/blog/leaving-citizens-insurance-florida">leaving Citizens insurance</a>.</li>
</ol>
<h2>Timeline for a renewal in early 2027</h2>
<table class="facts">
<tr><th>Citizens renews January 15, 2027</th><td>Buy NFIP flood by about December 16, 2026 (or ask about a private policy with a shorter wait)</td></tr>
<tr><th>Citizens renews February 1, 2027</th><td>Buy flood by about January 1, 2027</td></tr>
<tr><th>Citizens renews March 1, 2027</th><td>Buy flood by about January 29, 2027</td></tr>
</table>
<p class="note">Dates are 30 days before renewal, the usual NFIP waiting period. Leave extra time for the quote and payment.</p>
<h2>Who the requirement covers</h2>
<ul class="checks">
<li><strong>Covered:</strong> Citizens personal residential policies, for example homeowners and dwelling (rental home) policies, on the phase-in schedule above. Condo unit owners should check their renewal notice, which states whether flood is required.</li>
<li><strong>Not this rule:</strong> commercial residential policies, such as a condo association's master policy, have their own rules.</li>
<li><strong>Proof:</strong> NFIP or a private flood policy both count, as long as it meets Citizens' standards. We confirm a private flood policy qualifies before you buy it.</li>
</ul>
<p>Your renewal notice from Citizens states whether flood is required on your policy. If you are not sure, send it to us and we will read it for you.</p>
<h2>What happens if you skip it</h2>
<p>Citizens can decline to renew a policy that is required to carry flood and does not. That can leave you scrambling for homeowners coverage in a hard market, and a lender that requires continuous insurance can force-place a far more expensive policy. Buying flood early is cheaper than any of those outcomes.</p>
<h2>Flood coverage for Citizens customers across Palm Beach County</h2>
<p>We quote NFIP and private flood for Citizens customers in West Palm Beach, <a href="/insurance-agency/boynton-beach">Boynton Beach</a>, <a href="/insurance-agency/lake-worth-beach">Lake Worth Beach</a>, <a href="/insurance-agency/palm-springs">Palm Springs</a>, <a href="/insurance-agency/greenacres">Greenacres</a>, <a href="/insurance-agency/riviera-beach">Riviera Beach</a>, <a href="/insurance-agency/boca-raton">Boca Raton</a> and <a href="/insurance-agency/delray-beach">Delray Beach</a>, and across <a href="/florida-insurance">Florida</a>. Floridian Policy Pros, {ADDRESS}. Call {PHONE}. Hablamos espa&ntilde;ol: <a href="/es/salir-de-citizens">salir de Citizens</a>.</p>
<p>Related: <a href="/flood-insurance">flood insurance in West Palm Beach</a>, <a href="/blog/florida-flood-zones">Florida flood zones explained</a> and the <a href="/blog/flood-insurance-west-palm-beach-guide">2026 flood insurance guide</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Source: Florida Statutes section 627.351(6) and Citizens Property Insurance Corporation flood requirement notices. Confirm your own deadline with your agent.</p>
""", faqs=CIT_FAQ, form="guide-citizens-flood", form_default="Citizens review", kicker="Insurance guide", article="2026-11-25",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/citizens-flood-insurance-requirement", "Citizens flood requirement")], sitemap_priority="0.8")

FOUR_FAQ = [
    ("What is a 4-point inspection?",
     "A 4-point inspection is a short report on the four systems Florida insurers worry about most in older homes: the roof, electrical, plumbing and HVAC. Each system's age, type and condition is documented with photos so the insurer can decide whether to write the policy."),
    ("When does a Florida home need a 4-point inspection?",
     "Most carriers ask for one on older homes, commonly around 30 years old or more, and some ask at 25 or 40 years. The trigger varies by carrier, which is one reason comparing carriers matters for older homes."),
    ("What fails a 4-point inspection?",
     "Common problems are a roof near the end of its life or with active leaks, Federal Pacific Stab-Lok or Zinsco panels, fuse boxes, knob-and-tube or ungrounded wiring, polybutylene supply pipes, active leaks, and a water heater or HVAC system that is not working. Some carriers accept a home after the item is fixed or updated."),
    ("Is a 4-point inspection the same as a wind mitigation inspection?",
     "No. A 4-point inspection tells the insurer whether it will write the home. A wind mitigation inspection documents hurricane-resistant features that earn discounts. Many inspectors do both in one visit."),
    ("How long is a 4-point inspection good for?",
     "Many carriers accept a 4-point report for about a year, but each carrier sets its own rule. Ask before you buy a new one."),
    ("How much does a 4-point inspection cost in Palm Beach County?",
     "Prices vary by inspector and home size. Many inspectors charge roughly $75 to $175 for a 4-point alone and less per report when it is bundled with a wind mitigation inspection. These are typical estimates, so get a quote from the inspector."),
    ("Who can sign a 4-point inspection in Florida?",
     "It depends on the form the carrier accepts. Most forms must be completed and signed by a Florida-licensed professional, such as a home inspector, general, building or residential contractor, engineer or architect. Ask us which form your carrier wants before you book."),
    ("Do condos need a 4-point inspection?",
     "Sometimes. Some carriers ask for one on older condo units, mainly to check the unit's electrical panel, plumbing and water heater. The building's roof is usually covered by the association's master policy."),
]
page("/blog/4-point-inspection-florida", "4-Point Inspection in Florida: What Fails and Why It Matters",
     "What a Florida 4-point inspection checks, what fails it and when insurers require one for older homes. Free quote: 561-777-0777.",
     "4-Point Inspections in Florida, Explained",
     "The report most Florida insurers want before they will cover an older home.",
     f"""
<p class="answer"><strong>The short answer:</strong> A 4-point inspection documents the age and condition of a home's roof, electrical, plumbing and HVAC. Florida insurers commonly require one for homes around 30 years old or older before they will write a policy. Problems like an old roof, a Federal Pacific or Zinsco panel or polybutylene pipes can limit your options, but carriers differ. Call {PHONE} and we'll find the carriers that accept your home.</p>
<h2>The four systems on the report</h2>
<table class="facts">
<tr><th>Roof</th><td>Material, age, remaining useful life, and any leaks or damage.</td></tr>
<tr><th>Electrical</th><td>Panel brand and capacity, wiring type, and any hazards such as double taps or exposed wiring.</td></tr>
<tr><th>Plumbing</th><td>Supply pipe material, water heater age and location, and any active leaks.</td></tr>
<tr><th>HVAC</th><td>System age and whether heating and cooling work.</td></tr>
</table>
<h2>Common reasons a home fails</h2>
<ul class="checks">
<li>A roof near the end of its life or with signs of leaks. See <a href="/blog/roof-age-home-insurance-florida">roof age and Florida home insurance</a>.</li>
<li>Federal Pacific Stab-Lok or Zinsco panels, fuse boxes, knob-and-tube or ungrounded wiring.</li>
<li>Polybutylene supply pipes or active plumbing leaks.</li>
<li>An HVAC system or water heater that is not working.</li>
</ul>
<h2>How to get through it</h2>
<ul class="checks">
<li>Get the 4-point and a wind mitigation inspection in the same visit. The wind report can earn discounts. <a href="/blog/wind-mitigation-inspection-florida">How wind mitigation works</a>.</li>
<li>Keep permits and receipts for roof, panel, plumbing and HVAC updates. Inspectors and carriers use them to confirm ages.</li>
<li>If an item fails, ask us which carriers accept the home as is and which accept it after a repair.</li>
</ul>
<h2>What carriers look for in each system</h2>
<table class="facts">
<tr><th>Roof</th><td>Remaining useful life and no active leaks. Shingle roofs often draw the most questions as they age. See <a href="/blog/roof-age-home-insurance-florida">how old a roof can be for insurance in Florida</a>.</td></tr>
<tr><th>Electrical</th><td>A breaker panel from an accepted brand with enough capacity, no fuses, and no hazards like double taps, open junctions or aluminum branch wiring without approved repairs.</td></tr>
<tr><th>Plumbing</th><td>Copper, CPVC or PEX supply lines are widely accepted. Polybutylene and older galvanized pipes often must be replaced first.</td></tr>
<tr><th>HVAC and water heater</th><td>Working systems in good condition. Very old water heaters, or ones without a drain pan where required, can raise questions.</td></tr>
</table>
<h2>What a 4-point inspection costs and how long it takes</h2>
<p>Many Palm Beach County inspectors charge roughly $75 to $175 for a 4-point alone and less per report when you add a wind mitigation inspection in the same visit. The visit usually takes under an hour, and most reports arrive within a day or two. These are typical estimates; prices vary by inspector and home size.</p>
<h2>Who can do a 4-point inspection</h2>
<p>Most 4-point forms must be completed and signed by a Florida-licensed professional, such as a home inspector, a general, building or residential contractor, an engineer or an architect. Many carriers accept the widely used Citizens 4-point form, while some use their own. Ask us which form your carrier accepts before you book, so you only pay once.</p>
<h2>Older homes in Palm Beach County</h2>
<p>Many neighborhoods in West Palm Beach, Lake Worth Beach, Lantana, Palm Springs and Boynton Beach were built from the 1950s through the 1980s, so 4-point inspections are routine here. If your home was updated, keep the permits for the roof, panel, re-pipe and HVAC. Updates with permits can move a home from "declined" to "accepted" with several carriers.</p>
<p>Related: <a href="/homeowners-insurance">homeowners insurance in West Palm Beach</a> and <a href="/blog/leaving-citizens-insurance-florida">leaving Citizens</a>.</p>
<p>Floridian Policy Pros, {ADDRESS}. Call {PHONE} and send us your 4-point report for a side-by-side quote.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Requirements and accepted report ages vary by insurer. This is general information, not a guarantee of coverage.</p>
""", faqs=FOUR_FAQ, form="guide-4-point", form_default="Homeowners", kicker="Insurance guide", article="2026-11-26",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/4-point-inspection-florida", "4-point inspection")], sitemap_priority="0.7")

HD_FAQ = [
    ("What is a hurricane deductible in Florida?",
     "A hurricane deductible is the amount you pay on a claim caused by a hurricane before your homeowners policy pays. In Florida it is usually a percentage of your dwelling coverage (Coverage A), most often 2%, 5% or 10%, though some policies offer a flat $500 option."),
    ("How do I calculate my hurricane deductible?",
     "Multiply your dwelling coverage by the percentage. For example, a home insured for $400,000 with a 2% hurricane deductible has an $8,000 hurricane deductible. At 5% it is $20,000."),
    ("When does the hurricane deductible apply?",
     "Under Florida law it applies to hurricane losses that occur from the time a hurricane watch or warning is issued for any part of Florida by the National Hurricane Center until 72 hours after the last watch or warning for Florida ends."),
    ("Do I pay a hurricane deductible for every storm?",
     "No. In Florida the hurricane deductible applies once per calendar year. If a second hurricane damages your home in the same year after you have met the hurricane deductible, the policy's other-perils deductible applies instead."),
    ("Should I choose a higher hurricane deductible to save money?",
     "A higher percentage lowers the premium, but you need to be able to pay that amount after a storm. We show you the premium at each option so you can weigh the savings against the out-of-pocket risk."),
]
page("/blog/hurricane-deductible-florida", "Florida Hurricane Deductible: How It Works (With Examples)",
     "How Florida hurricane deductibles work: 2%, 5% and 10% examples, when they apply and the once-a-year rule. Call 561-777-0777.",
     "Florida Hurricane Deductibles, Explained",
     "What you would actually pay after a storm, and how to choose the right percentage.",
     f"""
<p class="answer"><strong>The short answer:</strong> A Florida hurricane deductible is usually a percentage of your dwelling coverage, most often 2%, 5% or 10%. On a home insured for $400,000, a 2% deductible means you pay the first $8,000 of hurricane damage. It applies from the time a hurricane watch or warning is issued for Florida until 72 hours after it ends, and only once per calendar year. Call {PHONE} to compare premiums at each deductible.</p>
<h2>What you would pay</h2>
<table class="facts">
<tr><th>Dwelling coverage</th><td>2% / 5% / 10% hurricane deductible</td></tr>
<tr><th>$300,000</th><td>$6,000 / $15,000 / $30,000</td></tr>
<tr><th>$400,000</th><td>$8,000 / $20,000 / $40,000</td></tr>
<tr><th>$500,000</th><td>$10,000 / $25,000 / $50,000</td></tr>
</table>
<h2>Rules worth knowing</h2>
<ul class="checks">
<li>The hurricane deductible applies only to hurricane losses during the watch or warning window. Other damage uses your all other perils deductible.</li>
<li>It applies once per calendar year. A second hurricane that year falls under the other-perils deductible once the hurricane deductible is met.</li>
<li>Flood damage is not covered by homeowners insurance. Flood needs its own policy and deductible. <a href="/flood-insurance">Flood insurance in West Palm Beach</a>.</li>
<li>Wind mitigation credits can lower the wind portion of your premium at any deductible. <a href="/blog/wind-mitigation-inspection-florida">How wind mitigation works</a>.</li>
</ul>
<p>Related: <a href="/homeowners-insurance">homeowners insurance in West Palm Beach</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Source: Florida Statutes sections 627.701 and 627.4025. Deductible options vary by insurer; check your declarations page.</p>
""", faqs=HD_FAQ, form="guide-hurricane-deductible", form_default="Homeowners", kicker="Insurance guide", article="2026-11-26",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/hurricane-deductible-florida", "Hurricane deductible")], sitemap_priority="0.7")

LC_FAQ = [
    ("Can I leave Citizens Property Insurance for a private carrier?",
     "Yes. You can move to a private carrier at any time. Citizens refunds unearned premium when you cancel. Line up the new policy first so there is no gap in coverage."),
    ("What is the Citizens 20% rule?",
     "Under Florida law, a homeowner is not eligible for a Citizens policy if an authorized private insurer offers comparable coverage at a premium no more than 20% higher than the Citizens renewal premium. Citizens checks this through its clearinghouse at new business and renewal."),
    ("What is a Citizens takeout offer?",
     "A takeout offer is when a private insurer approved by the Florida Office of Insurance Regulation offers to take over Citizens policies. You receive a notice and can review the new insurer's coverage and price before your policy moves. Read the notice carefully, because the 20% rule can affect whether you can stay with Citizens."),
    ("Is Citizens cheaper than private insurance?",
     "Not always. Citizens premiums have risen, and Citizens policyholders must also carry flood insurance on the phased schedule. Compare Citizens plus flood against private homeowners options to see the full cost."),
    ("If I leave Citizens, do I still need flood insurance?",
     "The Citizens flood requirement applies only to Citizens policies. A private homeowners carrier may not require flood, but your mortgage lender will if the home is in a high-risk zone, and flood is still worth pricing in Palm Beach County because homeowners policies exclude it."),
    ("When should I start shopping my Citizens renewal?",
     "As soon as the renewal notice arrives. That leaves time to gather your roof year and inspection reports, compare private carriers and, if you add flood through the NFIP, get past the usual 30-day wait."),
    ("What documents do I need to leave Citizens?",
     "Your Citizens declarations page, the year the roof was replaced, a wind mitigation report and, for older homes, a 4-point inspection. If you already carry flood, send that declarations page too."),
]
page("/blog/leaving-citizens-insurance-florida", "Leaving Citizens Insurance: Takeouts and the 20% Rule",
     "How to leave Citizens Property Insurance, how takeout offers and the 20% rule work, and what to compare. Free review: 561-777-0777.",
     "Leaving Citizens Property Insurance",
     "Takeout offers, the 20% rule and how to switch without a gap in coverage.",
     f"""
<p class="answer"><strong>The short answer:</strong> You can leave Citizens Property Insurance for a private carrier at any time, and Citizens refunds the unearned premium. Florida's 20% rule also means that if a private insurer offers comparable coverage within 20% of your Citizens renewal premium, you may no longer be eligible to stay with Citizens. Have us compare private options before your renewal: call {PHONE}.</p>
<h2>How to switch without a gap</h2>
<ul class="checks">
<li>Send us your Citizens declarations page, your roof year and any wind mitigation or 4-point report.</li>
<li>We compare private carriers against your Citizens renewal, plus the flood policy Citizens requires.</li>
<li>Bind the new policy first, then cancel Citizens effective the same day. Citizens refunds the unearned premium.</li>
<li>Update your mortgage company with the new policy so escrow pays the right insurer.</li>
</ul>
<h2>Takeout offers and the 20% rule</h2>
<p>Private insurers approved by the Florida Office of Insurance Regulation can offer to take over Citizens policies. If you get a takeout notice, compare the coverage, deductibles and price line by line. Because of the 20% rule, a comparable private offer can affect whether you are eligible to renew with Citizens, so it pays to have an agent review the notice with you.</p>
<h2>Why Florida homeowners are leaving Citizens</h2>
<ul class="checks">
<li><strong>Rising renewals.</strong> Florida law sets a yearly limit on Citizens rate increases (a "glide path"), so Citizens renewals keep climbing toward full-risk rates year after year.</li>
<li><strong>The flood requirement.</strong> Every Citizens personal residential policy must carry flood coverage by January 1, 2027, which adds a second premium.</li>
<li><strong>The 20% rule and the clearinghouse.</strong> If a private insurer offers comparable coverage within 20% of your Citizens renewal, you may lose eligibility to stay.</li>
<li><strong>Private carriers are writing again.</strong> More private insurers are taking on Florida homes, so a comparable policy may now cost less than Citizens plus flood.</li>
</ul>
<h2>What to compare, line by line</h2>
<table class="facts">
<tr><th>Hurricane deductible</th><td>2%, 5% or 10% of the dwelling limit. Turn the percentage into dollars before you compare. <a href="/blog/hurricane-deductible-florida">Deductible examples</a>.</td></tr>
<tr><th>Roof coverage</th><td>Replacement cost or a roof payment schedule (actual cash value) on older roofs.</td></tr>
<tr><th>Dwelling limit</th><td>Should match what it costs to rebuild your home today, not the market value.</td></tr>
<tr><th>Water damage</th><td>Sublimits or exclusions for non-weather water and mold.</td></tr>
<tr><th>Screen enclosures and other structures</th><td>Many policies limit or exclude screen enclosures for hurricane loss.</td></tr>
<tr><th>Loss of use</th><td>How long and how much the policy pays if you cannot live in the home.</td></tr>
<tr><th>Total cost</th><td>Private homeowners (plus flood, if you want it) against Citizens plus the required flood policy.</td></tr>
</table>
<h2>Bring these documents</h2>
<ul class="checks">
<li>Citizens declarations page and renewal notice</li>
<li>Roof replacement year or permit</li>
<li>Wind mitigation report (<a href="/blog/wind-mitigation-inspection-florida">how it lowers your premium</a>)</li>
<li>4-point inspection for older homes (<a href="/blog/4-point-inspection-florida">what it checks</a>)</li>
<li>Flood declarations page, if you already carry flood</li>
</ul>
<p>Related: <a href="/blog/citizens-flood-insurance-requirement">the Citizens flood insurance requirement</a>, <a href="/blog/home-insurance-renewal-increase-florida">what to do when your renewal goes up</a>, <a href="/homeowners-insurance">homeowners insurance in West Palm Beach</a> and <a href="/flood-insurance">flood insurance quotes</a>. En español: <a href="/es/salir-de-citizens">cómo salir de Citizens</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Updated December 2026. Source: Florida Statutes section 627.351(6) and Citizens Property Insurance Corporation eligibility and clearinghouse rules. This is general information; eligibility depends on your policy and offers received.</p>
""", faqs=LC_FAQ, form="guide-leaving-citizens", form_default="Citizens review", kicker="Insurance guide", article="2026-11-26",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/leaving-citizens-insurance-florida", "Leaving Citizens")], sitemap_priority="0.8")

HI_FAQ = [
    ("Who is a good home insurance agent in West Palm Beach, FL 33406?",
     "Look for a licensed independent agency that shops many carriers, not a captive agent tied to one company. Floridian Policy Pros is an independent agency at 800 S Congress Ave, Suite B, West Palm Beach, FL 33406. We compare 30+ A-rated carriers for your home. Call 561-777-0777."),
    ("Why is home insurance so expensive in West Palm Beach?",
     "Hurricane and wind risk drive most of the price in Palm Beach County, along with roof age and type, the year the home was built, distance to the coast, claims history and the cost to rebuild. Reinsurance costs that carriers pay also feed into Florida premiums."),
    ("How can I lower my home insurance in West Palm Beach?",
     "Get a wind mitigation inspection so you receive the credits Florida law requires insurers to offer, review your hurricane deductible, bundle home and auto, keep your roof documented, and have an independent agent re-shop your policy before each renewal."),
    ("What documents do I need for a home insurance quote?",
     "Your current declarations page, the year your roof was replaced, and any wind mitigation or 4-point inspection report. If you are buying, the inspection report and the closing date are enough to start."),
    ("Can I get home insurance if my roof is old?",
     "Often, yes. Under Florida law, an insurer cannot refuse to write or renew a home solely because the roof is less than 15 years old, and roofs older than that may still qualify after an inspection shows remaining useful life. Options narrow as the roof ages, so shopping more carriers matters more."),
]
page("/blog/home-insurance-west-palm-beach", "Home Insurance in West Palm Beach (33406): Lower Your Rate",
     "How to find the right home insurance agent in West Palm Beach, what drives the price, and 6 ways to lower it. Free quote: 561-777-0777.",
     "Home Insurance in West Palm Beach: How to Lower Your Rate",
     "What drives the price in Palm Beach County, and what actually brings it down.",
     f"""
<p class="answer"><strong>The short answer:</strong> To get the best home insurance rate in West Palm Beach, work with a local independent agent who compares many carriers. Bring your declarations page, roof year and wind mitigation report so every discount applies. Floridian Policy Pros is an independent agency at 800 S Congress Ave, Suite B, West Palm Beach, FL 33406 (ZIP 33406). We shop 30+ A-rated carriers. Call {PHONE}.</p>
<h2>What drives home insurance prices in West Palm Beach</h2>
<ul class="checks">
<li><strong>Wind and hurricane risk.</strong> In Palm Beach County, the wind portion is usually the largest part of the premium.</li>
<li><strong>Roof age and type.</strong> Newer roofs and roofs with documented hurricane features price better and open more carriers.</li>
<li><strong>Year built.</strong> Homes built to the current Florida Building Code usually earn bigger wind credits. Older homes may need a 4-point inspection.</li>
<li><strong>Location.</strong> Distance to the coast and the flood zone affect both wind pricing and your flood options.</li>
<li><strong>Rebuild cost and claims history.</strong> Higher replacement cost and recent claims raise the price.</li>
</ul>
<h2>6 ways to lower your rate</h2>
<ol>
<li><strong>Get a wind mitigation inspection.</strong> Florida law requires insurers to offer credits for features like roof-to-wall straps, roof shape and opening protection. <a href="/blog/wind-mitigation-inspection-florida">How wind mitigation works</a>.</li>
<li><strong>Choose the right hurricane deductible.</strong> A 5% deductible costs less than 2%, but you carry more of a storm loss. <a href="/blog/hurricane-deductible-florida">Deductible examples</a>.</li>
<li><strong>Bundle home and auto.</strong> Many carriers discount the pair. We price both ways so you see which is cheaper.</li>
<li><strong>Document your roof.</strong> Keep the permit and replacement date handy. <a href="/blog/roof-age-home-insurance-florida">Roof age and Florida insurance</a>.</li>
<li><strong>Re-shop before every renewal.</strong> Florida carriers change appetite and pricing often. An independent agent can move you without a gap.</li>
<li><strong>Compare against Citizens.</strong> If you are with Citizens, a private carrier may now cost less. <a href="/blog/leaving-citizens-insurance-florida">Leaving Citizens</a>.</li>
</ol>
<h2>Do not forget flood</h2>
<p>Homeowners insurance does not cover flood. Low-risk-zone flood policies in Palm Beach County are often affordable, and Citizens policyholders must carry flood on a phased schedule. <a href="/flood-insurance">Flood insurance in West Palm Beach</a>.</p>
<p>Related: <a href="/homeowners-insurance">homeowners insurance in West Palm Beach</a> and <a href="/blog/4-point-inspection-florida">4-point inspections</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Sources: Florida Statutes sections 627.0629 (wind mitigation discounts) and 627.7011 (roof age). This is general information; rates and eligibility vary by insurer and property.</p>
""", faqs=HI_FAQ, form="guide-home-insurance-wpb", form_default="Homeowners", kicker="Insurance guide", article="2026-12-01",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/home-insurance-west-palm-beach", "Home insurance in West Palm Beach")], sitemap_priority="0.8")

CA_FAQ = [
    ("Who sells cheap car insurance in West Palm Beach?",
     "An independent agency can compare many auto insurers at once, which is usually the fastest way to find the lowest price for your driving record. Floridian Policy Pros at 800 S Congress Ave, Suite B, West Palm Beach, FL 33406 compares auto insurance from 30+ carriers. Call 561-777-0777."),
    ("What is the minimum car insurance required in Florida?",
     "Florida requires $10,000 of personal injury protection (PIP) and $10,000 of property damage liability (PDL) on registered vehicles. Bodily injury liability is not required for most drivers, but without it you can be personally sued if you injure someone. Most agents recommend bodily injury and uninsured motorist coverage."),
    ("Why is car insurance so expensive in Palm Beach County?",
     "South Florida has heavy traffic, a high rate of uninsured drivers, frequent claims and lawsuits, and higher repair costs. Your own price also depends on your driving record, age, vehicle, ZIP code, coverage limits and, with most carriers, your insurance score."),
    ("How can I lower my car insurance in Florida?",
     "Compare several carriers, bundle with home or renters insurance, raise your deductibles if you can afford them, ask about paid-in-full, safe-driver and telematics discounts, and, if you are 55 or older, complete a state-approved driver improvement course for the discount Florida law requires insurers to give."),
    ("Is the cheapest policy the best choice?",
     "Not always. A state-minimum policy has no bodily injury liability and no coverage for your own car. We show you the price of better limits next to the minimum so you can decide with real numbers."),
]
page("/blog/cheap-car-insurance-west-palm-beach", "Cheap Car Insurance in West Palm Beach: How to Pay Less",
     "Florida minimum auto coverage, why Palm Beach County rates are high, and 7 ways to pay less on car insurance. Free quote: 561-777-0777.",
     "Cheap Car Insurance in West Palm Beach",
     "Florida minimums, what drives the price, and 7 ways to pay less.",
     f"""
<p class="answer"><strong>The short answer:</strong> The fastest way to find cheap car insurance in West Palm Beach is to have an independent agent compare many carriers for your exact driver and vehicle. Then stack the discounts you qualify for. Florida's legal minimum is $10,000 PIP and $10,000 property damage liability. Floridian Policy Pros, 800 S Congress Ave, Suite B, West Palm Beach, FL 33406, compares 30+ carriers. Call {PHONE}.</p>
<h2>Florida minimum coverage</h2>
<ul class="checks">
<li><strong>Personal injury protection (PIP):</strong> $10,000 required. Pays part of your own medical bills after a crash, no matter who caused it.</li>
<li><strong>Property damage liability (PDL):</strong> $10,000 required. Pays for damage you cause to someone else's property.</li>
<li><strong>Not required, but recommended:</strong> bodily injury liability, uninsured motorist, and collision and comprehensive for your own car.</li>
</ul>
<h2>7 ways to pay less</h2>
<ol>
<li><strong>Compare several carriers.</strong> Prices for the same driver can vary widely between insurers. That is the main reason to use an independent agent.</li>
<li><strong>Bundle</strong> auto with home, condo or renters insurance.</li>
<li><strong>Raise your deductibles</strong> on collision and comprehensive if you can cover them from savings.</li>
<li><strong>Pay in full</strong> or set up automatic payments if the carrier discounts them.</li>
<li><strong>Ask about telematics.</strong> Safe-driving apps can lower the price for careful drivers.</li>
<li><strong>Take a driver improvement course if you are 55 or older.</strong> Florida law requires insurers to give a discount for completing a state-approved course.</li>
<li><strong>Keep a clean record and continuous coverage.</strong> A lapse in coverage usually raises the next price.</li>
</ol>
<p>Related: <a href="/auto-insurance">auto insurance in West Palm Beach</a> and <a href="/homeowners-insurance">bundling with homeowners insurance</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Sources: Florida Statutes sections 627.736 and 324.022 (PIP and property damage minimums) and 627.0652 (driver improvement course discount). This is general information; discounts and eligibility vary by insurer.</p>
""", faqs=CA_FAQ, form="guide-cheap-auto-wpb", form_default="Auto", kicker="Insurance guide", article="2026-12-01",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/cheap-car-insurance-west-palm-beach", "Cheap car insurance")], sitemap_priority="0.8")

HC_FAQ = [
    ("When should I review my home insurance before hurricane season?",
     "Review it before June 1. Insurers can stop writing or changing policies once a named storm threatens Florida, so changes made after a watch is issued may not take effect until the storm passes."),
    ("Does homeowners insurance cover flood damage from a hurricane?",
     "No. Standard homeowners policies exclude flood, including storm surge. You need a separate flood policy, and NFIP policies usually have a 30-day waiting period before coverage starts."),
    ("What should I photograph before a hurricane?",
     "Walk through every room and record the roof, exterior walls, windows, appliances, electronics, furniture and the inside of closets. Keep the video and your policy documents in cloud storage so you can reach them after the storm."),
    ("What do I do first after hurricane damage?",
     "Make sure everyone is safe, photograph the damage before cleanup, make temporary repairs to prevent more damage and keep the receipts, then report the claim to your insurer as soon as possible. Florida law generally requires a new hurricane claim to be filed within one year of the date of loss."),
]
page("/blog/hurricane-insurance-checklist-florida", "Hurricane Insurance Checklist for Florida Homeowners (Free)",
     "A free hurricane insurance checklist for Florida homeowners and HOAs: what to check before June 1, what to document, and what to do after a storm. Call 561-777-0777.",
     "Hurricane Insurance Checklist for Florida Homeowners",
     "What to check before the season, what to document, and what to do after a storm. Free to share with your HOA or condo association.",
     f"""
<p class="answer"><strong>The short answer:</strong> Before hurricane season, confirm your dwelling limit covers today's rebuild cost, know your hurricane deductible in dollars, buy flood insurance at least 30 days ahead, and record a video of your home and belongings. After a storm, photograph damage before cleanup, prevent further damage, keep receipts and report the claim quickly. Want a free policy review before June 1? Call {PHONE}.</p>
<h2>Before June 1: check your policy</h2>
<ul class="checks">
<li><strong>Dwelling limit.</strong> Make sure it matches what it would cost to rebuild today, not what you paid for the home.</li>
<li><strong>Hurricane deductible in dollars.</strong> A 2% deductible on a $400,000 home is $8,000. <a href="/blog/hurricane-deductible-florida">Deductible examples</a>.</li>
<li><strong>Flood coverage.</strong> Homeowners insurance does not cover flood or storm surge. NFIP flood policies usually take 30 days to start. <a href="/flood-insurance">Flood insurance in West Palm Beach</a>.</li>
<li><strong>Additional living expenses.</strong> Check how much your policy pays for a hotel or rental if you can't live at home.</li>
<li><strong>Wind mitigation report.</strong> A current report can lower your premium and documents your roof and openings. <a href="/blog/wind-mitigation-inspection-florida">How wind mitigation works</a>.</li>
<li><strong>Roof age.</strong> Know your roof's age and keep the permit. <a href="/blog/roof-age-home-insurance-florida">Roof age and Florida insurance</a>.</li>
</ul>
<h2>Document your home</h2>
<ul class="checks">
<li>Record a slow video of every room, the roof, the exterior and the inside of closets.</li>
<li>Save your declarations page, policy number and your insurer's claims phone number in cloud storage.</li>
<li>Keep receipts for major purchases, appliances and electronics.</li>
</ul>
<h2>After the storm</h2>
<ul class="checks">
<li>Stay safe first. Do not walk through standing water or near downed lines.</li>
<li>Photograph and video all damage before you clean up or throw anything away.</li>
<li>Make temporary repairs, such as tarping the roof or boarding windows, to prevent more damage. Keep every receipt.</li>
<li>Report the claim to your insurer as soon as you can, and write down your claim number and adjuster's name.</li>
<li>Be careful with door-to-door contractors. Check licenses at the Florida DBPR website before you sign anything.</li>
</ul>
<h2>For HOAs and condo associations</h2>
<p>You are welcome to share this checklist with your residents, in your newsletter or on your website, with a link to this page. Need it in Spanish? Use our <a href="/es/lista-seguro-huracan">Spanish version</a>. We can also do a short Q&amp;A on hurricane insurance for your board or residents, in English or Spanish, at no cost. Call {PHONE}.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Source: Florida Statutes section 627.70132 (claim deadlines) and FEMA NFIP waiting-period rules. Coverage depends on your policy; check your declarations page.</p>
""", faqs=HC_FAQ, form="guide-hurricane-checklist", form_default="Homeowners", kicker="Insurance guide", article="2026-12-01",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/hurricane-insurance-checklist-florida", "Hurricane insurance checklist")], sitemap_priority="0.7")

page("/es/lista-seguro-huracan", "Lista de seguro para huracanes en Florida (gratis)",
     "Lista gratis de seguro para huracanes para dueños de casa y asociaciones en Florida: qué revisar antes del 1 de junio y qué hacer después de una tormenta. Llame al 561-777-0777.",
     "Lista de seguro para huracanes en Florida",
     "Qué revisar antes de la temporada, qué documentar y qué hacer después de una tormenta. Puede compartirla con su asociación.",
     f"""
<p class="answer"><strong>En resumen:</strong> Antes de la temporada de huracanes, confirme que su cobertura de vivienda alcanza para reconstruir hoy, conozca su deducible de huracán en dólares, compre seguro de inundación con al menos 30 días de anticipación y grabe un video de su casa y sus pertenencias. Después de una tormenta, tome fotos antes de limpiar, evite más daños, guarde los recibos y reporte el reclamo pronto. ¿Quiere una revisión gratis de su póliza? Llame al {PHONE}.</p>
<h2>Antes del 1 de junio: revise su póliza</h2>
<ul class="checks">
<li><strong>Cobertura de vivienda.</strong> Debe alcanzar para reconstruir hoy, no lo que pagó por la casa.</li>
<li><strong>Deducible de huracán en dólares.</strong> Un deducible de 2% en una casa de $400,000 son $8,000.</li>
<li><strong>Seguro de inundación.</strong> El seguro de casa no cubre inundación ni marejada. Las pólizas del NFIP normalmente empiezan 30 días después. <a href="/es/seguro-de-inundacion">Seguro de inundación</a>.</li>
<li><strong>Gastos de vivienda adicionales.</strong> Revise cuánto paga su póliza por hotel o alquiler si no puede vivir en su casa.</li>
<li><strong>Inspección de mitigación de viento.</strong> Un reporte vigente puede bajar su prima.</li>
</ul>
<h2>Documente su casa</h2>
<ul class="checks">
<li>Grabe un video lento de cada cuarto, el techo, el exterior y el interior de los clósets.</li>
<li>Guarde su página de declaraciones, número de póliza y el teléfono de reclamos en la nube.</li>
</ul>
<h2>Después de la tormenta</h2>
<ul class="checks">
<li>Primero su seguridad. No camine por agua estancada ni cerca de cables caídos.</li>
<li>Tome fotos y video de todo el daño antes de limpiar.</li>
<li>Haga reparaciones temporales para evitar más daño y guarde los recibos.</li>
<li>Reporte el reclamo lo antes posible y anote el número de reclamo y el nombre del ajustador.</li>
<li>Verifique la licencia de cualquier contratista en el sitio del DBPR de Florida antes de firmar.</li>
</ul>
<p>Las asociaciones de propietarios y de condominios pueden compartir esta lista con un enlace a esta página. <a href="/blog/hurricane-insurance-checklist-florida">English version</a>. Se habla español: {PHONE}.</p>
<p class="note">Escrito por Carlos Sevilla, agente de seguros con licencia en Florida, Floridian Policy Pros. La cobertura depende de su póliza.</p>
""", form="es-huracan", form_default="Homeowners", lang="es", kicker="Guía de seguros",
     crumbs=[("/seguro-en-espanol", "Inicio"), ("/es/lista-seguro-huracan", "Lista para huracanes")])

CO_FAQ = [
    ("What condo insurance do I need in Florida?",
     "Most Florida condo owners need an HO-6 policy. It covers the parts of the unit the association's master policy does not, usually interior walls, floors, cabinets and fixtures, plus your belongings, personal liability, loss of use and loss assessment. Your condo documents decide exactly where the master policy stops."),
    ("Does Florida law require condo owners to carry insurance?",
     "Florida's condominium law, Florida Statutes section 718.111(11), splits responsibility between the association and the unit owner, and many associations require owners to carry an HO-6 in their documents. Your lender will also require one if you have a mortgage. Check your declaration of condominium and ask your association what it requires."),
    ("What is loss assessment coverage?",
     "Loss assessment pays your share when the association charges every owner after a covered loss, for example when a hurricane deductible on the master policy is split among the units. With Florida's post-Surfside reserve and inspection rules raising assessments, many owners choose a higher limit than the minimum."),
    ("Does an HO-6 cover flood?",
     "No. Flood is a separate policy. The association's master flood policy, if it has one, covers the building, not your interior finishes or belongings. A condo unit flood policy is often affordable and fills that gap."),
    ("What documents do you need for a condo quote?",
     "Your current declarations page if you have one, the building's year built and number of stories, and the section of your condo documents that describes what the master policy covers. If the association has a wind mitigation report for the building, send that too."),
]
page("/blog/condo-insurance-florida", "Florida Condo Insurance (HO-6): What You Need in 2026",
     "What an HO-6 covers in Florida, how it fits the master policy, loss assessment and flood. Licensed agent explains. Call 561-777-0777.",
     "Florida Condo Insurance (HO-6) Explained",
     "Where the master policy stops, what your HO-6 has to pick up, and the coverage owners miss.",
     f"""
<p class="answer"><strong>The short answer:</strong> A Florida condo owner usually needs an HO-6 policy that covers the inside of the unit (walls in, floors, cabinets and fixtures), personal property, liability, loss of use and loss assessment. The association's master policy covers the building, and your condo documents set the line between the two. Flood is separate for both. Floridian Policy Pros quotes HO-6 and condo flood statewide: call {PHONE}.</p>
<h2>Master policy vs. your HO-6</h2>
<ul class="checks">
<li><strong>Master policy (association):</strong> the building structure, common areas and, depending on your documents, some original fixtures.</li>
<li><strong>Your HO-6:</strong> interior finishes and improvements, your belongings, personal liability, additional living expenses after a covered loss, and loss assessment.</li>
<li><strong>The gray area:</strong> items like cabinets, flooring and water heaters. Read the insurance section of your declaration of condominium, or send it to us and we will match the coverage to it.</li>
</ul>
<h2>Coverage Florida condo owners miss</h2>
<ol>
<li><strong>Loss assessment.</strong> If the master policy has a large hurricane deductible, the association can split it among owners. A higher loss assessment limit pays your share.</li>
<li><strong>Water damage.</strong> Leaks from your unit into a neighbor's are a common Florida claim. Check your liability limit and any water-damage limits on the policy.</li>
<li><strong>Loss of use.</strong> If the building is closed after a storm, this pays for somewhere to stay.</li>
<li><strong>Flood.</strong> A condo unit flood policy covers your interior and contents, which the association's flood policy does not. <a href="/blog/florida-flood-zones">How Florida flood zones work</a>.</li>
</ol>
<h2>Why assessments are rising</h2>
<p>After the 2021 Surfside collapse, Florida added milestone structural inspections and structural integrity reserve studies for many condo buildings. Some associations have raised dues or levied special assessments to fund repairs and reserves. Insurance does not pay for planned repairs or reserves, but loss assessment coverage can help when an assessment follows a covered loss.</p>
<p>Related: <a href="/homeowners-insurance">homeowners and condo insurance</a>, <a href="/blog/hurricane-deductible-florida">how hurricane deductibles work</a> and <a href="/florida-insurance">insurance across Florida</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Source: Florida Statutes chapter 718 (Condominium Act), including section 718.111(11). This is general information; your condo documents and policy control.</p>
""", faqs=CO_FAQ, form="guide-condo-florida", form_default="Condo or renters", kicker="Insurance guide", article="2026-12-05",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/condo-insurance-florida", "Florida condo insurance")], sitemap_priority="0.8")

FZ_FAQ = [
    ("How do I find my flood zone in Florida?",
     "Look up your address on FEMA's Flood Map Service Center (msc.fema.gov) or your county's flood map viewer. The map shows your zone, such as X, A, AE or VE. Send us your address and we will look it up and quote flood at the same time."),
    ("Do I need flood insurance in zone X?",
     "It is not required by federal lenders in zone X, but it is still recommended. A large share of flood claims come from outside high-risk zones, and zone X policies are often among the least expensive. Citizens policyholders must carry flood regardless of zone under Florida's phased requirement."),
    ("Is there a waiting period for flood insurance in Florida?",
     "NFIP policies generally have a 30-day waiting period before coverage starts, with exceptions such as a policy required for a new loan. Private flood waiting periods vary by carrier and can be shorter. Do not wait for a storm in the forecast to buy flood."),
    ("What is the difference between zone A, AE and VE?",
     "A and AE are high-risk areas with about a 1% chance of flooding each year; AE has a set base flood elevation. VE is a coastal high-risk area that also faces storm-surge wave action. Federally backed mortgages require flood insurance in these zones."),
    ("Is private flood insurance cheaper than NFIP?",
     "Sometimes. Private flood can cost less or offer higher limits, especially for elevated or newer homes, while the NFIP can be better for some older or higher-risk homes. We quote both side by side."),
    ("What is flood zone A in Florida?",
     "Zone A is a high-risk flood area with about a 1% chance of flooding in any year, mapped with approximate methods, so FEMA has not set a base flood elevation there. Lenders with federally backed loans require flood insurance in zone A. An elevation certificate can help price the policy because there is no published elevation to compare against."),
    ("Can I get my home removed from a flood zone?",
     "Sometimes. If a surveyor shows your home sits at or above the base flood elevation, you can apply to FEMA for a Letter of Map Amendment (LOMA). If FEMA approves it, the building is removed from the high-risk area and the lender may drop the flood requirement. Many owners keep flood coverage anyway because it costs less outside high-risk zones."),
    ("What is the difference between shaded and unshaded zone X?",
     "Shaded zone X is a moderate-risk area, roughly a 0.2% annual chance flood area or a 1% area with shallow depths. Unshaded zone X is minimal risk. Neither is required by federally backed lenders, and both usually get the lowest flood prices."),
    ("How much can NFIP flood rates go up each year?",
     "For most policies, federal law limits annual NFIP premium increases to 18% for the same property, so homes moving toward a higher Risk Rating 2.0 price get there gradually. Private flood carriers are not on that schedule, which is one reason we compare both each renewal."),
]
page("/blog/florida-flood-zones", "Florida Flood Zones Explained: What Zone A, AE, X Mean",
     "What flood zone A, AE, VE and X mean in Florida, when flood is required, how to look up your zone and how a LOMA works. Call 561-777-0777.",
     "Florida Flood Zones Explained",
     "What your FEMA zone means, when lenders and Citizens require flood, and how to pay less.",
     f"""
<p class="answer"><strong>The short answer:</strong> Your FEMA flood zone shows how likely your property is to flood. Zones A, AE and VE are high-risk, and federally backed mortgages there require flood insurance. Zone X is moderate or low risk, flood is not required by those lenders, and it is often inexpensive. Florida homeowners with Citizens must carry flood no matter the zone. Floridian Policy Pros quotes NFIP and private flood statewide: call {PHONE}.</p>
<h2>What each zone means</h2>
<ul class="checks">
<li><strong>Zone X (shaded or unshaded):</strong> moderate to low risk. Not required by federally backed lenders, but floods still happen here, especially from heavy rain.</li>
<li><strong>Zone A and AE:</strong> high risk, about a 1% chance of flooding each year. AE includes a base flood elevation that affects price.</li>
<li><strong>Zone VE:</strong> coastal high risk with storm-surge waves. Usually the highest flood prices.</li>
</ul>
<h2>Florida flood zones at a glance</h2>
<table class="facts">
<thead><tr><th>Zone</th><th>Risk</th><th>Base flood elevation</th><th>Flood required by federally backed lenders?</th></tr></thead>
<tbody>
<tr><td>A</td><td>High, about 1% per year</td><td>Not set (approximate study)</td><td>Yes</td></tr>
<tr><td>AE</td><td>High, about 1% per year</td><td>Set on the map</td><td>Yes</td></tr>
<tr><td>AH</td><td>High, shallow ponding (1 to 3 feet)</td><td>Set on the map</td><td>Yes</td></tr>
<tr><td>AO</td><td>High, shallow sheet flow (1 to 3 feet)</td><td>Flood depth given instead</td><td>Yes</td></tr>
<tr><td>VE</td><td>High, coastal storm-surge waves</td><td>Set on the map</td><td>Yes</td></tr>
<tr><td>X (shaded)</td><td>Moderate</td><td>None</td><td>No</td></tr>
<tr><td>X (unshaded)</td><td>Minimal</td><td>None</td><td>No</td></tr>
<tr><td>D</td><td>Not studied</td><td>None</td><td>Lender decides</td></tr>
</tbody>
</table>
<h2>What is flood zone A in Florida?</h2>
<p>Zone A is a special flood hazard area: land with about a 1% chance of flooding in any year, which works out to roughly a 1 in 4 chance over a 30-year mortgage. FEMA mapped it with approximate methods, so there is no base flood elevation on the map. That matters for price, because the insurer cannot compare your floor height to a published number. An elevation certificate from a licensed surveyor fills that gap and can lower the NFIP or private flood price for a home that sits high on its lot.</p>
<h2>What is flood zone AE?</h2>
<p>Zone AE is the most common high-risk zone in South Florida. It has the same 1% annual risk as zone A, but FEMA has set a base flood elevation (BFE), the height floodwater is expected to reach in that 1% flood. The higher your lowest floor sits above the BFE, the lower the risk and usually the price. Homes built below the BFE before the community's first flood map, often called pre-FIRM homes, tend to see the biggest prices.</p>
<h2>What are zones AH, AO and VE?</h2>
<ul class="checks">
<li><strong>AH:</strong> shallow flooding where water ponds 1 to 3 feet deep, common in flat inland areas. A BFE is set.</li>
<li><strong>AO:</strong> shallow sheet flow on sloping ground, with a flood depth shown instead of an elevation.</li>
<li><strong>VE:</strong> coastal areas where storm-surge waves of 3 feet or more are expected. Building rules are stricter and flood is usually priced highest. Most VE property in Palm Beach County is on or near the barrier islands and the Intracoastal.</li>
</ul>
<h2>Shaded vs. unshaded zone X</h2>
<p>Zone X is outside the high-risk area. Shaded X (older maps called it zone B) is moderate risk, about a 0.2% annual chance flood area. Unshaded X (older zone C) is minimal risk. Federally backed lenders do not require flood in either, but heavy rain, clogged drainage and storm surge do not follow map lines, and a zone X policy is often one of the cheapest coverages you can buy. Citizens policyholders need flood here too.</p>
<h2>How to look up your zone</h2>
<ol>
<li>Go to FEMA's Flood Map Service Center at msc.fema.gov and search your address. The flood map panel shows your zone and, where set, the BFE.</li>
<li>Or use your county's flood map viewer, which may show newer preliminary maps. In Palm Beach County, also check the county's Know Your Zone page for your hurricane evacuation zone, which is a different map.</li>
<li>Or send us your address and we will look it up and quote at the same time.</li>
</ol>
<h2>Can you get out of a flood zone?</h2>
<p>If your home is mapped in a high-risk zone but actually sits at or above the base flood elevation, a surveyor's elevation data can support a Letter of Map Amendment (LOMA) from FEMA. If approved, the building is officially removed from the special flood hazard area, and your lender may drop the mandatory flood requirement. FEMA does not charge to review a LOMA request for a single home, but you pay for the survey. Fill-based changes go through a separate process (LOMR-F). Either way, keeping a lower-cost flood policy is usually still smart.</p>
<h2>Zone is not the whole price</h2>
<p>Since FEMA's Risk Rating 2.0, NFIP prices use property-specific factors like distance to water, elevation, flood frequency and rebuilding cost, not just the zone. That is why two homes on the same street can pay different amounts. For most policies, annual NFIP increases are capped at 18% for the same property, so a home headed to a higher price gets there over several years. Communities in FEMA's Community Rating System earn NFIP discounts for local floodplain work, and many Palm Beach County communities take part. An elevation certificate can still help, especially for older homes in A and AE zones, and private flood carriers price elevation their own way. That is why we quote both.</p>
<h2>What to send for a flood quote</h2>
<ul class="checks">
<li>The property address and year built.</li>
<li>An elevation certificate if you have one (the seller, the builder or the county may have it on file).</li>
<li>Your current flood declarations page, if any, so we can compare price and check if the policy can be transferred.</li>
<li>Whether the home is your primary residence and how much contents coverage you want.</li>
</ul>
<p>Related: <a href="/flood-insurance">Florida flood insurance quotes</a>, <a href="/blog/citizens-flood-insurance-requirement">the Citizens flood requirement</a>, the <a href="/blog/flood-insurance-west-palm-beach-guide">West Palm Beach flood guide</a>, <a href="/blog/buying-a-home-palm-beach-county-insurance-checklist">buying a home in Palm Beach County</a> and <a href="/blog/palm-beach-county-hurricane-flood-insurance-guide">the Palm Beach County hurricane and flood guide</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Sources: FEMA Flood Map Service Center, FEMA flood zone definitions, Letter of Map Amendment guidance and National Flood Insurance Program guidance; Florida Statutes section 627.351(6) for Citizens. This is general information; zones and prices vary by property.</p>
""", faqs=FZ_FAQ, form="guide-flood-zones", form_default="Flood", kicker="Insurance guide", article="2026-12-05",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/florida-flood-zones", "Florida flood zones")], sitemap_priority="0.8")

EXF_FAQ = [
    ("What is excess flood insurance?",
     "Excess flood insurance is a separate policy that pays after your primary flood policy reaches its limit. An NFIP policy on a home tops out at $250,000 for the building and $100,000 for contents, so owners of homes that cost more to rebuild add an excess layer on top to cover the difference."),
    ("Do I need an NFIP policy to buy excess flood?",
     "Usually you need some primary flood policy in force, either NFIP or private, because the excess policy is written to sit on top of it. Some private flood carriers instead offer one primary policy with higher limits, which can replace the two-policy setup. We price both ways."),
    ("Does excess flood cover additional living expenses?",
     "Often, and that is one of its best features. NFIP policies do not pay for a hotel or rent while your home is repaired. Many excess and private flood policies add loss of use or additional living expense coverage, but limits and terms vary, so check the form before you buy."),
    ("How much does excess flood insurance cost in Florida?",
     "It depends on the home's location, elevation, flood zone, rebuilding cost and the limit you add. Excess layers are often priced lower per dollar of coverage than the primary policy because they only pay after the first layer is used up. Send us your current flood declarations page and we will quote it."),
    ("Is there a waiting period for excess flood?",
     "It varies by carrier. NFIP primary policies usually take 30 days to start; private and excess flood waiting periods can be shorter or longer. Do not wait for a storm in the forecast, because many carriers stop binding new flood coverage once a storm is named."),
]
page("/blog/excess-flood-insurance-florida", "Excess Flood Insurance in Florida: Coverage Above NFIP",
     "NFIP flood stops at $250,000 for a home. How excess and high-limit private flood fill the gap, what they cover and what it takes to quote. Call 561-777-0777.",
     "Excess Flood Insurance in Florida",
     "When the NFIP limit is not enough: how to insure the full rebuilding cost of a Florida home against flood.",
     f"""
<p class="answer"><strong>The short answer:</strong> An NFIP flood policy covers a home up to $250,000 for the building and $100,000 for contents. If your home would cost more than that to rebuild, the difference is uninsured unless you add excess flood insurance on top, or replace the NFIP policy with a private flood policy that offers higher limits. Floridian Policy Pros quotes NFIP, private and excess flood side by side for homes across Florida: call {PHONE}.</p>
<h2>Who needs excess flood</h2>
<ul class="checks">
<li><strong>Homes that cost more than $250,000 to rebuild.</strong> In Palm Beach County, most single-family homes cost more than that to rebuild at today's construction prices, even when the market value seems modest.</li>
<li><strong>Owners with more than $100,000 of belongings.</strong> Furniture, electronics, clothing and appliances add up fast.</li>
<li><strong>Homes near the water.</strong> Coastal and Intracoastal homes, and homes in AE and VE zones, face the largest potential flood losses.</li>
<li><strong>Anyone who could not pay to move out for months.</strong> NFIP does not pay additional living expenses; many excess and private policies do.</li>
</ul>
<h2>NFIP vs. private flood vs. excess flood</h2>
<table class="facts">
<thead><tr><th>Feature</th><th>NFIP</th><th>Private primary flood</th><th>Excess flood (on top of primary)</th></tr></thead>
<tbody>
<tr><td>Building limit</td><td>Up to $250,000</td><td>Often higher, set by the carrier</td><td>Adds a layer above the primary limit</td></tr>
<tr><td>Contents limit</td><td>Up to $100,000</td><td>Often higher</td><td>Can add contents above the primary</td></tr>
<tr><td>Additional living expenses</td><td>Not covered</td><td>Often available</td><td>Often available</td></tr>
<tr><td>Waiting period</td><td>Usually 30 days</td><td>Varies by carrier</td><td>Varies by carrier</td></tr>
<tr><td>Price changes</td><td>Annual increases capped for most policies</td><td>Set by carrier at renewal</td><td>Set by carrier at renewal</td></tr>
</tbody>
</table>
<h2>How NFIP pays a claim, and why the gap matters</h2>
<p>For a single-family primary residence insured to at least 80% of its replacement cost (or to the $250,000 maximum), the NFIP pays building losses at replacement cost, up to the limit. Contents are paid at actual cash value, which subtracts depreciation. If a flood causes $450,000 of damage to a home insured for $250,000, the owner pays the other $200,000 unless an excess layer or a higher-limit private policy is in place.</p>
<h2>What to check before you buy</h2>
<ol>
<li><strong>The rebuilding cost.</strong> Use the dwelling limit on your homeowners policy as a starting point, not the sale price or tax value.</li>
<li><strong>How the excess policy follows the primary.</strong> Some excess forms pay only after the primary pays in full; read how deductibles and exclusions carry over.</li>
<li><strong>Loss of use.</strong> Look for additional living expense coverage and its limit.</li>
<li><strong>Basements and below-grade areas.</strong> Flood policies limit what they pay below the lowest elevated floor.</li>
<li><strong>The renewal outlook.</strong> Ask whether the carrier is committed to the Florida flood market.</li>
</ol>
<h2>What we need for a quote</h2>
<ul class="checks">
<li>Property address, year built and construction type</li>
<li>Your current homeowners and flood declarations pages</li>
<li>An elevation certificate, if you have one</li>
<li>The building and contents limits you want in total</li>
</ul>
<p>Related: <a href="/flood-insurance">flood insurance in West Palm Beach</a>, <a href="/blog/florida-flood-zones">Florida flood zones explained</a>, <a href="/blog/high-value-home-insurance-palm-beach">high-value home insurance in Palm Beach County</a> and <a href="/blog/citizens-flood-insurance-requirement">the Citizens flood requirement</a>.</p>
<p>Floridian Policy Pros, {ADDRESS}. Call {PHONE}.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Sources: FEMA National Flood Insurance Program coverage limits and claims guidance. General information only; terms vary by carrier and policy.</p>
""", faqs=EXF_FAQ, form="guide-excess-flood", form_default="Flood", kicker="Insurance guide", article="2026-12-15",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/excess-flood-insurance-florida", "Excess flood insurance")], sitemap_priority="0.8")

HV_FAQ = [
    ("What counts as a high-value home for insurance in Florida?",
     "There is no single cutoff, but carriers that specialize in larger homes usually start around $750,000 to $1 million of rebuilding cost. Citizens generally will not insure homes above its replacement-cost cap, which is $700,000 in most of Florida and $1 million in Miami-Dade and Monroe counties, so owners of larger homes need a private carrier."),
    ("What does a high-value homeowners policy add?",
     "Common features include extended or guaranteed replacement cost, an option to take a cash settlement instead of rebuilding, higher liability limits, broader coverage for jewelry, art and collections, and claims handling built for custom homes. Features differ by carrier, so compare the forms, not just the price."),
    ("How do I lower the premium on a large Florida home?",
     "A current wind mitigation report, impact-rated windows and doors, a newer roof, a monitored alarm, a whole-home generator and water-leak detection can all reduce the price with many carriers. A higher hurricane deductible lowers premium too, but make sure you can afford it in dollars."),
    ("Do I need an umbrella policy with a high-value home?",
     "Most owners of high-value homes should have one. An umbrella adds liability coverage above your home, auto and boat policies, and it is usually inexpensive compared with the protection it adds. Many high-value carriers require minimum underlying limits."),
]
page("/blog/high-value-home-insurance-palm-beach", "High-Value Home Insurance in Palm Beach County",
     "Insuring a $1M+ home in Palm Beach County: rebuild cost, hurricane deductibles, excess flood, valuables and umbrella. Compare carriers. Call 561-777-0777.",
     "High-Value Home Insurance in Palm Beach County",
     "What owners of larger homes in Palm Beach, Jupiter, Boca Raton and Wellington should look for, and how to compare carriers.",
     f"""
<p class="answer"><strong>The short answer:</strong> Homes that cost more than about $750,000 to $1 million to rebuild are usually best insured with a carrier that specializes in high-value homes. Look for extended or guaranteed replacement cost, a hurricane deductible you can afford in dollars, excess flood above the NFIP limit, scheduled coverage for jewelry and art, and an umbrella. Citizens generally caps eligibility at $700,000 of replacement cost in most counties. Floridian Policy Pros compares 30+ A-rated carriers: call {PHONE}.</p>
<h2>Coverage checklist for larger homes</h2>
<table class="facts">
<thead><tr><th>Coverage</th><th>What to look for</th></tr></thead>
<tbody>
<tr><td>Dwelling</td><td>Limit based on a current rebuilding estimate for custom finishes, plus extended or guaranteed replacement cost.</td></tr>
<tr><td>Hurricane deductible</td><td>2%, 5% or 10% of dwelling coverage. On a $2 million home, 2% is $40,000. <a href="/blog/hurricane-deductible-florida">How it works</a>.</td></tr>
<tr><td>Flood</td><td>NFIP stops at $250,000; add <a href="/blog/excess-flood-insurance-florida">excess or high-limit private flood</a>.</td></tr>
<tr><td>Valuables</td><td>Schedule jewelry, watches, art and collections for agreed value and broader perils.</td></tr>
<tr><td>Liability</td><td>Higher home limits plus an umbrella over home, auto and boat.</td></tr>
<tr><td>Loss of use</td><td>Enough to rent a comparable home for many months after a major storm.</td></tr>
<tr><td>Ordinance or law</td><td>Pays to bring a rebuilt home up to current Florida Building Code.</td></tr>
</tbody>
</table>
<h2>Why the rebuilding cost matters more than the market value</h2>
<p>Land is a large share of what Palm Beach County homes sell for, and it does not need insuring. What matters is the cost to rebuild the house with the same quality of materials, which for custom and waterfront homes can be far above standard per-square-foot estimates. An underinsured home can lose replacement cost protection, so update the estimate after renovations.</p>
<h2>Price levers carriers reward</h2>
<ul class="checks">
<li>A current <a href="/blog/wind-mitigation-inspection-florida">wind mitigation report</a> with roof straps and opening protection documented</li>
<li>Impact-rated windows and doors or approved shutters</li>
<li>A newer roof with permit records (<a href="/blog/roof-age-home-insurance-florida">roof age rules</a>)</li>
<li>Monitored burglar and fire alarms, water-leak detection with automatic shutoff, and a whole-home generator</li>
<li>Bundling home, auto, umbrella and boat with one carrier where it lowers the total</li>
</ul>
<h2>Where we insure larger homes</h2>
<p>We work with owners in <a href="/insurance-agency/jupiter">Jupiter</a>, <a href="/insurance-agency/palm-beach-gardens">Palm Beach Gardens</a>, <a href="/insurance-agency/wellington">Wellington</a>, <a href="/insurance-agency/boca-raton">Boca Raton</a>, <a href="/insurance-agency/delray-beach">Delray Beach</a> and West Palm Beach, and statewide in <a href="/florida-insurance">Florida</a>. Floridian Policy Pros, {ADDRESS}. Call {PHONE}.</p>
<p>Related: <a href="/homeowners-insurance">homeowners insurance</a>, <a href="/blog/hurricane-insurance-west-palm-beach">hurricane insurance in West Palm Beach</a> and <a href="/blog/excess-flood-insurance-florida">excess flood insurance</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Sources: Florida Statutes sections 627.351(6) (Citizens eligibility) and 627.701 (hurricane deductibles). General information only; features and eligibility vary by carrier.</p>
""", faqs=HV_FAQ, form="guide-high-value-home", form_default="Homeowners", kicker="Insurance guide", article="2026-12-15",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/high-value-home-insurance-palm-beach", "High-value home insurance")], sitemap_priority="0.8")

AR_FAQ = [
    ("What car insurance is required in Florida?",
     "Every registered vehicle with four or more wheels must carry at least $10,000 of personal injury protection (PIP) and $10,000 of property damage liability (PDL). Bodily injury liability is not required for most drivers, but it is strongly recommended."),
    ("I just moved to Florida. When do I need Florida insurance?",
     "Once your vehicle has been in Florida for more than 90 days in the last 365, Florida requires Florida PIP and PDL coverage, and you will need it to register the vehicle here. Start the quote before you visit the tax collector's office."),
    ("What is an FR-44 in Florida?",
     "An FR-44 is a certificate your insurer files with the state after certain DUI convictions. It requires much higher liability limits than normal: $100,000 per person and $300,000 per accident for bodily injury and $50,000 for property damage."),
    ("What is an SR-22 in Florida?",
     "An SR-22 is a certificate of insurance an insurer files to prove you carry coverage after certain license suspensions or violations. It usually requires bodily injury liability of at least $10,000 per person and $20,000 per accident, plus $10,000 property damage."),
    ("What happens if my Florida auto insurance lapses?",
     "The state can suspend your driver license and registration until you show proof of coverage and pay a reinstatement fee. Keep coverage active the whole time the car is registered, or surrender the plate first."),
]
page("/blog/florida-auto-insurance-requirements", "Florida Auto Insurance Requirements: PIP, PDL, SR-22, FR-44",
     "Florida minimum car insurance, rules for new residents, SR-22 and FR-44 limits, and what happens if coverage lapses. Call 561-777-0777.",
     "Florida Auto Insurance Requirements",
     "The legal minimum, what new residents need, and the SR-22 and FR-44 rules.",
     f"""
<p class="answer"><strong>The short answer:</strong> Florida requires $10,000 of personal injury protection (PIP) and $10,000 of property damage liability (PDL) on every registered vehicle. Bodily injury liability is not required for most drivers, but without it you can be sued personally. After certain violations Florida requires an SR-22, and after a DUI an FR-44 with $100,000/$300,000/$50,000 limits. Floridian Policy Pros quotes auto insurance statewide, including SR-22 and FR-44 filings: call {PHONE}.</p>
<h2>The Florida minimum</h2>
<ul class="checks">
<li><strong>PIP, $10,000:</strong> pays 80% of your medical costs and 60% of lost wages after a crash, regardless of fault, within the limit.</li>
<li><strong>PDL, $10,000:</strong> pays for damage you cause to someone else's property.</li>
<li><strong>Not included:</strong> bodily injury liability, uninsured motorist, and coverage for your own car (collision and comprehensive). Most drivers should add these.</li>
</ul>
<h2>New to Florida?</h2>
<p>If your car has been in Florida for more than 90 days in the past year, you need a Florida policy with PIP and PDL, and you will need it to register the car. Bring your current declarations page and your out-of-state registration and we can usually quote the same day.</p>
<h2>SR-22 and FR-44</h2>
<ul class="checks">
<li><strong>SR-22:</strong> proof of insurance filed by your insurer after some license suspensions and violations.</li>
<li><strong>FR-44:</strong> required after certain DUI convictions, with liability limits of $100,000 per person, $300,000 per accident and $50,000 property damage.</li>
<li>Not every carrier files them. An independent agency can compare the ones that do.</li>
</ul>
<p>Related: <a href="/auto-insurance">Florida auto insurance quotes</a> and <a href="/blog/cheap-car-insurance-west-palm-beach">7 ways to pay less on car insurance</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Sources: Florida Statutes sections 627.733 and 627.736 (PIP), 324.022 (property damage liability), 324.023 (FR-44) and Florida Department of Highway Safety and Motor Vehicles insurance requirements. This is general information; requirements depend on your record and vehicle.</p>
""", faqs=AR_FAQ, form="guide-fl-auto-requirements", form_default="Auto", kicker="Insurance guide", article="2026-12-05",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/florida-auto-insurance-requirements", "Florida auto requirements")], sitemap_priority="0.8")

PBC_FAQ = [
    ("How do I find my flood zone in Palm Beach County?",
     "Use Palm Beach County's free flood zone lookup on the county Office of Emergency Management Know Your Zone page, or search your address on the FEMA Flood Map Service Center. Your flood zone (for example AE, X or VE) affects whether a lender requires flood insurance and what it costs. Your evacuation zone is a different map."),
    ("Is my evacuation zone the same as my flood zone?",
     "No. Your evacuation zone (A through E in Palm Beach County) tells you when to leave for a storm surge threat. Your FEMA flood zone is used for flood insurance and building rules. Check both on the county Know Your Zone page."),
    ("How long does a new flood policy take to start?",
     "A new National Flood Insurance Program policy usually takes 30 days to go into effect, with some exceptions, such as when the policy is required for a loan closing. Private flood policies can have shorter waits. Buy flood coverage well before a storm is named."),
    ("Does homeowners insurance cover flooding in Florida?",
     "No. Standard Florida homeowners and condo policies exclude flood damage from rising water. You need a separate flood policy, from the NFIP or a private flood carrier."),
    ("Where can I get a free wind mitigation inspection in Florida?",
     "The state's My Safe Florida Home program has offered free wind mitigation inspections and matching grants to eligible homeowners when funded. Check mysafeflhome.com for current availability. A wind mitigation report can lower the wind portion of your premium."),
    ("Who do I call with an insurance complaint in Florida?",
     "The Florida Department of Financial Services, Division of Consumer Services, helps with insurance questions, complaints and claim mediation."),
]
page("/blog/palm-beach-county-hurricane-flood-insurance-guide", "Palm Beach County Hurricane & Flood Insurance Guide",
     "Palm Beach County hurricane and flood insurance guide: find your flood and evacuation zone, official county links, and a pre-storm insurance checklist.",
     "Palm Beach County Hurricane and Flood Insurance Resource Guide",
     "Official county and state links, your flood and evacuation zones, and an insurance checklist to finish before a storm.",
     f"""
<p class="answer"><strong>The short answer:</strong> Before hurricane season, every Palm Beach County homeowner should look up two things, their FEMA flood zone and their county evacuation zone, then check four things on their insurance: hurricane deductible in dollars, flood coverage (homeowners policies exclude flood), wind mitigation credits, and photos of the home and belongings. New NFIP flood policies usually take 30 days to start, so don't wait for a named storm. Questions about your policy: {PHONE}.</p>
<h2>Official Palm Beach County and Florida resources</h2>
<ul class="checks">
<li><a href="https://discover.pbc.gov/oem/Pages/Know-Your-Zone.aspx" rel="noopener">Palm Beach County Know Your Zone</a>: look up your hurricane evacuation zone and flood zone by address.</li>
<li><a href="https://discover.pbc.gov/oem/Pages/Flood.aspx" rel="noopener">Palm Beach County flood information</a>: county flood zone lookup and flood preparedness.</li>
<li><a href="https://discover.pbc.gov/oem/Pages/default.aspx" rel="noopener">Palm Beach County Office of Emergency Management</a>: hurricane guide, shelters and AlertPBC emergency alerts.</li>
<li><a href="https://www.wpb.org/Residents/Hurricane-Readiness-Guide" rel="noopener">City of West Palm Beach Hurricane Readiness Guide</a>: evacuation routes, shelters and the city hotline, (561) 822-2222.</li>
<li><a href="https://msc.fema.gov/portal/home" rel="noopener">FEMA Flood Map Service Center</a>: official FEMA flood maps for any address.</li>
<li><a href="https://www.floodsmart.gov/" rel="noopener">FloodSmart.gov</a>: how the National Flood Insurance Program works.</li>
<li><a href="https://mysafeflhome.com/" rel="noopener">My Safe Florida Home</a>: the state program for wind mitigation inspections and hardening grants, when funded.</li>
<li><a href="https://www.citizensfla.com/" rel="noopener">Citizens Property Insurance</a>: claims line 866-411-2742 for Citizens policyholders.</li>
<li><a href="https://www.myfloridacfo.com/division/consumers" rel="noopener">Florida DFS Consumer Services</a>: insurance help, complaints and claim mediation.</li>
</ul>
<h2>Pre-storm insurance checklist for Palm Beach County homes</h2>
<ol>
<li><strong>Know both zones.</strong> Your evacuation zone tells you when to leave. Your flood zone affects flood insurance price and lender requirements.</li>
<li><strong>Get flood coverage now.</strong> Homeowners and condo policies exclude flood. Homes outside high-risk zones flood too, and coverage there usually costs less. See <a href="/flood-insurance">flood insurance in West Palm Beach</a> and <a href="/blog/florida-flood-zones">Florida flood zones explained</a>.</li>
<li><strong>Know your hurricane deductible in dollars.</strong> A 2% deductible on a $400,000 dwelling limit is $8,000. Read <a href="/blog/hurricane-deductible-florida">how Florida hurricane deductibles work</a>.</li>
<li><strong>Use your wind mitigation credits.</strong> A current report can lower the wind portion of your premium. See <a href="/blog/wind-mitigation-inspection-florida">wind mitigation inspections</a>.</li>
<li><strong>Document your home.</strong> Take a video of every room, the roof and big-ticket items, and save it to the cloud with your policy declarations page.</li>
<li><strong>Save your carrier's claim number</strong> and your agent's number in your phone.</li>
<li><strong>Check renters and condo coverage.</strong> Renters need their own policy for belongings, and condo owners need an HO-6 for the inside of the unit. See <a href="/blog/condo-insurance-florida">condo insurance in Florida</a>.</li>
</ol>
<h2>After a storm</h2>
<ul class="checks">
<li>Take photos and video of all damage before cleaning up, and keep receipts for emergency repairs.</li>
<li>Make temporary repairs to prevent more damage (tarp the roof, board windows), but don't make permanent repairs before the adjuster sees it.</li>
<li>Report the claim to your carrier as soon as you can. Florida law sets deadlines for filing hurricane claims.</li>
<li>Be careful with door-to-door contractors and anyone asking you to sign over your claim rights.</li>
</ul>
<p>Get the full <a href="/blog/hurricane-insurance-checklist-florida">Florida hurricane insurance checklist</a>, or <a href="/contact-us">ask us to review your policy before the season</a>. En español: <a href="/seguro-en-espanol">seguros en español</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros, West Palm Beach. Links point to official Palm Beach County, City of West Palm Beach, FEMA and State of Florida pages, checked December 2026. Free to share or link for HOAs, realtors and neighborhood groups. This is general information, not a coverage determination.</p>
""", faqs=PBC_FAQ, form="guide-pbc-hurricane", form_default="Homeowners", kicker="Local resource guide", article="2026-12-06",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/palm-beach-county-hurricane-flood-insurance-guide", "Palm Beach County hurricane guide")], sitemap_priority="0.8")

HB_FAQ = [
    ("When should I shop for homeowners insurance when buying a home in Palm Beach County?",
     "Start as soon as your offer is accepted, during the inspection period. Your lender needs proof of insurance before closing, and in Florida the age of the roof, the 4-point inspection and the flood zone can change the price or decide which carriers will write the home. Finding that out early leaves time to negotiate or walk away."),
    ("What documents should I ask the seller for?",
     "Ask for the current wind mitigation report, any 4-point or roof inspection, the elevation certificate if the home is in a flood zone, the year the roof was replaced with the permit, and the current flood policy declarations if there is one. These documents can lower your premium and speed up a quote."),
    ("Do I need flood insurance to buy a home in Florida?",
     "Your lender will require flood insurance if the home is in a FEMA high-risk flood zone (zones starting with A or V) and the loan is federally backed or regulated. Outside those zones it is optional, but homeowners policies exclude flood, so most buyers should price it anyway."),
    ("Can I take over the seller's flood insurance?",
     "A National Flood Insurance Program policy can usually be assigned to the buyer when the home is sold. Ask the seller and your agent to compare that with a new NFIP or private flood quote before closing."),
    ("How long does a new flood policy take to start if I am buying?",
     "New NFIP flood policies usually have a 30-day waiting period, but the wait does not apply when the flood policy is required in connection with making, increasing or renewing a loan, such as at closing."),
    ("Does a Florida seller have to tell me about past flooding?",
     "Florida law (section 689.302, Florida Statutes) requires sellers of residential property to give buyers a flood disclosure, including whether the seller filed a flood insurance claim or received federal flood disaster assistance for the property. Read it before your inspection period ends."),
]
page("/blog/buying-a-home-palm-beach-county-insurance-checklist", "Buying a Home in Palm Beach County: Insurance Checklist",
     "Insurance checklist for Palm Beach County home buyers: what to get from the seller, flood zone checks, roof and 4-point rules, and when to shop before closing.",
     "Buying a Home in Palm Beach County: The Insurance Checklist",
     "What to check and what to ask the seller for, from offer to closing day.",
     f"""
<p class="answer"><strong>The short answer:</strong> In Palm Beach County, shop for insurance as soon as your offer is accepted, not the week before closing. Ask the seller for the wind mitigation report, roof age and permit, any 4-point inspection and the elevation certificate. Check the FEMA flood zone, because lenders require flood insurance in high-risk zones and homeowners policies exclude flood. An older roof or old electrical, plumbing or water heater can limit which carriers will insure the home. Questions about a home you are buying: {PHONE}.</p>
<h2>Insurance checklist from offer to closing</h2>
<ol>
<li><strong>Day your offer is accepted: get a quote started.</strong> Send your agent the address, the year built and the roof year. Older homes often need a 4-point inspection, and many carriers limit coverage on older roofs. You want to know this during the inspection period.</li>
<li><strong>Ask the seller for documents.</strong> Wind mitigation report, roof permit, any 4-point or roof inspection, the elevation certificate and the current flood declarations page. A current wind mitigation report can lower the wind part of your premium. See <a href="/blog/wind-mitigation-inspection-florida">wind mitigation inspections</a> and <a href="/blog/4-point-inspection-florida">4-point inspections</a>.</li>
<li><strong>Look up the flood zone.</strong> Search the address on the <a href="https://msc.fema.gov/portal/home" rel="noopener">FEMA Flood Map Service Center</a> or the county <a href="https://discover.pbc.gov/oem/Pages/Know-Your-Zone.aspx" rel="noopener">Know Your Zone</a> page. Zones starting with A or V mean the lender will require flood coverage. See <a href="/blog/florida-flood-zones">Florida flood zones explained</a>.</li>
<li><strong>Read the seller's flood disclosure.</strong> Florida sellers must disclose past flood insurance claims and federal flood assistance on the property (section 689.302, Florida Statutes).</li>
<li><strong>Add your inspector's findings to the quote.</strong> Roof condition, electrical panel type, plumbing material and water heater age all affect eligibility and price.</li>
<li><strong>Compare deductibles in dollars.</strong> A 2% hurricane deductible on a $500,000 dwelling limit is $10,000. Read <a href="/blog/hurricane-deductible-florida">how hurricane deductibles work</a>.</li>
<li><strong>Decide on flood coverage.</strong> If the lender requires it, the usual 30-day NFIP wait does not apply to a policy bought for the loan closing. If the seller has an NFIP policy, ask whether it can be assigned to you.</li>
<li><strong>Send the binder to your lender and title company</strong> at least a week before closing, with the lender's mortgagee clause and loan number on it.</li>
</ol>
<h2>Buying a condo or townhome</h2>
<ul class="checks">
<li>The association's master policy covers the building. You need an HO-6 for the inside of the unit, your belongings, liability and loss assessments.</li>
<li>Ask the association for the master policy declarations and its hurricane deductible, so you can set loss assessment coverage high enough.</li>
<li>Read <a href="/blog/condo-insurance-florida">condo insurance in Florida</a> for how master and HO-6 coverage split.</li>
</ul>
<h2>Useful official links for buyers</h2>
<ul class="checks">
<li><a href="https://msc.fema.gov/portal/home" rel="noopener">FEMA Flood Map Service Center</a>: official flood zone for any address.</li>
<li><a href="https://discover.pbc.gov/oem/Pages/Know-Your-Zone.aspx" rel="noopener">Palm Beach County Know Your Zone</a>: evacuation zone and county flood information.</li>
<li><a href="https://www.floodsmart.gov/" rel="noopener">FloodSmart.gov</a>: how NFIP flood insurance works.</li>
<li><a href="https://www.citizensfla.com/" rel="noopener">Citizens Property Insurance</a>: Florida's insurer of last resort. See <a href="/blog/citizens-flood-insurance-requirement">the Citizens flood requirement</a>.</li>
<li><a href="https://www.myfloridacfo.com/division/consumers" rel="noopener">Florida DFS Consumer Services</a>: free help with insurance questions and complaints.</li>
</ul>
<p>Also see the <a href="/blog/palm-beach-county-hurricane-flood-insurance-guide">Palm Beach County hurricane and flood guide</a>, or <a href="/contact-us">send us the address and closing date</a> for a quote from 30+ A-rated carriers. En español: <a href="/seguro-en-espanol">seguros en español</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros, West Palm Beach. Free to share or link for realtors, lenders, title companies and buyers. Sources: FEMA and FloodSmart.gov (NFIP waiting period and policy assignment), section 689.302, Florida Statutes (seller flood disclosure), Palm Beach County OEM. Checked December 2026. General information, not a coverage determination; carrier rules vary.</p>
""", faqs=HB_FAQ, form="guide-pbc-home-buyer", form_default="Homeowners", kicker="Local resource guide", article="2026-12-06",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/buying-a-home-palm-beach-county-insurance-checklist", "Home buyer insurance checklist")], sitemap_priority="0.8")

RN_FAQ = [
    ("Why did my Florida home insurance go up at renewal?",
     "The most common reasons are higher reinsurance and rebuilding costs passed on by the carrier, a roof that crossed an age threshold, an expired or missing wind mitigation report, a claim on your record, an increase in your dwelling coverage to match rebuilding costs, or the carrier changing its appetite for your area. Your renewal notice and declarations page show which parts of the premium changed."),
    ("Can I switch home insurance companies before my renewal date?",
     "Yes. You can move to a new carrier at any time. The cleanest way is to bind the new policy to start on your renewal date, or on the day you choose, and cancel the old policy effective the same day so there is no gap. If you cancel mid-term, the old carrier refunds the unearned premium."),
    ("Will a wind mitigation inspection lower my renewal?",
     "Often, yes. Florida law requires insurers to offer credits for wind-resistant features like roof shape, roof-to-wall connections and opening protection. A report older than five years usually needs to be redone, and a missing report means you may be paying for features your home already has."),
    ("Should I raise my hurricane deductible to lower my premium?",
     "It can lower the premium, but only choose a deductible you could actually pay after a storm. A 5% hurricane deductible on a $400,000 dwelling limit is $20,000 out of pocket. We show you the premium at 2%, 5% and 10% side by side so you can decide."),
    ("Is Citizens cheaper than a private insurer?",
     "Sometimes, but not always, and Citizens has eligibility rules. If a private carrier offers comparable coverage within 20% of your Citizens renewal premium, you may not be eligible to renew with Citizens. We compare both before you decide."),
]
page("/blog/home-insurance-renewal-increase-florida", "Florida Home Insurance Went Up at Renewal? What to Do",
     "Why Florida home insurance renewals go up and 7 steps to lower yours: wind mitigation, roof, deductible and re-shopping. Free review: 561-777-0777.",
     "Florida Home Insurance Renewal Went Up? What to Do Next",
     "Why the premium changed, what you can control, and how to compare before your renewal date.",
     f"""
<p class="answer"><strong>The short answer:</strong> If your Florida home insurance renewal went up, don't just pay it. Read the declarations page to see what changed, make sure you're getting every wind mitigation credit, check your roof documentation and hurricane deductible, and have an independent agent compare other carriers before the renewal date. You can switch at any time without a gap in coverage. Send us your renewal notice and we'll compare 30+ A-rated carriers: {PHONE}.</p>
<h2>Why Florida renewals go up</h2>
<ul class="checks">
<li><strong>Carrier rate changes.</strong> Reinsurance, rebuilding and legal costs are filed with Florida's Office of Insurance Regulation and passed on to every policy the carrier writes.</li>
<li><strong>Higher dwelling coverage.</strong> Many carriers raise the dwelling limit each year to keep up with construction costs, and the premium follows.</li>
<li><strong>Roof age.</strong> As a roof gets older, some carriers charge more or require an inspection to keep the policy.</li>
<li><strong>Missing or old wind mitigation report.</strong> Without a current report, you can lose credits your home qualifies for.</li>
<li><strong>Claims.</strong> A recent claim can raise the premium or limit which carriers will write the home.</li>
</ul>
<h2>7 steps before you pay the renewal</h2>
<ol>
<li>Compare this year's declarations page with last year's: dwelling limit, deductibles, discounts and endorsements.</li>
<li>Check that your wind mitigation credits are applied. If the report is missing or older than five years, <a href="/blog/wind-mitigation-inspection-florida">get a new wind mitigation inspection</a>.</li>
<li>Gather your roof permit or replacement date. See <a href="/blog/roof-age-home-insurance-florida">how roof age affects Florida home insurance</a>.</li>
<li>Look at your <a href="/blog/hurricane-deductible-florida">hurricane deductible</a> in dollars, and ask for the price at other deductible options.</li>
<li>Make sure the dwelling limit matches what it would cost to rebuild, not the market value.</li>
<li>Ask about bundling home and auto and other discounts.</li>
<li>Have an independent agent re-shop the policy across many carriers, and bind the new policy to start the day the old one ends.</li>
</ol>
<h2>If you're with Citizens</h2>
<p>Citizens policyholders face extra rules: the 20% eligibility rule, takeout offers and the flood insurance requirement. Read <a href="/blog/leaving-citizens-insurance-florida">how to leave Citizens</a> and <a href="/blog/citizens-flood-insurance-requirement">the Citizens flood requirement</a>.</p>
<p>Related: <a href="/homeowners-insurance">homeowners insurance in West Palm Beach</a>, <a href="/blog/home-insurance-west-palm-beach">how to lower home insurance in West Palm Beach</a> and <a href="/florida-insurance">insurance anywhere in Florida</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros. Source: Florida Statutes section 627.0629 (wind mitigation credits) and section 627.351(6) (Citizens eligibility). This is general information; your price depends on your home and the carrier.</p>
""", faqs=RN_FAQ, form="guide-renewal", form_default="Homeowners", kicker="Insurance guide", article="2026-12-05",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/home-insurance-renewal-increase-florida", "Renewal went up")], sitemap_priority="0.8")

ESC_FAQ = [
    ("¿Puedo salir de Citizens en cualquier momento?",
     "Sí. Puede cambiarse a una aseguradora privada cuando quiera, y Citizens le devuelve la prima no usada. Lo mejor es activar la póliza nueva primero y cancelar Citizens el mismo día para no quedarse sin cobertura."),
    ("¿Qué es la regla del 20% de Citizens?",
     "Si una aseguradora privada le ofrece una cobertura comparable por no más de 20% por encima de su renovación con Citizens, es posible que ya no pueda renovar con Citizens. Por eso conviene que un agente revise cualquier oferta antes de su renovación."),
    ("¿Qué es una oferta de takeout?",
     "Es una oferta de una aseguradora privada aprobada en Florida para quedarse con su póliza de Citizens. Compare la cobertura, los deducibles y el precio línea por línea antes de aceptarla."),
    ("¿Citizens exige seguro de inundación?",
     "Sí. Citizens está exigiendo póliza de inundación por etapas, y para el 1 de enero de 2027 aplica a todas sus pólizas de vivienda. Cotizamos inundación del NFIP y privada."),
]
page("/es/salir-de-citizens", "Cómo salir de Citizens en Florida: regla del 20% y takeouts",
     "Cómo salir de Citizens Property Insurance sin quedarse sin cobertura, la regla del 20% y las ofertas de takeout. Revisión gratis en español: 561-777-0777.",
     "Cómo salir de Citizens Property Insurance",
     "Ofertas de takeout, la regla del 20% y cómo cambiarse sin quedarse sin cobertura. Se habla español.",
     f"""
<p class="answer"><strong>En resumen:</strong> Puede salir de Citizens Property Insurance y pasarse a una aseguradora privada en cualquier momento, y Citizens le devuelve la prima no usada. Por la regla del 20%, si una aseguradora privada le ofrece cobertura comparable por no más de 20% por encima de su renovación con Citizens, es posible que ya no pueda renovar con Citizens. Mándenos su página de declaraciones y comparamos más de 30 aseguradoras: {PHONE}.</p>
<h2>Cómo cambiarse sin quedarse sin cobertura</h2>
<ul class="checks">
<li>Envíenos su página de declaraciones de Citizens, el año del techo y cualquier reporte de mitigación de viento o inspección de 4 puntos.</li>
<li>Comparamos aseguradoras privadas contra su renovación de Citizens, más la póliza de inundación que Citizens exige.</li>
<li>Active la póliza nueva primero y cancele Citizens con la misma fecha. Citizens le devuelve la prima no usada.</li>
<li>Avísele a su compañía hipotecaria para que el escrow le pague a la aseguradora correcta.</li>
</ul>
<h2>Ofertas de takeout</h2>
<p>Las aseguradoras privadas aprobadas por la Oficina de Regulación de Seguros de Florida pueden ofrecer quedarse con pólizas de Citizens. Si recibe una carta de takeout, compare la cobertura, los deducibles y el precio. Una oferta comparable puede afectar si puede seguir con Citizens, así que conviene revisarla con un agente.</p>
<p>Relacionado: <a href="/es/seguro-de-casa">seguro de casa</a>, <a href="/es/seguro-de-inundacion">seguro de inundación</a> y <a href="/es/mitigacion-de-viento">inspección de mitigación de viento</a>. <a href="/blog/leaving-citizens-insurance-florida">English version</a>.</p>
<p class="note">Escrito por Carlos Sevilla, agente de seguros con licencia en Florida, Floridian Policy Pros. Fuente: Estatutos de Florida sección 627.351(6) y reglas de elegibilidad de Citizens Property Insurance Corporation. Información general; la elegibilidad depende de su póliza y las ofertas que reciba.</p>
""", faqs=ESC_FAQ, form="es-citizens", form_default="Citizens review", lang="es", kicker="Guía de seguros", article="2026-12-05",
     crumbs=[("/seguro-en-espanol", "Inicio"), ("/es/salir-de-citizens", "Salir de Citizens")])

EMV_FAQ = [
    ("¿Qué es una inspección de mitigación de viento?",
     "Es una inspección de su casa que documenta las características que la protegen del viento: la forma del techo, cómo está sujeto el techo a las paredes, el tipo de cubierta y las protecciones de puertas y ventanas. Las aseguradoras usan el formulario oficial de Florida (OIR-B1-1802) para aplicar descuentos."),
    ("¿Cuánto puedo ahorrar con la mitigación de viento?",
     "Depende de la casa y la aseguradora. La ley de Florida exige que las aseguradoras ofrezcan descuentos por estas características, y en muchas casas el ahorro en la parte de viento de la prima es importante. Le mostramos el precio con y sin el reporte."),
    ("¿Cuánto dura el reporte de mitigación de viento?",
     "Las aseguradoras normalmente aceptan reportes de hasta cinco años, siempre que la casa no haya cambiado. Si cambió el techo o puso protección contra huracanes, vale la pena hacer uno nuevo."),
    ("¿Quién puede hacer la inspección?",
     "Inspectores de vivienda con licencia, contratistas generales o de construcción, ingenieros y arquitectos autorizados en Florida. Firman el formulario OIR-B1-1802."),
]
page("/es/mitigacion-de-viento", "Inspección de mitigación de viento en Florida: descuentos",
     "Qué revisa la inspección de mitigación de viento en Florida, cuánto ahorra en su seguro de casa y cuánto dura el reporte. Llame al 561-777-0777.",
     "Inspección de mitigación de viento en Florida",
     "Qué revisa el inspector, qué descuentos exige la ley de Florida y cómo usar el reporte para pagar menos.",
     f"""
<p class="answer"><strong>En resumen:</strong> La inspección de mitigación de viento documenta las características de su casa que resisten huracanes: la forma del techo, la sujeción del techo a las paredes, la cubierta y la protección de puertas y ventanas. La ley de Florida exige que las aseguradoras ofrezcan descuentos por esas características, así que un reporte vigente puede bajar la parte de viento de su prima. Mándenos su reporte y lo cotizamos con más de 30 aseguradoras: {PHONE}.</p>
<h2>Qué revisa el inspector</h2>
<ul class="checks">
<li><strong>Código de construcción.</strong> Si la casa cumple con el Código de Construcción de Florida de 2001 o posterior.</li>
<li><strong>Cubierta del techo.</strong> El tipo de techo y la fecha del permiso.</li>
<li><strong>Sujeción de la cubierta.</strong> Cómo están clavadas las placas del techo.</li>
<li><strong>Conexión techo-pared.</strong> Clips, amarres o dobles amarres.</li>
<li><strong>Forma del techo.</strong> Los techos a cuatro aguas (hip) suelen recibir más descuento.</li>
<li><strong>Barrera secundaria de agua.</strong> Una capa extra bajo la cubierta.</li>
<li><strong>Protección de aberturas.</strong> Ventanas y puertas de impacto o contraventanas aprobadas.</li>
</ul>
<h2>Cómo usar el reporte</h2>
<p>Envíe el formulario OIR-B1-1802 firmado a su agente. Si su póliza no muestra los descuentos, pida que lo apliquen. Al cambiar de aseguradora, mande el mismo reporte para no perder los créditos.</p>
<p>Relacionado: <a href="/es/seguro-de-casa">seguro de casa</a>, <a href="/es/salir-de-citizens">cómo salir de Citizens</a> y <a href="/es/lista-seguro-huracan">lista de seguro para huracanes</a>. <a href="/blog/wind-mitigation-inspection-florida">English version</a>.</p>
<p class="note">Escrito por Carlos Sevilla, agente de seguros con licencia en Florida, Floridian Policy Pros. Fuente: Estatutos de Florida sección 627.0629 y el formulario OIR-B1-1802 de la Oficina de Regulación de Seguros. Información general; los descuentos dependen de la aseguradora.</p>
""", faqs=EMV_FAQ, form="es-mitigacion", form_default="Homeowners", lang="es", kicker="Guía de seguros", article="2026-12-05",
     crumbs=[("/seguro-en-espanol", "Inicio"), ("/es/mitigacion-de-viento", "Mitigación de viento")])

ECO_FAQ = [
    ("¿Qué seguro de condominio necesito en Florida?",
     "La mayoría de los dueños necesitan una póliza HO-6. Cubre lo que no cubre la póliza maestra de la asociación, normalmente paredes interiores, pisos, gabinetes y accesorios, más sus pertenencias, responsabilidad civil, gastos de vivienda adicionales y derramas (loss assessment). Los documentos del condominio dicen dónde termina la póliza maestra."),
    ("¿Qué es la cobertura de derramas (loss assessment)?",
     "Paga su parte cuando la asociación les cobra a todos los dueños después de un daño cubierto, por ejemplo cuando el deducible de huracán de la póliza maestra se reparte entre las unidades."),
    ("¿La HO-6 cubre inundación?",
     "No. La inundación es una póliza aparte. La póliza de inundación de la asociación, si existe, cubre el edificio, no sus acabados interiores ni sus pertenencias."),
    ("¿Qué documentos necesito para cotizar?",
     "Su página de declaraciones si ya tiene póliza, el año de construcción y el número de pisos del edificio, y la parte de los documentos del condominio que describe lo que cubre la póliza maestra."),
]
page("/es/seguro-de-condominio", "Seguro de condominio (HO-6) en Florida: qué necesita",
     "Seguro de condominio HO-6 en Florida: qué cubre la póliza maestra, qué le toca al dueño, derramas e inundación. Cotización en español: 561-777-0777.",
     "Seguro de condominio (HO-6) en Florida",
     "Qué cubre la asociación, qué le toca a usted y cuánta cobertura de derramas conviene tener.",
     f"""
<p class="answer"><strong>En resumen:</strong> Si es dueño de un condominio en Florida, normalmente necesita una póliza HO-6. Cubre lo que no cubre la póliza maestra de la asociación: paredes interiores, pisos, gabinetes, sus pertenencias, responsabilidad civil y derramas. La ley de condominios de Florida, sección 718.111(11), divide la responsabilidad entre la asociación y el dueño. Mándenos sus documentos y le cotizamos la HO-6 correcta: {PHONE}.</p>
<h2>Qué cubre una póliza HO-6</h2>
<ul class="checks">
<li><strong>Interior de la unidad.</strong> Paredes interiores, pisos, gabinetes, accesorios y mejoras.</li>
<li><strong>Pertenencias.</strong> Muebles, ropa y aparatos.</li>
<li><strong>Responsabilidad civil.</strong> Si alguien se lastima en su unidad o usted causa daño a otra.</li>
<li><strong>Gastos de vivienda adicionales.</strong> Hotel o alquiler si no puede vivir en la unidad después de un daño cubierto.</li>
<li><strong>Derramas (loss assessment).</strong> Su parte cuando la asociación cobra a todos los dueños después de un daño cubierto.</li>
</ul>
<h2>Inundación</h2>
<p>La HO-6 no cubre inundación. Una póliza de inundación para la unidad suele ser económica y cubre lo que la póliza de la asociación no cubre. <a href="/es/seguro-de-inundacion">Seguro de inundación</a>.</p>
<p>Relacionado: <a href="/es/seguro-de-casa">seguro de casa</a> y <a href="/es/lista-seguro-huracan">lista de seguro para huracanes</a>. <a href="/blog/condo-insurance-florida">English version</a>.</p>
<p class="note">Escrito por Carlos Sevilla, agente de seguros con licencia en Florida, Floridian Policy Pros. Fuente: Estatutos de Florida sección 718.111(11). Información general; la cobertura depende de su póliza y de los documentos del condominio.</p>
""", faqs=ECO_FAQ, form="es-condominio", form_default="Condo or renters", lang="es", kicker="Guía de seguros", article="2026-12-05",
     crumbs=[("/seguro-en-espanol", "Inicio"), ("/es/seguro-de-condominio", "Seguro de condominio")])

HW_FAQ = [
    ("Is hurricane insurance a separate policy in Florida?",
     "No. In Florida, hurricane wind damage is normally covered by your homeowners, condo or dwelling policy, with a separate hurricane deductible. Some coastal homes carry a wind-only policy, often through Citizens, alongside a policy that excludes wind. Storm surge and rising water are flood, which needs a separate flood policy."),
    ("How does the hurricane deductible work in Florida?",
     "Florida insurers offer hurricane deductibles of $500 or 2%, 5% or 10% of the dwelling limit (section 627.701, Florida Statutes). The percentage is of your dwelling coverage, not the damage. It applies once per calendar year: if a second hurricane hits the same year, you pay the higher of the remaining hurricane deductible or your all-other-perils deductible."),
    ("Can I buy hurricane coverage when a storm is coming?",
     "Usually not. Most carriers stop binding new policies and coverage increases in an area once a hurricane watch or warning is issued, and NFIP flood policies generally have a 30-day waiting period. The time to fix gaps is before June 1."),
    ("Does homeowners insurance cover storm surge in West Palm Beach?",
     "No. Storm surge is flood. Homeowners policies exclude flood, so you need an NFIP or private flood policy to cover surge and rising water, even if you are not in a high-risk zone."),
    ("How can I lower hurricane insurance costs in Palm Beach County?",
     "Get a current wind mitigation inspection so you receive every credit Florida law requires insurers to offer, document your roof's age, compare hurricane deductible options in dollars, consider opening protection like impact windows or approved shutters, and have an independent agent compare several carriers."),
]
page("/blog/hurricane-insurance-west-palm-beach", "Hurricane Insurance in West Palm Beach: How It Works",
     "How hurricane insurance works in West Palm Beach: wind coverage, hurricane deductibles, storm surge, and how to lower the cost. Free review: 561-777-0777.",
     "Hurricane Insurance in West Palm Beach and Palm Beach County",
     "What covers hurricane wind, what covers storm surge, how the hurricane deductible works, and how to pay less.",
     f"""
<p class="answer"><strong>The short answer:</strong> In West Palm Beach there is no separate "hurricane policy" for most homes. Hurricane wind damage is covered by your homeowners, condo or dwelling policy, subject to a hurricane deductible of $500 or 2%, 5% or 10% of your dwelling limit. Storm surge and rising water are flood, which needs a separate flood policy. To lower the cost, keep a current wind mitigation report, choose a deductible you can afford in dollars, and compare carriers. Free hurricane coverage review: {PHONE}.</p>
<h2>What covers what in a hurricane</h2>
<table class="facts">
<tr><th>Damage</th><th>Covered by</th><th>Deductible</th></tr>
<tr><td>Wind tears off roof shingles</td><td>Homeowners, condo (HO-6) or dwelling policy</td><td>Hurricane deductible</td></tr>
<tr><td>Rain enters through wind damage to the roof or windows</td><td>Homeowners or condo policy</td><td>Hurricane deductible</td></tr>
<tr><td>Storm surge floods the first floor</td><td>Flood policy (NFIP or private)</td><td>Flood deductible</td></tr>
<tr><td>Heavy rain floods the street and enters the home</td><td>Flood policy</td><td>Flood deductible</td></tr>
<tr><td>Tree falls on your car</td><td>Auto comprehensive coverage</td><td>Comprehensive deductible</td></tr>
<tr><td>You can't live at home during repairs</td><td>Additional living expense on the home or condo policy (and limited flood coverage)</td><td>Follows the covered claim</td></tr>
</table>
<h2>How the Florida hurricane deductible works</h2>
<p>Under section 627.701, Florida Statutes, insurers offer hurricane deductibles of $500 or 2%, 5% or 10% of the dwelling limit. It applies to hurricane losses from the time a hurricane watch or warning is issued for any part of Florida until 72 hours after it ends. It applies once per calendar year, so a second storm in the same year doesn't restart the full deductible.</p>
<table class="facts">
<tr><th>Dwelling limit</th><th>2% deductible</th><th>5% deductible</th><th>10% deductible</th></tr>
<tr><td>$300,000</td><td>$6,000</td><td>$15,000</td><td>$30,000</td></tr>
<tr><td>$400,000</td><td>$8,000</td><td>$20,000</td><td>$40,000</td></tr>
<tr><td>$600,000</td><td>$12,000</td><td>$30,000</td><td>$60,000</td></tr>
</table>
<p>A higher percentage lowers the premium but raises what you pay after a storm. We price each option side by side. More in <a href="/blog/hurricane-deductible-florida">hurricane deductibles explained</a>.</p>
<h2>Storm surge and flood in West Palm Beach</h2>
<p>Neighborhoods along the Intracoastal, the Lake Worth Lagoon and low-lying streets can take surge and heavy-rain flooding. Homeowners policies exclude flood, and NFIP flood policies usually take 30 days to start, so buy flood before the season. Check your zone with <a href="https://discover.pbc.gov/oem/Pages/Know-Your-Zone.aspx" rel="noopener">Palm Beach County Know Your Zone</a> and read <a href="/flood-insurance">flood insurance in West Palm Beach</a>.</p>
<h2>5 ways to lower hurricane insurance costs</h2>
<ol>
<li><strong>Wind mitigation report.</strong> Florida requires insurers to offer credits for roof shape, roof-to-wall connections, roof deck attachment and opening protection (section 627.0629). <a href="/blog/wind-mitigation-inspection-florida">Wind mitigation inspection</a>.</li>
<li><strong>Roof documentation.</strong> A newer roof with a permit opens more carriers. <a href="/blog/roof-age-home-insurance-florida">Roof age and home insurance</a>.</li>
<li><strong>Opening protection.</strong> Impact windows and doors or approved shutters can earn the largest wind credits. The state's My Safe Florida Home program has offered grants for these upgrades when funded.</li>
<li><strong>Deductible choice.</strong> Compare 2%, 5% and 10% in dollars, not percentages.</li>
<li><strong>Compare carriers.</strong> Wind pricing varies widely by carrier. We shop 30+ A-rated carriers, plus Citizens alternatives. See <a href="/blog/leaving-citizens-insurance-florida">leaving Citizens</a>.</li>
</ol>
<h2>When you can't buy coverage</h2>
<p>Most carriers stop binding new policies and coverage increases in an area once a hurricane watch or warning is issued, and restrictions are lifted after the storm passes. If you're buying a home or switching carriers in season, bind before a storm forms. Use the <a href="/blog/hurricane-insurance-checklist-florida">hurricane insurance checklist</a> to review your policy before June 1.</p>
<p>Related: <a href="/homeowners-insurance">homeowners insurance in West Palm Beach</a>, <a href="/blog/palm-beach-county-hurricane-flood-insurance-guide">Palm Beach County hurricane and flood guide</a> and <a href="/blog/condo-insurance-florida">condo insurance in Florida</a>. En español: <a href="/es/lista-seguro-huracan">lista de seguro para huracanes</a>.</p>
<p class="note">Written by Carlos Sevilla, licensed Florida insurance agent, Floridian Policy Pros, {ADDRESS}. Sources: sections 627.701 and 627.0629, Florida Statutes; FEMA/FloodSmart.gov (NFIP waiting period); Palm Beach County OEM. Checked December 2026. General information, not a coverage determination; your policy wording controls.</p>
""", faqs=HW_FAQ, form="guide-hurricane-wpb", form_default="Homeowners", kicker="Insurance guide", article="2026-12-10",
     crumbs=[("/", "Home"), ("/blog", "Guides"), ("/blog/hurricane-insurance-west-palm-beach", "Hurricane insurance in West Palm Beach")], sitemap_priority="0.8")

page("/blog", "Florida Insurance Guides | Floridian Policy Pros",
     "Plain-English Florida insurance guides on flood, homeowners and hurricane deductibles from a West Palm Beach agency. Call 561-777-0777.",
     "Florida Insurance Guides",
     "Plain-English answers from a licensed West Palm Beach agent.",
     """
<div class="grid"><a class="card" href="/blog/buying-a-home-palm-beach-county-insurance-checklist"><h3>Buying a Home in Palm Beach County: Insurance Checklist</h3><p>What to ask the seller for and when to shop before closing.</p></a>
<a class="card" href="/blog/palm-beach-county-hurricane-flood-insurance-guide"><h3>Palm Beach County Hurricane &amp; Flood Insurance Guide</h3><p>Your flood and evacuation zones, official links and a pre-storm checklist.</p></a>
<a class="card" href="/blog/home-insurance-renewal-increase-florida"><h3>Florida Home Insurance Renewal Went Up?</h3><p>Why it happened and 7 steps before you pay it.</p></a>
<a class="card" href="/blog/condo-insurance-florida"><h3>Florida Condo Insurance (HO-6)</h3><p>Master policy vs. HO-6, loss assessment and flood.</p></a>
<a class="card" href="/blog/florida-flood-zones"><h3>Florida Flood Zones Explained</h3><p>What X, A, AE and VE mean and when flood is required.</p></a>
<a class="card" href="/blog/excess-flood-insurance-florida"><h3>Excess Flood Insurance in Florida</h3><p>Coverage above the NFIP $250,000 limit, and how to fill the gap.</p></a>
<a class="card" href="/blog/high-value-home-insurance-palm-beach"><h3>High-Value Home Insurance</h3><p>Insuring a larger Palm Beach County home: rebuild cost, deductibles, flood and valuables.</p></a>
<a class="card" href="/blog/florida-auto-insurance-requirements"><h3>Florida Auto Insurance Requirements</h3><p>PIP and PDL minimums, new residents, SR-22 and FR-44.</p></a>
<a class="card" href="/blog/home-insurance-west-palm-beach"><h3>Home Insurance in West Palm Beach</h3><p>What drives the price and 6 ways to lower your rate.</p></a>
<a class="card" href="/blog/cheap-car-insurance-west-palm-beach"><h3>Cheap Car Insurance in West Palm Beach</h3><p>Florida minimums and 7 ways to pay less.</p></a>
<a class="card" href="/blog/leaving-citizens-insurance-florida"><h3>Leaving Citizens Property Insurance</h3><p>Takeout offers, the 20% rule and switching without a gap.</p></a>
<a class="card" href="/blog/hurricane-insurance-west-palm-beach"><h3>Hurricane Insurance in West Palm Beach</h3><p>What covers wind vs. storm surge, the hurricane deductible in dollars, and 5 ways to pay less.</p></a>
<a class="card" href="/blog/hurricane-insurance-checklist-florida"><h3>Hurricane Insurance Checklist</h3><p>What to check before June 1, what to document and what to do after a storm.</p></a>
<a class="card" href="/blog/hurricane-deductible-florida"><h3>Florida Hurricane Deductibles</h3><p>2%, 5% and 10% examples, when it applies and the once-a-year rule.</p></a>
<a class="card" href="/blog/4-point-inspection-florida"><h3>4-Point Inspections in Florida</h3><p>What the report checks, what fails it and when insurers require one.</p></a>
<a class="card" href="/blog/citizens-flood-insurance-requirement"><h3>The Citizens Flood Insurance Requirement</h3><p>Deadlines by home value and the January 1, 2027 final phase.</p></a>
<a class="card" href="/blog/wind-mitigation-inspection-florida"><h3>Wind Mitigation Inspections in Florida</h3><p>What the inspector checks and how the report lowers your premium.</p></a>
<a class="card" href="/blog/roof-age-home-insurance-florida"><h3>Roof Age and Home Insurance in Florida</h3><p>The 15-year roof rule, inspections and what carriers prefer.</p></a>
<a class="card" href="/blog/flood-insurance-west-palm-beach-guide"><h3>Flood Insurance in West Palm Beach: 2026 Guide</h3><p>Flood zones, NFIP vs. private, the 30-day wait and the Citizens flood requirement.</p></a></div>
""", kicker="Guides", crumbs=[("/", "Home"), ("/blog", "Guides")], sitemap_priority="0.6")


# ---------------------------------------------------------------- City pages (local SEO)
# Facts here are deliberately general and verifiable: ZIP codes, housing mix, and the coverage
# questions an agent actually hears from each area. No invented statistics.
CITIES = [
    {"slug": "lake-worth-beach", "name": "Lake Worth Beach", "zips": "33460, 33461, 33462",
     "homes": "older single-family homes and bungalows, many built before modern Florida building codes, plus condos near the coast",
     "focus": "Older homes often need a 4-point inspection and a roof-age review before a carrier will write them, and a wind mitigation inspection can earn credits for features like hurricane shutters and roof-to-wall straps.",
     "flood": "Neighborhoods near the Lake Worth Lagoon and low-lying streets can sit in higher-risk flood zones, so we price both NFIP and private flood.",
     "extra": ("Do older Lake Worth Beach homes have trouble getting insurance?",
               "Some carriers limit homes with older roofs, older electrical or plumbing. We shop 30+ A-rated carriers, so if one company declines an older home we look for another that will write it, and we tell you which updates would open more options.")},
    {"slug": "boynton-beach", "name": "Boynton Beach", "zips": "33426, 33435, 33436, 33437, 33472, 33473",
     "homes": "a mix of coastal condos, 55+ communities and newer single-family homes west of I-95",
     "focus": "Condo owners need an HO-6 policy that fits the association's master policy, and single-family owners benefit most from a current wind mitigation report and the right hurricane deductible.",
     "flood": "East Boynton near the Intracoastal and canal-front homes deserve a flood quote even when the lender does not require one.",
     "extra": ("What condo insurance do I need in Boynton Beach?",
               "Most condo owners need an HO-6 policy covering interior walls, fixtures, personal property, liability and loss assessment. The right amount depends on your association's master policy, so bring your condo documents and we'll match the coverage."),
     "more_faqs": [
        ("Is home insurance cheaper in west Boynton Beach than near the beach?",
         "Often, yes. Homes west of I-95 are farther from the coast and many were built after Florida's 2002 statewide building code, so they tend to qualify for stronger wind mitigation credits. Distance to the coast, roof age and the hurricane deductible still drive the price, so we quote both carriers that favor newer homes and carriers that write coastal homes."),
        ("Do I need loss assessment coverage for my Boynton Beach condo or HOA?",
         "If you own in a condo or HOA community, yes, it is worth adding. When the association's master policy has a large hurricane deductible, or a repair or reserve project leads to a special assessment for a covered loss, loss assessment coverage on your HO-6 or homeowners policy can pay your share up to the limit you choose."),
        ("Can I get insurance on an older home in a Boynton Beach 55+ community?",
         "Usually. Carriers look at the roof age, a 4-point inspection of the roof, electrical, plumbing and water heater, and a wind mitigation report. If one carrier declines because of the roof or older systems, we look for another that will write the home and tell you which updates would open more options."),
     ],
     "deep": """<h2>Boynton Beach insurance by neighborhood</h2>
<table class="facts">
<tr><th>Area</th><th>Typical homes</th><th>What drives the price</th></tr>
<tr><td>East of Federal Hwy and the Intracoastal</td><td>Coastal condos, waterfront and canal homes</td><td>Distance to the coast, flood zone, building age, master policy deductible</td></tr>
<tr><td>Central Boynton (I-95 to Federal)</td><td>Older single-family homes and townhomes</td><td>Roof age, 4-point inspection, wind mitigation features</td></tr>
<tr><td>West of I-95 and west of Military Trail</td><td>Gated communities, 55+ communities, newer single-family homes</td><td>Construction year, roof shape and straps, HOA loss assessment needs</td></tr>
</table>
<h3>Boynton Beach condo owners: HO-6 and the master policy</h3>
<p>Florida law (section 718.111(11), Florida Statutes) splits condo insurance between the association and the unit owner. The association's master policy usually covers the building structure, and your HO-6 covers interior finishes, cabinets, flooring, your belongings, liability and loss assessment. Since Florida's 2022 condo safety law, many associations are completing milestone inspections and funding reserves, so it pays to know how your policy handles an assessment after a covered loss. See <a href="/blog/condo-insurance-florida">condo insurance in Florida</a>.</p>
<h3>Single-family homes: roof, wind mitigation and the hurricane deductible</h3>
<p>For Boynton Beach houses, the three biggest price levers are the roof's age and condition, a current wind mitigation report, and the hurricane deductible you choose. Read <a href="/blog/roof-age-home-insurance-florida">how roof age affects Florida home insurance</a>, <a href="/blog/wind-mitigation-inspection-florida">what a wind mitigation inspection is worth</a> and <a href="/blog/hurricane-insurance-west-palm-beach">how hurricane insurance works in Palm Beach County</a>.</p>
<h3>What to send for a Boynton Beach quote</h3>
<ul class="checks">
<li>Your current declarations page (a phone photo is fine).</li>
<li>Roof replacement year or permit, and any wind mitigation or 4-point report.</li>
<li>For condos: the insurance section of your condo documents and the building's year and number of floors.</li>
<li>Your flood zone if you know it. We can look it up from the address.</li>
</ul>
"""},
    {"slug": "wellington", "name": "Wellington", "zips": "33411, 33414, 33449, 33467",
     "homes": "larger single-family homes, gated communities and equestrian properties",
     "focus": "Higher-value homes often need replacement-cost coverage set correctly, higher liability limits and an umbrella policy, and equestrian properties may need extra coverage for barns and liability.",
     "flood": "Inland does not mean flood-free: heavy rain and drainage issues flood streets in western Palm Beach County, and low-risk-zone flood policies are often affordable.",
     "extra": ("Do I need an umbrella policy in Wellington?",
               "If your home, savings or business assets exceed your home and auto liability limits, an umbrella policy adds a layer of liability protection, often $1 million or more, at a relatively low cost. We quote it alongside your home and auto.")},
    {"slug": "royal-palm-beach", "name": "Royal Palm Beach", "zips": "33411, 33412",
     "homes": "suburban single-family homes and townhomes, many in HOA communities",
     "focus": "Families here usually save the most by bundling home and auto, getting a current wind mitigation inspection, and comparing hurricane deductible options at every renewal.",
     "flood": "Lakes and canals run through many neighborhoods, so a flood quote is worth a few minutes even outside a high-risk zone.",
     "extra": ("Can I bundle home and auto insurance in Royal Palm Beach?",
               "Yes. Many carriers discount home and auto together. We price the bundle and the separate policies so you can see which is actually cheaper.")},
    {"slug": "jupiter", "name": "Jupiter", "zips": "33458, 33468, 33469, 33477, 33478",
     "homes": "waterfront and coastal homes, condos near the beach and inlet, and newer communities to the west",
     "focus": "Coastal homes face higher wind rates, so roof type, opening protection and the hurricane deductible matter more here. Boat owners can add boat insurance through us too.",
     "flood": "Waterfront homes along the Loxahatchee River and Intracoastal often need high-limit flood options above the NFIP's $250,000 building limit.",
     "extra": ("Can I get more than $250,000 of flood coverage in Jupiter?",
               "Yes. The NFIP caps building coverage at $250,000, but private flood insurers can offer higher limits for waterfront and high-value homes. We quote both side by side.")},
    {"slug": "palm-beach-gardens", "name": "Palm Beach Gardens", "zips": "33410, 33418",
     "homes": "golf and country club communities, gated neighborhoods and newer construction",
     "focus": "Newer homes built to current Florida code often qualify for strong wind mitigation credits, and higher-value homes need replacement cost, scheduled valuables and higher liability limits reviewed.",
     "flood": "Communities built around lakes and golf course drainage can still flood in heavy rain, so we price flood for every home we quote.",
     "extra": ("Are newer homes in Palm Beach Gardens cheaper to insure?",
               "Often, yes. Homes built to current Florida Building Code usually qualify for larger wind mitigation credits and are easier to place with private carriers. A wind mitigation inspection documents those features so you get the credit.")},
    {"slug": "greenacres", "name": "Greenacres", "zips": "33415, 33463, 33467",
     "homes": "affordable single-family homes, townhomes and villas, many in HOA communities, plus apartments along Jog Road and Lake Worth Road",
     "focus": "Many Greenacres homes were built in the 1970s and 1980s, so the roof's age, a 4-point inspection and a wind mitigation report usually decide which carriers will write the home and at what price. Families also save by bundling home and auto.",
     "flood": "Canals and retention lakes run through many neighborhoods, and heavy summer rain can flood streets even outside mapped high-risk zones, so lower-cost preferred flood policies are worth pricing.",
     "extra": ("Is there an insurance agency near Greenacres?",
               "Yes. Our office at 800 S Congress Ave in West Palm Beach is a short drive from Greenacres. We shop 30+ A-rated carriers for home, auto, flood and business insurance, in English or Spanish, and most clients never need to visit.")},
    {"slug": "palm-springs", "name": "Palm Springs", "zips": "33406, 33461",
     "homes": "older single-family homes and condos in a village right next to our office on Congress Avenue",
     "focus": "A lot of Palm Springs homes predate modern Florida building codes, so we check the roof's age, order a 4-point inspection when a carrier requires one, and look for every wind mitigation credit. Renters and condo owners need their own policies too.",
     "flood": "Canals connect much of the village, and low spots flood in heavy rain, so we quote NFIP and private flood for every home.",
     "extra": ("Where is the closest insurance office to Palm Springs, FL?",
               "Floridian Policy Pros is at 800 S Congress Ave, Suite B, in West Palm Beach, minutes from the Village of Palm Springs. We're open 9 AM to 5 PM every day. Call 561-777-0777 or stop by.")},
    {"slug": "riviera-beach", "name": "Riviera Beach", "zips": "33404, 33407",
     "homes": "single-family homes on the mainland, oceanfront condos on Singer Island, and marina and waterfront properties",
     "focus": "Singer Island condo owners need an HO-6 policy that fits the association's master policy, and coastal homes face higher wind rates, so roof type, opening protection and the hurricane deductible matter. Boat owners can add boat insurance through us too.",
     "flood": "Oceanfront and Intracoastal properties can face storm surge and need flood coverage, sometimes above the NFIP's $250,000 building limit. We quote NFIP and private flood side by side.",
     "extra": ("What insurance does a Singer Island condo need?",
               "Most condo owners need an HO-6 policy for interior walls, fixtures, belongings, liability and loss assessment, plus flood coverage for their unit. The right amounts depend on the association's master policy, so we read it first.")},
    {"slug": "delray-beach", "name": "Delray Beach", "zips": "33444, 33445, 33446, 33483, 33484",
     "homes": "historic homes near downtown and Atlantic Avenue, coastal condos, and large 55+ and golf communities west of I-95",
     "focus": "Older homes near the coast often need a 4-point inspection and a roof review, while 55+ community owners usually need an HO-6 or villa policy matched to the association's coverage. A current wind mitigation report can lower the wind portion of the premium.",
     "flood": "East of I-95, homes near the Intracoastal and canals can sit in higher-risk flood zones. West Delray communities are often in lower-risk zones where preferred flood rates are affordable.",
     "extra": ("Can retirees in Delray Beach lower their home insurance?",
               "Often, yes. A wind mitigation inspection, the right hurricane deductible and bundling home and auto are the main levers, and we compare 30+ carriers at every renewal instead of letting the policy auto-renew.")},
    {"slug": "boca-raton", "name": "Boca Raton", "zips": "33428, 33431, 33432, 33433, 33434, 33486, 33487, 33496, 33498",
     "homes": "high-value single-family homes, gated golf and country club communities, waterfront estates and coastal condos",
     "focus": "Higher-value homes need replacement cost set correctly, scheduled jewelry and art, higher liability limits and often an umbrella policy. Some carriers specialize in high-value Florida homes, and we compare them alongside standard carriers.",
     "flood": "Waterfront and east Boca homes often need high-limit flood options above the NFIP's $250,000 building limit, which private flood insurers can provide.",
     "extra": ("Do high-value homes in Boca Raton need special insurance?",
               "Usually. Homes above standard coverage limits are often better served by carriers that specialize in high-value homes, with guaranteed or extended replacement cost, valuables coverage and higher liability limits. We quote them side by side with standard carriers.")},
]

METROS = [
    {"slug": "miami-dade", "name": "Miami-Dade", "zips": "331xx, 330xx", "remote": True, "area": "Miami-Dade County, FL",
     "homes": "high-rise and mid-rise condos, older concrete-block single-family homes, and newer townhome communities from Homestead to Aventura",
     "focus": "Miami-Dade is in Florida's High-Velocity Hurricane Zone, the strictest part of the state building code, so impact-rated windows and doors, roof-to-wall connections and the roof's age drive most of the price. Many owners are Citizens policyholders looking for a private carrier, and condo owners need an HO-6 policy that matches what the association's master policy leaves to them.",
     "flood": "Coastal storm surge, king tides and heavy summer rain all cause flooding here, and many homes sit in mapped high-risk zones where a lender requires flood coverage. We quote NFIP and private flood side by side.",
     "extra": ("What does condo insurance cover in Miami-Dade?",
               "An HO-6 policy covers what the association's master policy does not: usually interior finishes, cabinets, flooring, your belongings, loss assessments and your personal liability. We read your association's coverage first so the HO-6 fills the actual gap.")},
    {"slug": "broward", "name": "Broward County", "zips": "330xx, 333xx", "remote": True, "area": "Broward County, FL",
     "homes": "canal-front homes in Fort Lauderdale and Hollywood, large condo buildings along the coast, and suburban communities from Pembroke Pines to Coral Springs",
     "focus": "Broward is also in the High-Velocity Hurricane Zone, so wind mitigation features and roof age matter as much as in Miami-Dade. A current wind mitigation inspection is often the single biggest discount available, and many Citizens policyholders here qualify to move to a private carrier.",
     "flood": "Hundreds of miles of canals and a low, flat landscape mean flood risk reaches well inland. Homes outside high-risk zones often get lower-cost preferred flood rates, so it is worth pricing even when the lender does not require it.",
     "extra": ("Can I leave Citizens in Broward County?",
               "Often, yes. Citizens is meant to be the insurer of last resort, and private carriers are writing again in Broward. If your roof and wind mitigation features qualify, we compare private options against your Citizens renewal so you can decide.")},
    {"slug": "orlando", "name": "Orlando", "zips": "328xx", "remote": True, "area": "Orlando and Orange County, FL",
     "homes": "single-family homes in planned communities, townhomes, and a large share of rental and vacation properties",
     "focus": "Inland homes still face hurricane wind, but rates are usually lower than on the coast. Owners of rentals and short-term rental homes need a landlord (DP-3) or specialty policy rather than a standard homeowners policy, and Florida policies only include sinkhole coverage if you add it.",
     "flood": "Hurricane Ian in 2022 flooded neighborhoods across the Orlando area that were far from the coast and outside high-risk flood zones, which is why we price flood for inland homes too.",
     "extra": ("Does home insurance in Orlando cover sinkholes?",
               "Florida homeowners policies must cover catastrophic ground cover collapse, but broader sinkhole loss coverage is optional and has to be added. We show you the price of adding it so you can decide.")},
    {"slug": "tampa", "name": "Tampa", "zips": "336xx", "remote": True, "area": "Tampa and Hillsborough County, FL",
     "homes": "historic bungalows in older neighborhoods, waterfront homes on the bay, and fast-growing suburbs to the east and south",
     "focus": "Tampa Bay's shallow, funnel-shaped bay makes storm surge a major risk, as Hurricanes Helene and Milton showed in 2024. Hillsborough is also part of the region where sinkholes are most common, so the optional sinkhole endorsement deserves a look, and older homes need a 4-point inspection to qualify with many carriers.",
     "flood": "Surge from the Gulf and the bay can reach far inland, and many waterfront homes need flood limits above the NFIP's $250,000 building cap. We quote NFIP and private flood, including higher limits.",
     "extra": ("Why is flood insurance so important in Tampa?",
               "Tampa Bay amplifies storm surge, and homeowners policies never cover flood. After the 2024 storms, many Tampa homeowners found their losses were flood, not wind. A flood policy has a 30-day waiting period for most new NFIP policies, so it has to be in place before a storm forms.")},
    {"slug": "jacksonville", "name": "Jacksonville", "zips": "322xx", "remote": True, "area": "Jacksonville and Duval County, FL",
     "homes": "riverfront homes along the St. Johns River, beach communities, older homes in the urban core, and large suburban developments",
     "focus": "Northeast Florida usually sees lower wind rates than South Florida, so home insurance is often more affordable here, but the roof's age and a 4-point inspection on older homes still decide which carriers will write the policy.",
     "flood": "The St. Johns River and its tributaries flood during strong storms; Hurricane Irma in 2017 pushed record flooding into downtown Jacksonville. River and coastal homes should price flood every year.",
     "extra": ("Is home insurance cheaper in Jacksonville than in South Florida?",
               "Usually, yes, because hurricane wind risk is lower than in Miami or Palm Beach. Price still depends on the roof, construction, distance to water and your deductible, so we compare several carriers to find the best fit.")},
]

for c in CITIES + METROS:
    path = "/insurance-agency/" + c["slug"]
    remote = c.get("remote", False)
    n = c["name"]
    faqs = [
        (f"Can a Florida agency outside {n} insure me?" if remote else f"Is there a local insurance agency serving {n}?",
         (f"Yes. Floridian Policy Pros is a licensed Florida independent insurance agency. Our office is in West Palm Beach, and we serve {n} clients by phone, text, email and online. We shop 30+ A-rated carriers for home, flood, auto and business insurance. Call 561-777-0777." if remote else
          f"Yes. Floridian Policy Pros is a licensed independent insurance agency at 800 S Congress Ave in West Palm Beach that serves {n} and all of Palm Beach County. We shop 30+ A-rated carriers for home, flood, auto and business insurance. Call 561-777-0777.")),
        (f"How much is homeowners insurance in {n}?",
         "Price depends on the home's age, roof, construction, wind mitigation features, distance to the coast, deductible and claims history. The fastest way to know is a side-by-side quote from several carriers, which we prepare at no cost."),
        (f"Do I need flood insurance in {n}?",
         "Homeowners policies do not cover flood. If your lender requires it you must carry it, and Citizens policyholders must carry flood coverage by January 1, 2027. Even outside high-risk zones, a flood quote is worth getting because many claims come from lower-risk areas."),
        c["extra"],
        ("Do you offer service in Spanish?", "Yes. Se habla español. You can get your quote and service entirely in Spanish."),
    ] + c.get("more_faqs", [])
    page(path, f"{n} FL Home, Auto & Flood Insurance Agency",
         f"Home, auto, flood and business insurance in {n}, FL. A licensed {'Florida' if remote else 'local'} agent compares 30+ A-rated carriers. Free quotes: 561-777-0777.",
         f"{n} Home, Auto, Flood & Business Insurance",
         f"Homeowners, flood, auto and business insurance for {n}, compared across 30+ A-rated carriers by a licensed Florida agent" + (", by phone, text and online." if remote else " in West Palm Beach."),
         f"""
<p class="answer"><strong>In short:</strong> Floridian Policy Pros is a licensed independent insurance agency that serves {n} {"by phone, text and online from our office at" if remote else "from our office at"} {ADDRESS}. We compare 30+ A-rated carriers for homeowners, flood, auto and business insurance, we're open 7 days, and we speak English and Spanish. Call {PHONE} for a free quote.</p>
<h2>Insurance for {n} homes, cars and businesses</h2>
<p>{n} has {c["homes"]}. {c["focus"]}</p>
<h3>Flood insurance in {n}</h3>
<p>{c["flood"]} <a href="/flood-insurance">More about flood insurance</a>.</p>
<h3>Homeowners insurance in {n}</h3>
<p>We compare {n} homeowners insurance quotes from 30+ carriers, check every wind mitigation credit your home qualifies for, and show you the hurricane deductible options side by side. <a href="/homeowners-insurance">More about homeowners insurance</a>.</p>
<h3>Car insurance in {n}</h3>
<p>{n} drivers need Florida PIP and property damage liability at minimum, but bodily injury and uninsured motorist coverage are what protect you after a serious crash. We quote car insurance in {n} with several carriers at once and look for bundle, safe driver and multi-car discounts. <a href="/auto-insurance">More about auto insurance</a>.</p>
<h3>Business insurance in {n}</h3>
<p>Contractors, shops, offices and service businesses in {n} can get general liability, commercial auto, workers' compensation and commercial property quoted together, often the same day. <a href="/business-insurance">More about business insurance</a>.</p>
<div class="grid">
<a class="card" href="/homeowners-insurance"><h3>Homeowners</h3><p>Hurricane coverage, replacement cost and wind mitigation credits.</p></a>
<a class="card" href="/flood-insurance"><h3>Flood</h3><p>NFIP and private flood, high-limit options, same-day binding available.</p></a>
<a class="card" href="/auto-insurance"><h3>Auto</h3><p>Florida PIP plus the liability and uninsured motorist coverage that protects you.</p></a>
<a class="card" href="/business-insurance"><h3>Business</h3><p>General liability, commercial auto and workers' comp.</p></a>
</div>
{c.get("deep", "")}<h2>{n} quick facts</h2>
<table class="facts">
<tr><th>Area served</th><td>{c["area"] if remote else n + ", FL (ZIP codes " + c["zips"] + ") and all of Palm Beach County"}</td></tr>
<tr><th>{"Office" if remote else "Nearest office"}</th><td>{ADDRESS}{" (we serve you by phone, text and online)" if remote else ""}</td></tr>
<tr><th>Phone</th><td><a href="{TEL}">{PHONE}</a></td></tr>
<tr><th>Hours</th><td>{HOURS}</td></tr>
<tr><th>Carriers</th><td>30+ A-rated insurance companies</td></tr>
<tr><th>Languages</th><td>English, Spanish</td></tr>
<tr><th>License</th><td>{LICENSE}</td></tr>
</table>
""", faqs=faqs, form="city-" + c["slug"], kicker=f"Serving {n}",
         crumbs=[("/", "Home"), ("/florida-insurance", "Florida") if remote else ("/areas-we-serve", "Areas we serve"), (path, n)],
         extra_schema=[{"@type": "Service", "@id": SITE + path + "#service", "name": f"Insurance agency services in {n}, FL",
                        "serviceType": "Insurance agency", "provider": {"@id": ORG_ID},
                        "areaServed": {"@type": "City", "name": f"{n}, Florida"}}],
         sitemap_priority="0.8")

page("/florida-insurance", "Florida Home, Flood & Auto Insurance Agency | Statewide",
     "Licensed Florida agency quoting home, flood, condo, auto and business insurance statewide. Compare 30+ A-rated carriers. Call 561-777-0777.",
     "Florida Home, Flood, Auto and Business Insurance",
     "A licensed Florida independent agency that quotes clients anywhere in the state, by phone, text or online, in English or Spanish.",
     f"""
<p class="answer"><strong>In short:</strong> Floridian Policy Pros is a licensed Florida insurance agency ({LICENSE}). Our license covers the whole state, so we quote homeowners, flood, condo, auto and business insurance for clients from Pensacola to Key West. Most clients never need to visit: you can <a href="{QUOTE_URL}">start a quote online</a>, send a photo of your current policy, or call {PHONE}.</p>
<h2>What we quote across Florida</h2>
<div class="grid">
<a class="card" href="/homeowners-insurance"><h3>Florida homeowners insurance</h3><p>Hurricane coverage, roof-age rules, wind mitigation credits and Citizens alternatives.</p></a>
<a class="card" href="/flood-insurance"><h3>Florida flood insurance</h3><p>NFIP and private flood side by side, including the Citizens flood requirement.</p></a>
<a class="card" href="/auto-insurance"><h3>Florida auto insurance</h3><p>PIP, property damage liability, bodily injury and uninsured motorist coverage.</p></a>
<a class="card" href="/business-insurance"><h3>Florida business insurance</h3><p>General liability, commercial auto, workers' comp and commercial property.</p></a>
</div>
<h2>Local pages for Florida metros</h2>
<p><a href="/insurance-agency/miami-dade">Miami-Dade</a> · <a href="/insurance-agency/broward">Broward County</a> · <a href="/insurance-agency/orlando">Orlando</a> · <a href="/insurance-agency/tampa">Tampa</a> · <a href="/insurance-agency/jacksonville">Jacksonville</a> · <a href="/areas-we-serve">Palm Beach County cities</a></p>
<h2>Florida insurance questions, answered</h2>
<ul>
<li><a href="/blog/florida-flood-zones">What is my Florida flood zone, and do I need flood insurance?</a></li>
<li><a href="/blog/condo-insurance-florida">What condo insurance (HO-6) do I need in Florida?</a></li>
<li><a href="/blog/florida-auto-insurance-requirements">What car insurance does Florida require?</a></li>
<li><a href="/blog/home-insurance-renewal-increase-florida">Why did my Florida home insurance go up at renewal?</a></li>
<li><a href="/blog/leaving-citizens-insurance-florida">How to leave Citizens Property Insurance</a></li>
<li><a href="/blog/citizens-flood-insurance-requirement">Does Citizens require flood insurance?</a></li>
<li><a href="/blog/roof-age-home-insurance-florida">How old can a roof be for insurance in Florida?</a></li>
<li><a href="/blog/wind-mitigation-inspection-florida">What a wind mitigation inspection saves</a></li>
<li><a href="/blog/4-point-inspection-florida">What a 4-point inspection checks</a></li>
<li><a href="/blog/hurricane-deductible-florida">How Florida hurricane deductibles work</a></li>
<li><a href="/blog/hurricane-insurance-checklist-florida">Hurricane insurance checklist</a></li>
</ul>
<h2>How a statewide quote works</h2>
<ol>
<li>Start online or call {PHONE}. Tell us the property or vehicles and your current coverage.</li>
<li>Send a photo or PDF of your current declarations page if you have one.</li>
<li>We compare 30+ A-rated carriers and send you the options side by side.</li>
<li>You choose. We bind the policy and send your documents by email.</li>
</ol>
<h2>Florida insurance rules every homeowner should know</h2>
<table class="facts">
<tr><th>Roof age (s. 627.7011)</th><td>Insurers cannot refuse to write or renew a home only because its roof is under 15 years old, and must accept an inspection showing 5+ years of useful life on older roofs. <a href="/blog/roof-age-home-insurance-florida">Roof age guide</a></td></tr>
<tr><th>Hurricane deductible (s. 627.701)</th><td>Usually 2%, 5% or 10% of dwelling coverage, applied once per calendar year. <a href="/blog/hurricane-deductible-florida">Examples</a></td></tr>
<tr><th>Claim deadlines (s. 627.70132)</th><td>New or reopened property claims must generally be reported within 1 year of the loss, supplemental claims within 18 months.</td></tr>
<tr><th>Wind mitigation credits (s. 627.0629)</th><td>Insurers must offer discounts for proven wind-resistant features such as roof straps and opening protection. <a href="/blog/wind-mitigation-inspection-florida">Wind mitigation guide</a></td></tr>
<tr><th>Citizens 20% rule</th><td>A home is not eligible for Citizens if a private carrier offers comparable coverage within 20% of the Citizens price. <a href="/blog/leaving-citizens-insurance-florida">Leaving Citizens</a></td></tr>
<tr><th>Citizens flood requirement</th><td>Every Citizens personal residential policy needs flood coverage at renewals from January 1, 2027. <a href="/blog/citizens-flood-insurance-requirement">Deadlines</a></td></tr>
<tr><th>Auto minimums</th><td>$10,000 PIP and $10,000 property damage liability. <a href="/auto-insurance">What we recommend instead</a></td></tr>
</table>
<p class="note">Summaries only; statutes and carrier rules have details and exceptions.</p>
<h2>Why the same home gets different prices across Florida</h2>
<p>Florida carriers price homes by distance to the coast, wind zone, roof age and shape, building code era and local claim history. A newer concrete-block home built under the 2002 Florida Building Code inland in Orange County can cost a fraction of an older shingle-roof home near the coast in Miami-Dade or Broward. Carriers also open and close to new business by county, so the right carrier in Tampa may not be writing in Palm Beach this month. Shopping 30+ carriers is how we find who is competitive for your exact address.</p>
<h2>Business insurance anywhere in Florida</h2>
<p>We quote commercial coverage statewide, with industry guides for <a href="/business-insurance/contractors">contractors</a>, <a href="/business-insurance/restaurants">restaurants</a>, <a href="/business-insurance/retail-stores">retail stores</a>, <a href="/business-insurance/warehouses">warehouses</a> and <a href="/business-insurance/offices">offices</a>. Florida construction businesses with even one employee generally need workers' compensation, and most commercial property policies exclude flood.</p>
<h2>Our office</h2>
<p>Our office is at {ADDRESS}. {HOURS}. Clients outside Palm Beach County are served by phone, text, email and online. Se habla español: <a href="/seguro-en-espanol">seguros en español</a>. For storm season planning, see our <a href="/blog/hurricane-insurance-west-palm-beach">hurricane insurance guide</a>.</p>
""",
     faqs=[
        ("Can a West Palm Beach agency insure my home in another Florida city?",
         "Yes. A Florida agency license is statewide. As long as the carrier writes in your county, we can quote and bind your policy anywhere in Florida, by phone and online."),
        ("Is flood insurance required in Florida?",
         "Your lender requires it if the home is in a high-risk flood zone. Citizens policyholders must also carry flood coverage under the phased requirement that reaches all Citizens policies by January 1, 2027. Homeowners policies never cover flood."),
        ("How can I lower my Florida home insurance?",
         "The biggest levers are a current wind mitigation inspection, a newer roof, a higher hurricane deductible you can afford, bundling home and auto, and comparing carriers at every renewal. We check all of them on each quote."),
        ("What auto insurance is required in Florida?",
         "Florida requires $10,000 of personal injury protection (PIP) and $10,000 of property damage liability. Bodily injury and uninsured motorist coverage are optional but strongly recommended."),
        ("Do you offer service in Spanish anywhere in Florida?", "Yes. Se habla español, by phone, text, email and online."),
     ],
     kicker="Serving all of Florida", crumbs=[("/", "Home"), ("/florida-insurance", "Florida")],
     extra_schema=[{"@type": "Service", "@id": SITE + "/florida-insurance#service", "name": "Insurance agency services in Florida",
                    "serviceType": "Insurance agency", "provider": {"@id": ORG_ID},
                    "areaServed": {"@type": "State", "name": "Florida"}}],
     sitemap_priority="0.9")

page("/areas-we-serve", "Areas We Serve in Palm Beach County | Floridian Policy Pros",
     "Insurance agency serving West Palm Beach, Boca Raton, Delray Beach, Boynton Beach, Wellington, Jupiter and all of Palm Beach County. Call 561-777-0777.",
     "Areas We Serve in Palm Beach County",
     "A licensed local agency in West Palm Beach serving homeowners, drivers and businesses across Palm Beach County and Florida.",
     "<div class=\"grid\">" + "".join(f'<a class="card" href="/insurance-agency/{c["slug"]}"><h3>{c["name"]}</h3><p>ZIP {c["zips"].split(",")[0]} and nearby</p></a>' for c in CITIES)
     + '<a class="card" href="/"><h3>West Palm Beach</h3><p>Our home office at 800 S Congress Ave</p></a></div>'
     + "<p>We also serve Lantana, Lake Clarke Shores, Loxahatchee, Tequesta and <a href=\"/florida-insurance\">clients across Florida</a>. Call " + PHONE + ".</p>",
     form="areas", kicker="Service area", crumbs=[("/", "Home"), ("/areas-we-serve", "Areas we serve")], sitemap_priority="0.7")

# ---------------------------------------------------------------- Privacy
page("/privacy", "Privacy Policy | Floridian Policy Pros",
     "How Floridian Policy Pros collects, uses and protects your information.",
     "Privacy Policy", "How we handle your information.",
     f"""
<p>Floridian Policy Pros collects the information you choose to give us, such as your name, contact details and the details needed to quote insurance, when you call, email, visit our office or use our online quote or client center. We use it to quote, place and service your insurance and to contact you about your policies.</p>
<p>We share your information with insurance companies and service providers only as needed to quote, place and service your coverage, or when the law requires it. We do not sell your personal information.</p>
<p>Online quotes and the client center are provided through our agency management partner and are subject to that provider's privacy terms.</p>
<p>Questions or requests about your information: call {PHONE} or email <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
<p class="note">Last updated {TODAY}.</p>
""", kicker="Privacy", hero_buttons=False, sitemap_priority="0.2")

# ---------------------------------------------------------------- 404 (not in sitemap)
page("/404", "Page Not Found | Floridian Policy Pros", "This page was not found. Call 561-777-0777 or visit our home page.",
     "Page not found", "Sorry, that page moved. Try one of these instead.",
     """<div class="grid"><a class="card" href="/"><h3>Home</h3></a><a class="card" href="/homeowners-insurance"><h3>Homeowners</h3></a><a class="card" href="/flood-insurance"><h3>Flood</h3></a><a class="card" href="/auto-insurance"><h3>Auto</h3></a></div>""",
     kicker="404", sitemap_priority=None)

# ---------------------------------------------------------------- sitemap, robots, llms.txt, headers, redirects
urls = "\n".join(f"  <url><loc>{SITE}{p if p != '/' else '/'}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>"
                 for p, t, d, pr in PAGES if pr)
(OUT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n')
(OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\n# AI assistants are welcome to read and cite this site\nUser-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: ChatGPT-User\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Claude-User\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\nUser-agent: Applebot-Extended\nAllow: /\nUser-agent: Bingbot\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
links = "\n".join(f"- [{t}]({SITE}{p}): {d}" for p, t, d, pr in PAGES if pr)
(OUT / "llms.txt").write_text(f"""# Floridian Policy Pros

> Independent insurance agency in West Palm Beach, Florida. Shops 30+ A-rated carriers for homeowners, flood, auto and business insurance across Palm Beach County. Se habla español.

- Name: Floridian Policy Pros
- Type: Independent insurance agency (Florida agency license L110695; licensed agent Carlos Sevilla)
- Address: {ADDRESS}
- Phone: {PHONE}
- Email: {EMAIL}
- Hours: Monday to Sunday, 9 AM to 5 PM
- Languages: English, Spanish
- Founded: 2020
- Carriers: 30+ A-rated insurance companies (independent agency)
- Coverage: homeowners, flood (NFIP and private, LiDAR elevation rating, same-day binding available), auto, condo, renters, business (general liability, commercial auto, workers' compensation), boat, motorcycle, RV, life
- Service area: West Palm Beach, Wellington, Royal Palm Beach, Greenacres, Lake Worth Beach, Lantana, Boynton Beach, Delray Beach, Boca Raton, Palm Beach Gardens, Jupiter and all of Palm Beach County; clients across Florida
- Online quote: {QUOTE_URL}

## Pages
{links}
""")
(OUT / "_headers").write_text("https://:project.pages.dev/*\n  X-Robots-Tag: noindex\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/img/*\n  Cache-Control: public, max-age=2592000\n")
# Old WordPress URLs that should land on the matching new page.
(OUT / "_redirects").write_text("""/contact /contact-us 301
/home / 301
/index.php / 301
/wp-sitemap.xml /sitemap.xml 301
/floodquote /flood-insurance 301
/floodquote/ /flood-insurance 301
/top-5-common-myths-about-homeowners-insurance /homeowners-insurance 301
/top-5-common-myths-about-homeowners-insurance/ /homeowners-insurance 301
/understanding-homeowners-insurance-a-comprehensive-guide /homeowners-insurance 301
/understanding-homeowners-insurance-a-comprehensive-guide/ /homeowners-insurance 301
/feed /blog 301
/feed/ /blog 301
/category/* /blog 301
/request-a-quote /contact-us#quote 301
/get-a-quote /contact-us#quote 301
/terms /privacy 301
/privacy-policy /privacy 301
/flood /flood-insurance 301
/auto /auto-insurance 301
/review https://g.page/r/CQSdbFe48xNYEBM/review 302
/resena https://g.page/r/CQSdbFe48xNYEBM/review 302
""")
# IndexNow (Bing, Yandex, Seznam, Naver): public key file proves we own the host.
INDEXNOW_KEY = "2b47ba560a9d2a22c01b2c6bb2f149eb"
(OUT / f"{INDEXNOW_KEY}.txt").write_text(INDEXNOW_KEY)
print(f"Built {len(PAGES)} pages into {OUT}")
