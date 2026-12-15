"""Build bbrc/assets/packets/BBRC-Defendant-Pages.pdf.

The defendant's Sun Surety pages, sent to the defendant by /api/bond after
/defendant is submitted:

  page 1   Defendant acknowledgment (court appearance and bond conditions).
           Drawn here. Its wording is the acknowledgment the defendant form
           already shows (defendant.html ACK), plus one line acknowledging the
           Bail Bond Agreement that follows.
  page 2-5 Sun Surety Bail Bond Agreement (SSIC-AGMT), copied unchanged from
           BBRC-Rebuilt-standard.pdf pages 6-9. Page 2 carries the
           "Defendant  Sign / Print" block.

Field positions for both pages live in bbrc/functions/api/esign.js
(PACKETS.defendant_pages / DEF_FIELDS). If you move anything on page 1 here,
move the matching numbers there.

Run:  python3 bbrc-tools/build_defendant_pages.py
"""
import io, os, textwrap
from pypdf import PdfReader, PdfWriter
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PK = os.path.join(ROOT, "bbrc", "assets", "packets")
SRC = os.path.join(PK, "BBRC-Rebuilt-standard.pdf")
OUT = os.path.join(PK, "BBRC-Defendant-Pages.pdf")

ACK = ("I am applying to Sun Surety Insurance Company, through Bail Bond Release Center of the Palm Beaches, Inc., "
       "for a bail bond. Everything I have entered is true, complete and correct, and I understand it is being relied on to "
       "decide whether to write the bond. I understand that intentionally giving false or misleading material information, "
       "or intentionally leaving out material information, is a crime under section 903.035, Florida Statutes (up to a "
       "felony of the third degree), and can result in the bond being revoked and my being returned to custody. I agree to appear "
       "at every court date required, to tell Bail Bond Release Center immediately if I move or change my phone number, and "
       "not to leave the State of Florida without written consent. I understand the surety may apprehend and surrender me as "
       "the law allows. An asset, identity and background search may be run to verify what I have stated here.")
AGMT = ("I have received the Sun Surety Bail Bond Agreement on the following pages, I have read all four pages, and I am "
        "signing it as Defendant.")

# Rows of the case block: (label, field id). y is the top of each rule, in points from the page top.
ROWS = [("Defendant", "dp_def_name"), ("Date of birth", "dp_dob"), ("Case / booking no.", "dp_case"),
        ("Court and county", "dp_court"), ("Charges", "dp_charges"), ("Next court date", "dp_next_court"),
        ("Bond amount", "dp_bond"), ("Power of attorney no.", "dp_power"), ("Co-signer (indemnitor)", "dp_indem"),
        ("Premium receipt no.", "dp_receipt")]
ROW_TOP, ROW_STEP, LABEL_X, VALUE_X, RULE_END = 196, 22, 54, 196, 558
SIG_RULE = 640       # signature rule, points from top
PRINT_RULE = 672     # printed name rule
DATE_X = 372         # date rule starts here on the signature row


def page_one():
    buf = io.BytesIO()
    W, H = letter
    c = canvas.Canvas(buf, pagesize=letter)
    y = lambda top: H - top          # reportlab counts from the bottom
    c.setFont("Helvetica-Bold", 11); c.drawString(54, y(52), "BAIL BOND RELEASE CENTER")
    c.setFont("Helvetica", 8.5)
    c.drawString(54, y(64), "800 S. Congress Ave, West Palm Beach, FL 33406  ·  (561) 623-7777  ·  bailbondreleasecenter@gmail.com")
    c.drawString(54, y(75), "Carlos Sevilla  ·  FL Bail Agent Lic. #P204302  ·  Surety: Sun Surety Insurance Company")
    c.setLineWidth(.8); c.line(54, y(84), 558, y(84))
    c.setFont("Helvetica-Bold", 13)
    c.drawCentredString(W / 2, y(116), "DEFENDANT ACKNOWLEDGMENT")
    c.setFont("Helvetica-Bold", 10)
    c.drawCentredString(W / 2, y(132), "Court Appearance and Bond Conditions")
    c.setFont("Helvetica", 8.5)
    c.drawString(54, y(160), "Filled in from your application. If anything below is wrong, call (561) 623-7777 before you sign.")
    c.setLineWidth(.5)
    for i, (label, _) in enumerate(ROWS):
        top = ROW_TOP + i * ROW_STEP
        c.setFont("Helvetica-Bold", 8.6); c.drawString(LABEL_X, y(top - 2), label)
        c.line(VALUE_X, y(top), RULE_END, y(top))
    t = ROW_TOP + len(ROWS) * ROW_STEP + 14
    c.setFont("Helvetica", 9)
    for para in (ACK, AGMT):
        for ln in textwrap.wrap(para, 118):
            c.drawString(54, y(t), ln); t += 12.2
        t += 8
    c.setFont("Helvetica-Bold", 8.6)
    c.drawString(54, y(SIG_RULE - 40), "FLORIDA: Intentionally giving false or misleading material information, or leaving out material")
    c.drawString(54, y(SIG_RULE - 29), "information, is a crime under s. 903.035, Fla. Stat. (up to a felony of the third degree).")
    c.setLineWidth(.6)
    c.line(54, y(SIG_RULE), 330, y(SIG_RULE)); c.line(DATE_X, y(SIG_RULE), 558, y(SIG_RULE))
    c.line(54, y(PRINT_RULE), 330, y(PRINT_RULE))
    c.setFont("Helvetica", 7.6)
    c.drawString(54, y(SIG_RULE + 10), "Signature of Defendant"); c.drawString(DATE_X, y(SIG_RULE + 10), "Date")
    c.drawString(54, y(PRINT_RULE + 10), "Printed name of Defendant")
    c.setFont("Helvetica", 7)
    c.drawString(54, y(760), "BBRC-DEF-ACK (12/2026)")
    c.showPage(); c.save()
    return buf.getvalue()


def main():
    w = PdfWriter()
    for p in PdfReader(io.BytesIO(page_one())).pages:
        w.add_page(p)
    src = PdfReader(SRC)
    for i in (5, 6, 7, 8):          # Bail Bond Agreement, 4 pages (source pages 9-12)
        w.add_page(src.pages[i])
    w.add_metadata({"/Title": "BBRC Defendant Pages - Acknowledgment + Bail Bond Agreement"})
    with open(OUT, "wb") as fh:
        w.write(fh)
    print("wrote", OUT, len(w.pages), "pages")


if __name__ == "__main__":
    main()
