/* V14 item 1: field positions on Sun Surety's own defendant paperwork.

   Measured on the blank 12-page set Carlos sent Dec 17 2026 (SSIC-DAA Rev.
   8/2016 pages 1-3, Important Fraud Warnings, SSIC-FL-Addendum-D (8/2017),
   Bail Bond Agreement pages 1-4, promissory note, collateral receipt and
   conditions). It is a 400-dpi scan with no text layer, so every rule and
   box was found by image analysis at 144 dpi and checked by eye
   (bbrc-tools/render_preview.py draws them for review).

   Units: PDF points from the top-left of the page. Text fields give the
   printed rule (ruleTop), the left end (x) and the usable width (w); the
   value is drawn just above the rule. Check boxes give the box's top-left
   (x, y) and side (s). Page numbers are positions in
   SSIC-DAA-Defendant-core.pdf (pages 1-9 of the set).

   The scan of page 3 is slightly rotated (its rules fall about 4pt from
   right to left), so its left-hand fields use the left end of each rule. */

const T = (id, x, ruleTop, x1, extra) => Object.assign({ id, x, ruleTop, w: x1 - x }, extra || {});
const B = (id, x, y, s) => ({ id, box: true, x, y, s: s || 7.5 });

const p1 = [
  T("poa_number", 260, 193.5, 573),
  T("bond_amount", 147, 212.5, 290), T("court_name", 320, 212, 551),
  T("county", 50, 230, 350),
  T("def_name", 178, 269.5, 569),
  T("nickname", 131, 289.5, 569),
  T("phone_home", 95, 310, 238), T("phone_work", 264, 309.5, 408), T("phone_cell", 426, 309.5, 569),
  T("email", 79, 330, 569),
  T("address", 153, 350, 569),
  T("how_long", 102, 370.5, 222), B("rent_current", 230.5, 363), B("own_current", 271.5, 363),
  T("landlord", 169, 390, 569),
  T("former_address", 153, 409.5, 569),
  T("former_how_long", 102, 430, 222), B("rent_former", 230.5, 422), B("own_former", 272, 422),
  T("former_landlord", 169, 449.5, 569),
  B("social_fb_y", 160, 483), B("social_fb_n", 196, 483),
  B("social_li_y", 306, 483), B("social_li_n", 342, 483),
  B("social_sc_y", 454, 482.5), B("social_sc_n", 489.5, 482.5),
  B("social_ig_y", 241, 501), B("social_ig_n", 277, 501),
  B("social_tw_y", 375.5, 501), B("social_tw_n", 411.5, 501),
  ...[575.5, 595.5, 616, 636].flatMap((y, i) => [
    T("arr" + (i + 1) + "_charge", 91, y, 312), T("arr" + (i + 1) + "_date", 318, y, 412), T("arr" + (i + 1) + "_where", 418, y, 569)]),
  T("pending_other", 213, 656, 570),
  B("parole_y", 193, 668.5), B("parole_n", 228.5, 668.5),
  T("parole_officer", 203, 695.5, 570),
  B("other_bond_y", 189, 718.5), B("other_bond_n", 225, 718.5),
  T("other_bond_who", 304, 725.5, 570),
  B("fta_y", 230.5, 740.5), B("fta_n", 266, 740.5)
];

const p2 = [
  T("dob", 103, 66, 253), B("sex_m", 287.5, 59), B("sex_f", 313.5, 59), T("race", 395, 66, 568),
  T("where_born", 103, 85.5, 568),
  T("ssn", 70, 113, 246), T("dl_number", 274, 113.5, 452), T("dl_state", 518, 113.5, 568),
  T("height", 79, 133, 145), T("weight", 184, 133, 250), T("eyes", 304, 133, 408), T("hair", 464, 133, 568),
  T("marks", 142, 153, 568),
  B("citizen_y", 110, 186), B("citizen_n", 133.5, 186), T("how_long_us", 262, 193.5, 394),
  T("nationality", 95, 213, 305), T("alien_number", 343, 213.5, 568),
  T("medical", 207, 233, 568),
  T("employer", 127, 299, 566), T("employer_address", 127, 319.5, 566),
  T("job_how_long", 93, 339.5, 186), T("position", 227, 339.5, 566),
  T("supervisor", 95, 359.5, 403), T("employer_tel", 423, 359.5, 566),
  T("prior_employer", 140, 379, 566), T("prior_employer_address", 154, 399, 566),
  T("prior_how_long", 93, 419, 186), T("prior_position", 227, 419, 566),
  T("prior_supervisor", 94, 439.5, 403), T("prior_tel", 423, 439.5, 566),
  B("union_y", 82.5, 452), B("union_n", 106, 452), T("union_name", 181, 459.5, 428), T("union_local", 467, 460, 566),
  T("military_branch", 157, 480, 566),
  B("military_active_y", 161.5, 492.5), B("military_active_n", 185, 492.5), T("military_discharge", 326, 500, 475),
  B("m_married", 45, 537.5), B("m_divorced", 110.5, 538), B("m_separated", 181.5, 538),
  B("m_widowed", 259, 538), B("m_single", 332, 538), B("m_cohab", 391, 538),
  T("spouse_name", 126, 575.5, 566),
  T("spouse_address", 126, 604.5, 566),
  T("spouse_how_long", 178, 624.5, 315), T("spouse_ssn", 342, 624.5, 566),
  T("spouse_tel_home", 91, 644.5, 235), T("spouse_tel_work", 261, 644.5, 404), T("spouse_tel_cell", 422, 644.5, 566),
  T("spouse_email", 73, 663.5, 566),
  T("spouse_employer", 126, 684, 566), T("spouse_employer_address", 129, 704, 566),
  T("spouse_job_how_long", 92, 724.5, 186), T("spouse_position", 227, 724.5, 565),
  T("spouse_supervisor", 94, 745, 400), T("spouse_supervisor_tel", 422, 745, 565)
];

const kid = (n, yName, yDob, ySch, yPar) => [
  T("child" + n + "_name", 127, yName, 401), T("child" + n + "_dob", 437, yDob, 555),
  T("child" + n + "_school", 118, ySch, 337), T("child" + n + "_parent", 406, yPar, 555)];
const car = (n, dy) => [
  T("auto" + n + "_year", 52, 249 + dy, 91), T("auto" + n + "_make", 119, 249 + dy, 191),
  T("auto" + n + "_model", 223, 249.5 + dy, 297), T("auto" + n + "_color", 325, 250 + dy, 385),
  T("auto" + n + "_plate", 419, 250.5 + dy, 502), T("auto" + n + "_state", 530, 251.5 + dy, 554),
  T("auto" + n + "_financed", 117, 269.5 + dy, 365), T("auto" + n + "_owed", 446, 271 + dy, 554),
  T("auto" + n + "_agent", 152, 290 + dy, 355), T("auto" + n + "_agent_tel", 446, 291 + dy, 554)];
const ref = (n, yN, yR, yA, yE, yH, yW, yC) => [
  T("ref" + n + "_name", 63, yN, 350), T("ref" + n + "_relation", 393, yR, 555),
  T("ref" + n + "_address", 78, yA, 350), T("ref" + n + "_employer", 399, yE, 556),
  T("ref" + n + "_tel_home", 81, yH, 225), T("ref" + n + "_tel_work", 251, yW, 395), T("ref" + n + "_tel_cell", 412, yC, 556)];

const p3 = [
  ...kid(1, 63.5, 66, 83.5, 85.5), ...kid(2, 103.5, 106, 124, 126),
  ...kid(3, 144, 146, 163.5, 165.5), ...kid(4, 183, 185.5, 202.5, 205),
  ...car(1, 0), ...car(2, 61.5),   /* row 2 rules sit ~2pt higher on the right; within tolerance */
  ...ref(1, 397.5, 395.5, 418, 415, 439.5, 436.5, 435),
  ...ref(2, 461, 455, 481, 474, 500, 498, 495),
  ...ref(3, 522.5, 515.5, 542.5, 535.5, 561, 559, 555.5),
  T("atty_name", 66, 609.5, 264), T("atty_firm", 324, 603.5, 558),
  T("atty_phone", 87, 628.5, 264), T("atty_email", 302, 624, 558),
  T("atty_retainer", 141, 647, 264),
  T("misc_1", 95, 678.5, 559), T("misc_2", 39, 700, 560), T("misc_3", 39, 721, 560),
  { id: "daa_sig", x: 86, ruleTop: 754, w: 300, type: "Signature", required: true },
  { id: "daa_date", x: 423, ruleTop: 747, w: 138, type: "DateSigned", required: true }
];

/* Page 5: Florida Addendum - Defendant. */
const p5 = [
  T("add_bond_no", 75, 215.5, 180), T("add_dated", 209, 216.5, 279, { key: "sign_date" }),
  T("add_premium_words", 32, 227, 181), T("add_premium", 228, 228.5, 278),
  T("add_day", 173, 678, 272, { key: "sign_day" }), T("add_month", 305, 678, 471, { key: "sign_month" }),
  T("add_yr", 486, 678, 515, { key: "sign_yy" }),
  { id: "add_sig", x: 134, ruleTop: 700.5, w: 300, type: "Signature", required: true },   /* dated by the "this __ day of __" line above it */
  T("add_print", 152, 723.5, 512, { fillName: true })
];

/* Page 6: Bail Bond Agreement page 1, measured on this scan. Defendant block
   only; the indemnitor blocks are signed on the co-signers' own packets. */
const p6 = [
  T("agr_date", 58, 204, 168, { key: "sign_date" }), T("agr_defendant", 222, 204, 562, { key: "def_name" }),
  T("agr_indemnitor", 88, 226, 558, { key: "indemnitors" }), T("agr_power", 103, 248, 558, { key: "poa_number" }),
  T("agr_bond", 114, 272.5, 294, { key: "bond_amount" }),
  T("agr_day", 188, 334, 304, { key: "sign_day" }), T("agr_month", 342, 333.5, 498, { key: "sign_month" }),
  T("agr_yr", 523, 333, 560, { key: "sign_yy" }),
  { id: "agr_def_sig", x: 100, ruleTop: 375, w: 190, type: "Signature", required: true },
  T("agr_def_print", 100, 396, 280, { fillName: true })
];

export const DAA_FIELDS = { 1: p1, 2: p2, 3: p3, 5: p5, 6: p6 };
