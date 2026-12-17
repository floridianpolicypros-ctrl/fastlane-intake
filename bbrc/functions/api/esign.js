/* ============================================================
   BOLDSIGN E-SIGN — send the full executed packet
   ------------------------------------------------------------
   Florida requires the client to hold a copy of what they
   actually signed, so the whole packet goes out as one envelope
   and comes back signed.

   ARCHITECTURE — WHY IT LOOKS LIKE THIS
   1. Fields are positioned by explicit bounds, authored in PDF
      POINTS and converted to BoldSign's 96-DPI pixels on the way
      out (see THE COORDINATE FIX). A text-tag version was built
      first as a way to dodge the unknown unit; once the unit was
      measured, bounds became simpler — values ride inline in the
      same call, so there is no second prefill request to fail.
      The packet PDFs still carry the invisible tags; without
      UseTextTags BoldSign ignores them, and they cost nothing.
   2. The RECEIPT is not in the packet. It is the agency's
      numbered financial record under Fla. Admin. Code 69B-221.120
      and a client must not be able to edit the premium or the
      receipt number. The site already renders a fully stamped
      receipt with receiptPDF(); that PDF is passed as the FIRST
      file and BoldSign concatenates the envelope.
   3. APPLICATION data is prefilled into Textbox fields, not
      burned in, because page 4 has the indemnitor warranting the
      declarations are true. If we mis-read an address off a
      scanned licence they must be able to correct it before
      swearing to it.
   Consequence: this Worker never manipulates a PDF, so it needs
   no PDF library and no build step.

   POST /api/esign
     { action:"ping" }                      -> auth check
     { action:"preview", packet }           -> page count + field ids
     { action:"inspect", documentId }       -> what BoldSign stored
     { action:"signlink", documentId,email} -> re-issue signing link
     { action:"send", packet, signer, mode, data, receiptPdf, consentPdf }

   BOLDSIGN_KEY is a Cloudflare Secret, never logged or returned.
   ============================================================ */

import { coSignersFor, signDateParts } from "./bond.js";
import { DAA_FIELDS } from "./daa-map.js";

const API = "https://api.boldsign.com";

/* The Sun Surety promissory note (source page 13) contains NO interest clause
   in any of its six paragraphs. The 18% lives in BBRC-PN-ADD, which amends
   the note under the note's own paragraph 5 — without it a payment plan is
   silent on interest, and a note silent on interest generally bears none
   until judgment. It ships as a separate file rather than baked in: page 13
   is the LAST page of both plan packets, so appending it puts the addendum
   immediately after the note it amends, which is where it has to be. */
const ADDENDUM = "BBRC-Promissory-Note-Addendum.pdf";

const PACKETS = {
  standard:        { file: "BBRC-Rebuilt-standard.pdf",        label: "Bail Bond Packet",
                     pages: [4, 5, 6, 7, 8, 9, 10, 11, 12] },
  collateral:      { file: "BBRC-Rebuilt-collateral.pdf",      label: "Bail Bond Packet — Collateral",
                     pages: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  plan:            { file: "BBRC-Rebuilt-plan.pdf",            label: "Bail Bond Packet — Payment Plan",
                     pages: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13], addendum: true },
  collateral_plan: { file: "BBRC-Rebuilt-collateral_plan.pdf", label: "Bail Bond Packet — Collateral + Payment Plan",
                     pages: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], addendum: true },

  /* The DEFENDANT application has no tagged packet, because the Sun Surety
     SSIC-DAA we hold is a 12-page SCAN with no extractable text — there is
     nothing to measure field positions against without doing it by eye,
     page by page. So the defendant form renders its own fully-prefilled
     application and sends that as the document.

     The form knows exactly where it drew the signature rule, so it TELLS us
     (sigPage / sigTop) instead of us guessing. That is strictly more
     reliable than a hand-measured map and it cannot drift when the form
     changes: whoever moves the line moves the field with it. */
  defendant:       { clientDoc: true, label: "Defendant Application" },

  /* THE DEFENDANT'S SUN SURETY PAGES. Until Dec 2026 the defendant was only
     ever sent the application above, so no defendant signed anything on the
     Sun Surety paper. This envelope is page 1 a defendant acknowledgment
     (court appearance and bond conditions) and pages 2-5 the Sun Surety Bail
     Bond Agreement, whose page 1 has the "Defendant Sign / Print" block.
     Built by bbrc-tools/build_defendant_pages.py; positions in DEF_FIELDS.
     Sent by /api/bond after /defendant is submitted. */
  defendant_pages: { file: "BBRC-Defendant-Pages.pdf", label: "Defendant Bond Agreement Pages", defPages: true },

  /* V14 item 1: the defendant signs Sun Surety's own paperwork. Pages 1-9 of
     the set (SSIC-DAA 1-3, Fraud Warnings, FL Addendum-D, Bail Bond Agreement
     1-4) always; the promissory note only with a payment plan and the
     collateral receipt + conditions only when collateral is placed. Fields
     come from daa-map.js. Replaces the jsPDF "defendant" document as the
     thing signed and the BBRC acknowledgment + agreement envelope. */
  defendant_daa:   { file: "SSIC-DAA-Defendant-core.pdf", label: "Defendant Application Packet", daa: true,
                     plan: "SSIC-DAA-Defendant-plan.pdf", collateral: "SSIC-DAA-Defendant-collateral.pdf" }

  /* Real-property collateral is deliberately absent. A recordable
     Florida mortgage needs two witnesses and a notary (Fla. Stat.
     689.01, 695.03); e-signing one produces an instrument the
     Clerk will not record, so it must not be sendable by accident. */
};

/* ---------- THE COORDINATE FIX ----------
   BoldSign's bounds are PIXELS AT 96 DPI with a top-left origin. Their
   docs never say so. Measured on the first signed packet: a signature
   sent at y=602 landed at ~456pt down the page, and 456/602 = 0.757,
   i.e. 72/96. Everything we had was rendering at three-quarters scale,
   which is why placement looked close but always high and left.

   All geometry below is authored in PDF POINTS — the same units as
   lines-map.json, which is what we can actually measure and render —
   and converted on the way out. Never hand-convert a coordinate; put
   points in the table and let px() do it. */
const PT_TO_PX = 96 / 72;
const px = v => Math.round(v * PT_TO_PX * 100) / 100;

/* ---------- VERTICAL ALIGNMENT ----------
   BoldSign TOP-aligns text inside the field box. With a 22pt box whose
   bottom sat on the printed rule, every value rendered ~12pt above its
   line — measured on the live document, consistently across all 15
   application fields. So text boxes are short and sit just above the
   rule, which puts the baseline on the line the way a pen would.

   Signatures are different: the image is scaled to fill the box, so it
   wants the taller box and was already landing correctly. */
const TEXT_H  = 14;   // text / date box height, points
const TEXT_UP = 12;   // text box top, points above the rule
const SIG_H   = 22;   // signature box height, points
const SIG_UP  = 22;   // signature box top, points above the rule

/* Keyed by SOURCE page of sunsurety-packet.pdf. Field position is the
   TOP of the box in points from the page top; each box is parked just
   above its printed rule so ink sits on the line. */
/* Signature placement for the two original scanned signature pages.
   These pages were NOT rebuilt, so their geometry is the hand-measured one
   that has been landing correctly - left alone deliberately rather than
   re-derived, because a working signature is not worth risking to tidiness.
   Every field on the application pages (source 4, 5, 6) now comes from
   /assets/packets/field-map.json instead. */
const SIG_FIELDS = {
  8: [
    { id: "indem_sig_1",   x: 145, ruleTop: 624, w: 250, type: "Signature",  required: true },
    { id: "indem_print_1", x: 163, ruleTop: 647, w: 250, fillName: true },
    /* "Signed, sealed and delivered this ___ day of ______, 20__". One
       DateSigned box used to sit on the month blank, so it read "day of
       12/14/2026". BoldSign's date formats cannot print a bare day, month
       name or 2-digit year, so the three parts are filled when the packet
       is sent (sign_day / sign_month / sign_yy from the form). */
    { id: "indem_day_1",   key: "sign_day",   x: 180, ruleTop: 601.5, w: 97 },
    { id: "indem_month_1", key: "sign_month", x: 312, ruleTop: 601,   w: 162 },
    { id: "indem_yr_1",    key: "sign_yy",    x: 493, ruleTop: 600.5, w: 27 }
  ],
  9: [
    /* The agreement's own header was never filled: Defendant, Indemnitor(s)
       and Total Bond Amount went out blank on every packet. Same rules as the
       defendant's copy (DEF_FIELDS page 2); "key" names the data value. */
    { id: "agr9_date",       key: "sign_date",     x: 58,  ruleTop: 202, w: 110 },
    { id: "agr9_defendant",  key: "def_name",      x: 222, ruleTop: 202, w: 340 },
    { id: "agr9_indemnitor", key: "indemnitors",   x: 88,  ruleTop: 224, w: 470 },
    { id: "agr9_power",      key: "poa_number",    x: 103, ruleTop: 246, w: 455 },
    { id: "agr9_bond",       key: "bond_amount",   x: 114, ruleTop: 271, w: 180 },
    { id: "agr9_day",        key: "sign_day",      x: 188, ruleTop: 332.5, w: 116 },
    { id: "agr9_month",      key: "sign_month",    x: 342, ruleTop: 331.5, w: 156 },
    { id: "agr9_yr",         key: "sign_yy",       x: 523, ruleTop: 331, w: 37 },
    /* The agreement has three indemnitor blocks. Each co-signer signs their
       own envelope, in the block for their place on the bond (data.indem_slot
       1, 2 or 3, from /api/bond). Slot 1 is the top right block. */
    { id: "indem_sig_2",   slot: true, type: "Signature", required: true },
    { id: "indem_print_2", slot: true, fillName: true }
  ],

  /* THE PROMISSORY NOTE — source page 13, the last page of a plan packet.

     It carried no fields at all. Every plan packet ever sent therefore came
     back with the note blank and unsigned: no principal, no payment schedule,
     no debtor signature. The unpaid premium was owed on an instrument nobody
     had executed, which is the same failure as the unsigned application page
     and worse in consequence, because the note is the only thing that makes
     the balance collectable after the bond is discharged.

     Positions are measured off the printed rules of the rebuilt packet and
     expressed in points from the page top, the same convention as the two
     blocks above. Payments #2 to #4 are left for the caller to fill: a plan
     that uses one instalment must not show three blank promises to pay. */
  13: [
    { id: "note_amount",    x:  35, ruleTop: 136, w: 132 },
    { id: "note_date",      x: 460, ruleTop: 139, w:  85 },
    { id: "note_power",     x:  78, ruleTop: 156, w:  90 },
    { id: "note_city",      x: 416, ruleTop: 160, w:  73 },
    { id: "note_state",     x: 521, ruleTop: 160, w:  23 },
    { id: "note_payee",     x: 105, ruleTop: 194, w: 253 },
    { id: "note_words",     x:  35, ruleTop: 205, w: 180 },
    { id: "note_sum",       x: 220, ruleTop: 205, w:  28 },
    { id: "note_defendant", x: 423, ruleTop: 205, w: 158 },
    { id: "pay1_amt",       x: 227, ruleTop: 251, w:  83 },
    { id: "pay1_date",      x: 393, ruleTop: 251, w:  98 },
    { id: "pay2_amt",       x: 227, ruleTop: 262, w:  83 },
    { id: "pay2_date",      x: 393, ruleTop: 262, w:  98 },
    { id: "pay3_amt",       x: 227, ruleTop: 274, w:  83 },
    { id: "pay3_date",      x: 393, ruleTop: 274, w:  98 },
    { id: "pay4_amt",       x: 227, ruleTop: 286, w:  83 },
    { id: "pay4_date",      x: 393, ruleTop: 286, w:  98 },
    { id: "note_print",     x: 282, ruleTop: 620, w: 287, fillName: true },
    { id: "note_sig",       x: 282, ruleTop: 654, w: 173, type: "Signature",  required: true },
    { id: "note_date_sig",  x: 547, ruleTop: 654, w:  42, type: "DateSigned", required: true }
  ]
};

/* Indemnitor blocks on the Bail Bond Agreement (source page 9), measured
   off the printed Sign / Print rules. */
const AGR_SLOTS = {
  1: { sig: { x: 367, ruleTop: 372,   w: 195 }, print: { x: 367, ruleTop: 392.5, w: 195 } },
  2: { sig: { x: 92,  ruleTop: 436.5, w: 210 }, print: { x: 92,  ruleTop: 456.5, w: 210 } },
  3: { sig: { x: 367, ruleTop: 435.5, w: 209 }, print: { x: 367, ruleTop: 455.5, w: 209 } }
};
function slotGeom(f, data) {
  if (!f.slot) return f;
  const n = [1, 2, 3].indexOf(Number(data && data.indem_slot)) + 1 || 1;
  const g = AGR_SLOTS[n][f.type === "Signature" ? "sig" : "print"];
  return Object.assign({}, f, g);
}

/* Never cut a value off. A long answer is printed smaller so the whole of
   it fits inside its box (about 0.5em per character in Helvetica), down to
   a 6pt floor; past that it is still sent whole. */
function fitFont(value, widthPt) {
  const n = String(value).length;
  if (!n || !widthPt) return undefined;
  const size = Math.floor(widthPt / (n * 0.52));
  return size >= 11 ? undefined : Math.max(6, size);
}

/* Defendant pages geometry, in points from the page top, like SIG_FIELDS.
   Page 1 is our own acknowledgment (rows every 22pt from 196); page 2 is the
   Sun Surety agreement, measured off its printed rules (the scan is 609x783pt
   and very slightly skewed, so each box sits a point above the rule). */
const DEF_ROWS = ["dp_def_name", "dp_dob", "dp_case", "dp_court", "dp_charges", "dp_next_court",
                  "dp_bond", "dp_power", "dp_indem", "dp_receipt"];
const DEF_FIELDS = {
  1: DEF_ROWS.map((id, i) => ({ id, x: 198, ruleTop: 196 + i * 22, w: 356 })).concat([
    { id: "dp_sig",   x: 54,  ruleTop: 640, w: 276, type: "Signature",  required: true },
    { id: "dp_date",  x: 372, ruleTop: 640, w: 186, type: "DateSigned", required: true },
    { id: "dp_print", x: 54,  ruleTop: 672, w: 276, fillName: true }
  ]),
  2: [
    { id: "agr_date",       x: 58,  ruleTop: 202, w: 110 },
    { id: "agr_defendant",  x: 222, ruleTop: 202, w: 340 },
    { id: "agr_indemnitor", x: 88,  ruleTop: 224, w: 470 },
    { id: "agr_power",      x: 103, ruleTop: 246, w: 455 },
    { id: "agr_bond",       x: 114, ruleTop: 271, w: 180 },
    { id: "agr_def_sig",    x: 100, ruleTop: 373, w: 190, type: "Signature",  required: true },
    { id: "agr_def_print",  x: 100, ruleTop: 394, w: 180, fillName: true },
    { id: "agr_day",   key: "sign_day",   x: 188, ruleTop: 332.5, w: 116 },
    { id: "agr_month", key: "sign_month", x: 342, ruleTop: 331.5, w: 156 },
    { id: "agr_yr",    key: "sign_yy",    x: 523, ruleTop: 331,   w: 37 }
  ]
};
function buildDefFields(data, signerName) {
  const out = [];
  for (const pg of Object.keys(DEF_FIELDS)) {
    for (const f of DEF_FIELDS[pg]) {
      const isSig = f.type === "Signature";
      const fld = { id: f.id, name: f.id, fieldType: f.type || "TextBox", pageNumber: Number(pg),
        bounds: { x: px(f.x), y: px(f.ruleTop - (isSig ? SIG_UP : TEXT_UP)), width: px(f.w), height: px(isSig ? SIG_H : TEXT_H) },
        isRequired: !!f.required };
      const v = f.fillName ? signerName : (data && data[f.key || f.id]);
      if (!f.type && v !== undefined && v !== null && String(v).trim() !== "") {
        fld.value = String(v); fld.isReadOnly = true;
        const fs = fitFont(fld.value, f.w); if (fs) fld.fontSize = fs;
      }
      out.push(fld);
    }
  }
  return out;
}

/* V14: fields for the Sun Surety defendant packet. Yes-answers on check
   boxes print as a read-only "X" (BoldSign ignores isChecked on prefilled
   CheckBoxes); unanswered boxes are left as tickable boxes. */
const YES = v => v === true || v === "true" || v === "Yes" || v === "yes" || v === "X";
function buildDaaFields(data, signerName) {
  const out = [];
  for (const pg of Object.keys(DAA_FIELDS)) {
    for (const f of DAA_FIELDS[pg]) {
      const pageNumber = Number(pg);
      if (f.box) {
        const fld = { id: f.id, name: f.id, pageNumber, isRequired: false,
          bounds: { x: px(f.x - 0.5), y: px(f.y - 1), width: px(f.s + 2), height: px(f.s + 2) } };
        if (YES(data && data[f.id])) Object.assign(fld, { fieldType: "TextBox", value: "X", isReadOnly: true, fontSize: 8 });
        else fld.fieldType = "CheckBox";
        out.push(fld); continue;
      }
      const isSig = f.type === "Signature";
      const fld = { id: f.id, name: f.id, fieldType: f.type || "TextBox", pageNumber,
        bounds: { x: px(f.x), y: px(f.ruleTop - (isSig ? SIG_UP : TEXT_UP)), width: px(f.w), height: px(isSig ? SIG_H : TEXT_H) },
        isRequired: !!f.required };
      const v = f.fillName ? ((data && data.def_name) || signerName) : (data && data[f.key || f.id]);
      if (!f.type && v !== undefined && v !== null && String(v).trim() !== "" && !/^tbd$/i.test(String(v).trim())) {
        fld.value = String(v); fld.isReadOnly = true;
        const fs = fitFont(fld.value, f.w); if (fs) fld.fontSize = fs;
      }
      out.push(fld);
    }
  }
  return out;
}

/* Agreement header and dates for the defendant packet: every co-signer on
   this bond, the power number and the bond from the office's record. */
async function daaExtras(env, data, signerName) {
  const out = Object.assign({}, data, signDateParts());
  out.sign_date = new Date().toLocaleDateString("en-US", { timeZone: "America/New_York", month: "2-digit", day: "2-digit", year: "numeric" });
  if (env && env.DB && data.def_name) {
    const c = await coSignersFor(env, { defName: data.def_name, dob: data.dob_iso || "", caseNo: data.case_no || "", booking: data.booking || "" }, "");
    const names = (c.names || []).filter(Boolean);
    if (names.length) out.indemnitors = names.join(", ");
    if (!out.poa_number && c.power) out.poa_number = c.power;
    if (!out.charges && c.charges) out.charges = c.charges;
    if (c.hasPlan) out.has_plan = true;
    if (c.hasColl) out.has_collateral = true;
  }
  if (!out.add_bond_no && out.poa_number) out.add_bond_no = out.poa_number;
  return out;
}

/* Source page -> 1-based position inside this packet variant. The offset is
   real: the Florida Addendum is source page 8 but page 5 of the no-collateral
   packet, and hardcoding page numbers would put signatures on Fraud Warnings. */

/* The map is fetched rather than inlined because the same script run that
   draws the application pages emits it, so the two are produced together
   and cannot drift. Cached per request by Cloudflare; a failure to load it
   is fatal on purpose - sending a packet with no application fields is the
   exact bug this replaces, and it must never happen silently again. */
let FIELD_MAP = null;
async function loadFieldMap(request) {
  if (FIELD_MAP) return FIELD_MAP;
  const u = new URL("/assets/packets/field-map.json", request.url);
  const r = await fetch(u.toString());
  if (!r.ok) throw new Error("Field map not found at " + u.pathname + " (" + r.status + ")");
  FIELD_MAP = await r.json();
  return FIELD_MAP;
}

function pageIn(packet, sourcePage) {
  const i = PACKETS[packet].pages.indexOf(sourcePage);
  return i < 0 ? null : i + 1;
}

/* Fields for a document the CLIENT rendered. The form reports the page and
   the top of its own signature rule in PDF points, so the same px()/TEXT_UP
   geometry that lands ink on the Sun Surety packet lands it here too. */
function buildClientDocFields(sig, signerName) {
  const page = Math.max(1, Number(sig && sig.page) || 1);
  const top  = Number(sig && sig.top);
  /* Refuse to guess. A signature dropped at an invented y is worse than no
     envelope at all, because it looks executed and is not. */
  if (!isFinite(top)) return null;
  const x    = Number(sig && sig.x) || 40;
  const w    = Number(sig && sig.w) || 230;
  return [
    { id: "def_sig",   name: "def_sig",   fieldType: "Signature",  pageNumber: page,
      bounds: { x: px(x), y: px(top - SIG_UP), width: px(w), height: px(SIG_H) }, isRequired: true },
    { id: "def_print", name: "def_print", fieldType: "TextBox",    pageNumber: page,
      bounds: { x: px(x), y: px(top + 16 - TEXT_UP), width: px(w), height: px(TEXT_H) },
      isRequired: false, value: signerName },
    { id: "def_date",  name: "def_date",  fieldType: "DateSigned", pageNumber: page,
      bounds: { x: px(x + w + 30), y: px(top - TEXT_UP), width: px(140), height: px(TEXT_H) }, isRequired: true }
  ];
}

/* Build the BoldSign field list for one packet.

   Two sources, on purpose:
     - SIG_FIELDS  the two original signature pages, hand-measured and known
                   to land correctly, expressed as x / ruleTop / w and
                   converted here exactly as before.
     - map         the generated application fields, which already carry
                   final pixel bounds because the script that drew the page
                   worked them out. Nothing is re-derived from them.

   A signature or date field never carries a value - only the signer can
   produce those and BoldSign rejects the field if you try. */
function buildFields(packet, data, signerName, map) {
  const out = [];

  for (const src of Object.keys(SIG_FIELDS)) {
    const pageNumber = pageIn(packet, Number(src));
    if (!pageNumber) continue;
    for (const f0 of SIG_FIELDS[src]) {
      const f = slotGeom(f0, data);
      const isSig = f.type === "Signature";
      const h  = isSig ? SIG_H  : TEXT_H;
      const up = isSig ? SIG_UP : TEXT_UP;
      const fld = {
        id: f.id, name: f.id,
        fieldType: f.type || "TextBox",
        pageNumber,
        bounds: { x: px(f.x), y: px(f.ruleTop - up), width: px(f.w), height: px(h) },
        isRequired: !!f.required
      };
      const v = f.fillName ? ((data && data.indem_name) || signerName) : (data && data[f.key || f.id]);
      if (!f.type && v !== undefined && v !== null && String(v).trim() !== "") {
        fld.value = String(v); fld.isReadOnly = true;
        const fs = fitFont(fld.value, f.w); if (fs) fld.fontSize = fs;
      }
      out.push(fld);
    }
  }

  for (const src of Object.keys(map || {})) {
    const pageNumber = pageIn(packet, Number(src));
    if (!pageNumber) continue;
    for (const f of map[src]) {
      const fld = {
        id: f.id, name: f.id,
        fieldType: f.type || "TextBox",
        pageNumber,
        bounds: { x: f.x, y: f.y, width: f.w, height: f.h },
        isRequired: false
      };
      const v = data && data[f.id]; if (f.type === "Signature") fld.isRequired = true; /* The application page has its own signature line, and it comes from the field map - where every field was pushed optional. BoldSign therefore let each indemnitor finish the packet without signing the application itself, and because the printed name and date underneath are prefilled by us, the page looked complete. Checked across four executed packets: not one of them is signed there. Signatures from the map are now required. Text and checkboxes stay optional on purpose - a blank answer must never block a bond going out, but a missing signature must. */
      if (f.type === "CheckBox") {
        /* A tick is only ever set by an answer that means yes. Anything
           else is left unticked rather than guessed. */
        /* V14 item 2: BoldSign ignores isChecked on a prefilled CheckBox.
           Every executed packet (e.g. Claggett 795a3241) stored each box
           as "off" even when the answer was yes. A yes answer is now drawn
           as a read-only "X" text field sitting on the box, which always
           prints. Unanswered boxes stay as tickable CheckBoxes. */
        if (v === true || v === "true" || v === "Yes" || v === "yes" || v === "/Yes" || v === "X") {
          fld.fieldType = "TextBox"; fld.value = "X"; fld.isReadOnly = true;
          fld.fontSize = Math.max(7, Math.min(12, Math.round(Math.min(f.w, f.h) * 0.75)));
          fld.bounds = { x: f.x, y: f.y, width: Math.max(f.w, 10), height: Math.max(f.h, 12) };
        }
      } else if (f.type === "TextBox") {
        if (v !== undefined && v !== null && String(v).trim() !== "") {
          fld.value = String(v); fld.isReadOnly = true;
          const fs = fitFont(fld.value, f.w * 0.75); if (fs) fld.fontSize = fs;   // map widths are px
        }
      }
      out.push(fld);
    }
  }

  return out;
}


async function indemnitorExtras(env, data, signerName) {
  signerName = data.indem_name || signerName;
  const out = Object.assign({}, data, signDateParts());
  out.sign_date = new Date().toLocaleDateString("en-US", { timeZone: "America/New_York", month: "2-digit", day: "2-digit", year: "numeric" });
  if (env && env.DB && data.def_name) {
    const c = await coSignersFor(env, { defName: data.def_name, dob: data.def_dob || "", caseNo: data.case_no || "", booking: data.booking || "" }, signerName);
    out.indem_slot = c.slot;
    out.indemnitors = c.names.join(", ");
    if (!out.poa_number && c.power) out.poa_number = c.power;
    /* V14 item 2: receipt lines the client could not know come from the
       office's bond record when it has them; otherwise they stay blank. */
    if (c.charges) out.bond_charges = c.charges;
    if (c.nextCourt) out.bond_next_court = c.nextCourt;
  } else {
    out.indem_slot = 1; out.indemnitors = out.indemnitors || signerName;
  }
  return out;
}

/* Tag ids baked into the PDFs. Anything not on this list is ignored
   rather than sent to BoldSign, so a stray form key cannot 400 the
   whole submission. */
const DATA_FIELDS = [
  "def_name", "bond_amount", "court_name", "county", "relationship",
  "indem_name", "nickname", "phone_home", "phone_work", "phone_mobile",
  "email", "address", "how_long", "landlord", "former_address"
];

/* ============================================================ */

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.BOLDSIGN_KEY) return j({ ok: false, error: "BOLDSIGN_KEY is not configured" }, 500);

  let b; try { b = await request.json(); } catch { return j({ ok: false, error: "Bad JSON" }, 400); }
  const action = String(b.action || "send");

  if (action === "ping") {
    const r = await fetch(API + "/v1/document/list?page=1", { headers: { "X-API-KEY": env.BOLDSIGN_KEY } });
    const t = await r.text();
    if (!r.ok) return j({ ok: false, status: r.status, error: shorten(t) }, 502);
    let d = {}; try { d = JSON.parse(t); } catch {}
    return j({ ok: true, documents: (d.result && d.result.length) || 0 });
  }

  if (action === "inspect") {
    if (!b.documentId) return j({ ok: false, error: "documentId is required" }, 400);
    const r = await fetch(API + "/v1/document/properties?documentId=" + encodeURIComponent(b.documentId),
      { headers: { "X-API-KEY": env.BOLDSIGN_KEY } });
    const t = await r.text();
    if (!r.ok) return j({ ok: false, status: r.status, error: shorten(t) }, 502);
    let d = {}; try { d = JSON.parse(t); } catch {}
    const fields = [];
    for (const s of (d.signerDetails || [])) {
      for (const f of (s.formFields || [])) {
        const v = f.value;
        fields.push({ id: f.id, type: f.fieldType, page: f.pageNumber, bounds: f.bounds,
                      filled: !(v === null || v === undefined || v === ""),
                      value: (typeof v === "string" && v.length > 60) ? "<" + v.length + " bytes>" : v });
      }
    }
    return j({ ok: true, status: d.status, pageCount: (d.documentPageDetails && d.documentPageDetails.length) || d.pageCount || null, count: fields.length, fields });
  }

    /* REDELIVER — post a packet that BoldSign already holds to the office again.

     The office-copy email was only added to the Completed handler on 20 Nov.
     Six packets signed before that date reached the client and never reached
     the agency at all: they exist in BoldSign and nowhere else, which is why
     the office reports packets it cannot find. There was no way to re-send
     one without re-sending the whole envelope for signature, which would
     have asked people to sign a second time.

     The destination is NOT taken from the request. It is always the agency
     mailbox, so this endpoint cannot be used to post somebody's licence and
     signature to an address of the caller's choosing. The worst it can do is
     send the office a copy of its own paperwork. */
  if (action === "redeliver") {
    if (!b.documentId) return j({ ok: false, error: "documentId is required" }, 400);
    if (!env.RESEND_API_KEY) return j({ ok: false, error: "RESEND_API_KEY is not configured" }, 500);

    const dl = await fetch(API + "/v1/document/download?documentId=" + encodeURIComponent(b.documentId),
      { headers: { "X-API-KEY": env.BOLDSIGN_KEY } });
    if (!dl.ok) return j({ ok: false, status: dl.status, error: "BoldSign would not release that document" }, 502);
    const b64 = toBase64(new Uint8Array(await dl.arrayBuffer()));

    /* The defendant's name lives on the document title, the same place the
       Completed handler reads it from, so a resent packet is filed under the
       name the office would search for. */
    let defName = "", docTitle = "", docStatus = "";
    try {
      const pr = await fetch(API + "/v1/document/properties?documentId=" + encodeURIComponent(b.documentId),
        { headers: { "X-API-KEY": env.BOLDSIGN_KEY } });
      if (pr.ok) {
        const pd = await pr.json();
        docTitle = String((pd && pd.messageTitle) || (pd && pd.documentTitle) || "");
        docStatus = String((pd && pd.status) || "");
        const parts = docTitle.split("\u2014");
        if (parts.length > 1) defName = parts[parts.length - 1].trim();
      }
    } catch (_) {}
    /* V14 item 3: only an executed packet is resent as "signed". */
    if (docStatus && !/complete/i.test(docStatus))
      return j({ ok: false, status: docStatus, error: "That document is not signed yet (" + docStatus + "); nothing was sent" }, 409);
    const isDef = /^Defendant/i.test(docTitle);

    const label = defName || String(b.label || "").trim() || b.documentId;
    const rcpt = String(b.receiptNo || "").trim();
    const file = label.replace(/[^A-Za-z0-9]+/g, "-") + (isDef ? "-defendant-packet-signed" : "-indemnitor-application-SIGNED") + (rcpt ? "-" + rcpt : "") + ".pdf";

    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.FROM_ADDRESS || "Bail Bond Release Center <onboarding@resend.dev>",
        to: [String(env.AGENCY_BCC || "bailbondreleasecenter@gmail.com").trim()],
        subject: (isDef ? label + " defendant packet signed, to print" : "Indemnitor Application \u2014 " + label + " \u2014 SIGNED Sun Surety packet, to print")
                 + (rcpt ? " \u2014 " + rcpt : "") + " \u2014 RESENT FROM ARCHIVE",
        text: "This packet was signed but never reached the office when it was executed.\n\n"
          + "Defendant .. " + label + "\n"
          + "Receipt .... " + (rcpt || "(none)") + "\n"
          + "Document ... " + b.documentId + "\n\n"
          + "It is attached, executed, exactly as BoldSign holds it. Check the payment\n"
          + "on this file separately - this message says nothing about whether it was paid.",
        attachments: [{ filename: file, content: b64 }]
      })
    });
    const res = await sent.json().catch(() => ({}));
    return j({ ok: sent.ok, defName, file, id: res.id, error: sent.ok ? undefined : (res.message || "Send failed") });
  }

if (action === "signlink") {
    if (!b.documentId) return j({ ok: false, error: "documentId is required" }, 400);
    const v = await isVerified(env, b.email || b.phone);
    if (!v.ok) return j({ ok: false, error: v.why, needsVerification: true }, 403);
    const link = await embedLink(env, request, b.documentId, b.email, b.phone);
    return link.ok ? j(link) : j(link, 502);
  }

  const packet = String(b.packet || "standard");
  if (!PACKETS[packet]) return j({ ok: false, error: "Unknown packet '" + packet + "'" }, 400);

  if (action === "preview") {
    if (PACKETS[packet].clientDoc) {
      const f = buildClientDocFields(b.sig || { page: 1, top: 600 }, "Preview Name") || [];
      return j({ ok: true, packet, clientDoc: true, pages: null, fieldCount: f.length, fields: f });
    }
    if (PACKETS[packet].daa) {
      const pd = await daaExtras(b.dryRun ? null : env, b.data || {}, b.signerName || "Preview Name");
      const f = buildDaaFields(pd, b.signerName || "Preview Name");
      return j({ ok: true, packet, file: PACKETS[packet].file, pages: 9 + (b.data && b.data.has_plan ? 1 : 0) + (b.data && b.data.has_collateral ? 2 : 0),
                 fieldCount: f.length, fields: f });
    }
    if (PACKETS[packet].defPages) {
      const f = buildDefFields(b.data || {}, "Preview Name");
      return j({ ok: true, packet, file: PACKETS[packet].file, pages: 5, fieldCount: f.length, fields: f });
    }
    /* Preview has to load the map too, or it reports the signature fields
       only and looks exactly like the bug it is meant to catch. */
    const pd = await indemnitorExtras(b.dryRun ? null : env, b.data || {}, b.signerName || "Preview Name");
    const f = buildFields(packet, pd, b.signerName || "Preview Name", await loadFieldMap(request));
    return j({ ok: true, packet, file: PACKETS[packet].file, pages: PACKETS[packet].pages.length,
               fieldCount: f.length, fields: f });
  }

  /* ---------------- send ---------------- */
  const mode  = String(b.mode || "email").toLowerCase();
  const name  = String(b.signer && b.signer.name || "").trim();
  const email = String(b.signer && b.signer.email || "").trim().toLowerCase();
  const phone = String(b.signer && b.signer.phone || "").replace(/\D/g, "");
  if (!name) return j({ ok: false, error: "Signer name is required" }, 400);

  if (mode === "sms") {
    if (phone.replace(/^1/, "").length !== 10) return j({ ok: false, error: "A 10-digit US mobile number is required for SMS" }, 400);
  } else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return j({ ok: false, error: "A valid signer email is required" }, 400);
  }

  /* Gate embedded links BEFORE creating anything: checking afterwards
     would burn a document credit on a request we intend to refuse and
     leave an orphan envelope behind. */
  if (mode === "embedded") {
    const v = await isVerified(env, email);
    if (!v.ok) return j({ ok: false, error: v.why, needsVerification: true }, 403);
  }

  const files = [];
  let clientDocFields = null;

  if (PACKETS[packet].clientDoc) {
    /* Client-rendered document: the application itself, already prefilled
       with every answer, is the thing being signed. */
    const ab = String(b.appPdf || "").replace(/^data:[^,]*,/, "");
    if (ab.length < 40) return j({ ok: false, error: "appPdf is required for this packet" }, 400);
    clientDocFields = buildClientDocFields(b.sig, name);
    if (!clientDocFields) return j({ ok: false, error: "sig.page and sig.top are required for this packet" }, 400);
    files.push("data:application/pdf;base64," + ab);
  } else {
    const url = new URL("/assets/packets/" + PACKETS[packet].file, request.url);
    const pdf = await fetch(url.toString());
    if (!pdf.ok) return j({ ok: false, error: "Packet not found at " + url.pathname + " (" + pdf.status + ")" }, 500);
    const packetB64 = toBase64(new Uint8Array(await pdf.arrayBuffer()));

    /* Receipt first so the executed PDF opens on the statement of charges,
       the way the paper packet does. */
    if (b.receiptPdf && !PACKETS[packet].defPages && !PACKETS[packet].daa) {
      const rb = String(b.receiptPdf).replace(/^data:[^,]*,/, "");
      if (rb.length > 40) files.push("data:application/pdf;base64," + rb);
    }
    files.push("data:application/pdf;base64," + packetB64);

    /* Defendant packet: promissory note only with a payment plan, collateral
       receipt + conditions only when collateral is placed. Appended after
       pages 1-9, so no field moves. */
    if (PACKETS[packet].daa) {
      for (const k of ["plan", "collateral"]) {
        if (!(b.data && b.data["has_" + k])) continue;
        const xu = new URL("/assets/packets/" + PACKETS[packet][k], request.url);
        const xr = await fetch(xu.toString());
        if (!xr.ok) return j({ ok: false, error: "Packet page missing at " + xu.pathname + " (" + xr.status + ")" }, 500);
        files.push("data:application/pdf;base64," + toBase64(new Uint8Array(await xr.arrayBuffer())));
      }
    }

    /* The client's photographs, as pages of the document being signed.

       They used to travel in the intake email while the executed packet
       arrived separately, so the office assembled every file by hand across
       two messages - which is how a licence ends up stapled to the wrong
       application. Put into the envelope here, they come back inside the
       signed PDF: one attachment holding the whole file.

       It goes AFTER the packet deliberately. Every field is placed on a page
       before this point, so appending pages here cannot move a signature.
       Putting the images earlier would shift the entire application and is
       not worth the risk for the sake of reading order.

       A failure to build them must never cost the bond, so a missing or
       malformed images file is simply absent rather than fatal. */
    if (b.imagesPdf && !PACKETS[packet].defPages && !PACKETS[packet].daa) {
      const ip = String(b.imagesPdf).replace(/^data:[^,]*,/, "");
      if (ip.length > 40) files.push("data:application/pdf;base64," + ip);
    }
  }

  /* Addendum last, so it lands directly after the promissory note. If it
     cannot be fetched we refuse rather than send a payment plan with no
     enforceable interest term — a silently-missing page is worse than a
     failed submission, because nobody would notice until collection. */
  /* Communications consent, generated and flattened by the form so the
     client cannot alter what it says they agreed to. Placed after the
     packet and its addendum: it is an acknowledgment, not part of the
     bond agreement, and keeping it out of the middle leaves the Sun
     Surety packet contiguous. Optional by design - a missing consent
     page must never block a bond going out. */
  if (b.consentPdf && !PACKETS[packet].defPages) {
    const cb = String(b.consentPdf).replace(/^data:[^,]*,/, "");
    if (cb.length > 40) files.push("data:application/pdf;base64," + cb);
  }

  if (PACKETS[packet].addendum) {
    const au = new URL("/assets/packets/" + ADDENDUM, request.url);
    const ar = await fetch(au.toString());
    if (!ar.ok) return j({ ok: false, error: "Promissory note addendum not found at " + au.pathname + " (" + ar.status + ")" }, 500);
    files.push("data:application/pdf;base64," + toBase64(new Uint8Array(await ar.arrayBuffer())));
  }

  /* Indemnitor packets: the agreement header lists every co-signer on this
     bond, this signer takes their own block (1-3), and the date parts are
     stamped here so every page carries the same day. */
  if (PACKETS[packet].daa) {
    b.data = await daaExtras(env, b.data || {}, name);
  } else if (!PACKETS[packet].defPages && !PACKETS[packet].clientDoc) {
    b.data = await indemnitorExtras(env, b.data || {}, name);
  }

  const signer = { name, signerType: "Signer", locale: "EN",
                   formFields: PACKETS[packet].daa ? buildDaaFields(b.data || {}, name)
                             : PACKETS[packet].defPages ? buildDefFields(b.data || {}, name)
                             : shiftPages(clientDocFields || buildFields(packet, b.data || {}, name, await loadFieldMap(request)), leadPages(packet, b), b.data) };
  if (mode === "sms") {
    /* BoldSign sends the text itself — no Twilio account and no A2P 10DLC
       carrier registration, which would otherwise be a multi-week wait. */
    signer.deliveryMode = "SMS";
    signer.phoneNumber = { countryCode: "+1", number: phone.replace(/^1/, "") };
    if (email) signer.emailAddress = email;
  } else {
    signer.emailAddress = email;
  }

  const agencyCC = String(env.AGENCY_BCC || "bailbondreleasecenter@gmail.com").trim().toLowerCase();
  const payload = {
    Title: PACKETS[packet].label + (b.defendant ? " — " + b.defendant : ""),
    Message: "Please review the full packet and sign. A signed copy is sent to you automatically.",
    Files: files,
    Signers: [signer],
    /* BoldSign rejects the entire request if a CC address is also a signer,
       which is exactly what happens when the agency tests on itself. */
    /* NO CC. BoldSign refuses the whole request with "Sender or sender
       identity email cannot be added in CC" when the CC address is the
       account's own sender identity - which this agency address is. The
       old guard only skipped the CC when the signer WAS the agency, so
       every self-test passed and every real client silently failed with
       no envelope and no alert. The agency already receives the data
       sheet from /api/send and the executed PDF from the Completed
       webhook, so the CC was redundant as well as fatal. */
    EnableSigningOrder: false,
    Labels: [b.receiptNo || "no-receipt-no", "BBRC"]   /* The second label marks the document as ours. The webhook filters on it, so a bail packet stays recognisable even if receipt numbering changes format, and insurance or traffic-school documents sent from the BoldSign dashboard never match. */
  };

  const r = await fetch(API + "/v1/document/send", {
    method: "POST",
    headers: { "X-API-KEY": env.BOLDSIGN_KEY, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify(payload)
  });
  const t = await r.text();
  if (!r.ok) return j({ ok: false, status: r.status, error: shorten(t) }, 502);
  let d = {}; try { d = JSON.parse(t); } catch {}
  const documentId = d.documentId;

  /* Values ride along inside formFields, so there is no second prefill call
     to fail. BoldSign's prefillFields endpoint returned 500 on every attempt. */
  const prefill = { inline: true };

  if (mode === "embedded" && documentId) {
    const link = await embedLink(env, request, documentId, email, null);
    return j({ ok: true, documentId, signLink: link.signLink, linkError: link.error, prefill });
  }

  /* A documentId means accepted, not delivered. Only the Sent / SendFailed
     webhook confirms it actually went out. */
  return j({ ok: true, documentId, mode, prefill,
             note: "Accepted. Await the Sent webhook before telling the client it went out." });
}

export const onRequestOptions = () => new Response(null, {
  headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" }
});

/* ============================================================ */

async function prefillFields(env, documentId, data, signerName) {
  const fields = [];
  for (const id of DATA_FIELDS) {
    const v = data[id];
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      fields.push({ Id: id, Value: String(v) });
    }
  }
  /* The printed-name blocks under each signature are ours to fill — the
     client already told us their name, twice is one time too many. */
  if (signerName) {
    fields.push({ Id: "indem_print_1", Value: signerName });
    fields.push({ Id: "indem_print_2", Value: signerName });
  }
  if (!fields.length) return { attempted: 0 };

  /* Documents send asynchronously; prefill only works once the document is
     in-progress, so a first attempt can legitimately be too early. */
  for (let attempt = 1; attempt <= 3; attempt++) {
    const r = await fetch(API + "/v1/document/prefillFields?documentId=" + encodeURIComponent(documentId), {
      method: "PATCH",
      headers: { "X-API-KEY": env.BOLDSIGN_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ Fields: fields })
    });
    if (r.ok) return { attempted: fields.length, ok: true, attempt };
    const txt = await r.text();
    if (attempt === 3) return { attempted: fields.length, ok: false, status: r.status, error: shorten(txt) };
    await new Promise(res => setTimeout(res, 1500 * attempt));
  }
}

const VERIFY_WINDOW_MS = 24 * 60 * 60 * 1000;

async function isVerified(env, contact) {
  if (!contact) return { ok: false, why: "No contact supplied" };
  if (env.ESIGN_SKIP_VERIFY === "true") return { ok: true, why: "gate disabled" };
  if (!env.DB) return { ok: false, why: "Verification database is unavailable" };
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS verified_contacts (contact TEXT PRIMARY KEY, method TEXT, verified_at INTEGER, ip TEXT)").run();
    const row = await env.DB.prepare("SELECT method,verified_at FROM verified_contacts WHERE contact=?")
      .bind(String(contact).trim().toLowerCase()).first();
    if (!row) return { ok: false, why: "That contact has not been verified yet" };
    if (Date.now() - Number(row.verified_at) > VERIFY_WINDOW_MS) return { ok: false, why: "That verification has expired — send a new code" };
    return { ok: true, method: row.method };
  } catch {
    /* Fail closed: guessing produces an indemnity agreement nobody can
       attribute to a person. */
    return { ok: false, why: "Could not check verification" };
  }
}

async function embedLink(env, request, documentId, email, phone) {
  const q = new URLSearchParams({ documentId });
  if (email) q.set("signerEmail", email);
  if (phone) { q.set("countryCode", "+1"); q.set("phoneNumber", String(phone).replace(/\D/g, "").replace(/^1/, "")); }
  q.set("redirectUrl", new URL("/indemnitor?signed=1", request.url).toString());
  /* A link that never expires is one somebody can use six months later. */
  const till = new Date(Date.now() + 2 * 24 * 3600 * 1000);
  q.set("signLinkValidTill", (till.getMonth() + 1) + "/" + till.getDate() + "/" + till.getFullYear());

  const r = await fetch(API + "/v1/document/getEmbeddedSignLink?" + q.toString(), { headers: { "X-API-KEY": env.BOLDSIGN_KEY } });
  const t = await r.text();
  if (!r.ok) return { ok: false, status: r.status, error: shorten(t) };
  let d = {}; try { d = JSON.parse(t); } catch {}
  return { ok: true, signLink: d.signLink };
}

/* btoa() on a multi-megabyte string overflows the stack. Chunk it. */
function toBase64(bytes) {
  let s = ""; const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(s);
}

/* The receipt is pushed ahead of the packet, so every field BoldSign places
   has that many pages in front of it. pageIn() only reports the position
   INSIDE the packet, so without this every value landed one page early:
   the application first page printed onto the receipt, its second onto its
   first, and the signature block onto the page before the one it signs.
   This reads the same condition that does the pushing, so the two cannot
   drift apart. */
function leadPages(packet, b){
  if (PACKETS[packet].clientDoc) return 0;
  const rb = String(b.receiptPdf || "").replace(/^data:[^,]*,/, "");
  return rb.length > 40 ? 1 : 0;
}
function shiftPages(fields, lead, data){
  if (lead) for (const f of fields) f.pageNumber += lead;
  /* The receipt's "Paid by" line is the payor's signature (V9 item 2). When
     the co-signer paid it is theirs to sign here; when someone else paid,
     the line is left for that person to sign at the office. */
  /* V14 item 2: receipt item 11 (charges) and item 10 (next court) from the
     office's bond record, only when the client left them blank. Never "TBD".
     Positions are the receipt template's own lines (1697x2207 px scan on a
     612x792 page). Release date (item 8) has no source and stays blank. */
  if (lead && data) {
    const KX = 612 / 1697, KY = 792 / 2207;
    const line = (id, x0, x1, y, v) => {
      if (!v || /^tbd$/i.test(String(v).trim())) return;
      const w = (x1 - x0) * KX;
      const f = { id, name: id, fieldType: "TextBox", pageNumber: 1, isRequired: false, isReadOnly: true,
        value: String(v), bounds: { x: px(x0 * KX), y: px(y * KY - TEXT_UP), width: px(w), height: px(TEXT_H) } };
      const fs = fitFont(f.value, w); if (fs) f.fontSize = fs;
      fields.push(f);
    };
    if (!String(data.charges || "").trim()) line("rcpt_charges", 285, 1585, 1322, data.bond_charges);
    line("rcpt_next_court", 750, 1585, 1262, data.bond_next_court);
  }
  if (lead && !(data && data.payer_is_signer === false))
    fields.push({ id: "rcpt_payor_sig", name: "rcpt_payor_sig", fieldType: "Signature", pageNumber: 1,
      bounds: { x: px(68), y: px(704.8 - SIG_UP), width: px(214), height: px(SIG_H) }, isRequired: true });
  return fields;
}

const shorten = t => String(t || "").slice(0, 600);
const j = (o, status) => new Response(JSON.stringify(o), {
  status: status || 200,
  headers: { "content-type": "application/json", "Access-Control-Allow-Origin": "*" }
});
