"""V14 dry run, step 2: stamps the field list from preview_fields.mjs onto the
packet PDF the way BoldSign places it (bounds are 96-DPI px from the page top,
text top-aligned). Signature and date boxes are outlined, not signed.
Nothing is sent anywhere.
  python3 bbrc-tools/render_preview.py <packet-file.pdf> <source pages csv> fields.json out.pdf [watermark]
"""
import io, json, sys
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.lib.colors import Color

src, pages, fields_file, out = sys.argv[1:5]
mark = sys.argv[5] if len(sys.argv) > 5 else "PREVIEW - NOT SENT - FAKE SSN"
pages = [int(p) for p in pages.split(",")]
fields = json.load(open(fields_file))["fields"]
rd = PdfReader(src)
w = PdfWriter()
K = 72 / 96
for i, sp in enumerate(pages, start=1):
    page = rd.pages[sp - 1]
    W, H = float(page.mediabox.width), float(page.mediabox.height)
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(W, H))
    c.setFillColor(Color(0.85, 0.1, 0.1, alpha=0.5)); c.setFont("Helvetica-Bold", 9)
    c.drawString(20, H - 14, mark)
    for f in fields:
        if f["pageNumber"] != i: continue
        b = f["bounds"]; x, top, bw, bh = b["x"] * K, b["y"] * K, b["width"] * K, b["height"] * K
        t = f["fieldType"]
        if t in ("Signature", "DateSigned", "Initial"):
            c.setStrokeColor(Color(0.1, 0.3, 0.9)); c.setDash(2, 2)
            c.rect(x, H - top - bh, bw, bh)
            c.setFillColor(Color(0.1, 0.3, 0.9)); c.setFont("Helvetica-Oblique", 6)
            c.drawString(x + 2, H - top - bh + 2, "SIGN HERE (BoldSign)" if t != "DateSigned" else "date signed")
            c.setDash()
        elif t == "CheckBox":
            c.setStrokeColor(Color(0.5, 0.5, 0.5)); c.rect(x, H - top - bh, bw, bh)
        elif f.get("value"):
            fs = (f.get("fontSize") or 11) * 0.82
            c.setFillColor(Color(0, 0, 0.55)); c.setFont("Helvetica-Bold" if f["value"] == "X" else "Helvetica", fs)
            c.drawString(x + (1 if f["value"] != "X" else 0.5), H - top - fs, f["value"])
    c.save(); buf.seek(0)
    page.merge_page(PdfReader(buf).pages[0])
    w.add_page(page)
w.write(open(out, "wb"))
print(out, len(pages), "pages")
