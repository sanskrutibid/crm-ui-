// Run (Angular project root me):
//   node apply-grey.js --check   -> sirf files ki list
//   node apply-grey.js           -> grey theme apply
//   node apply-grey.js --undo    -> grey theme hata do
const fs = require('fs');
const path = require('path');

const START = '/* GREY-THEME-START */';
const END = '/* GREY-THEME-END */';

const BLOCK = `${START}
.contact-card.active-card { background:#e5e7eb !important; border:1px solid #9ca3af !important; border-left:4px solid #6b7280 !important; color:#1f2937 !important; text-shadow:none !important; }
.contact-card.active-card * { color:#1f2937 !important; }
.contact-card.active-card .metric-badge, .contact-card.active-card .new-tag-pill { background:#fff; border:1px solid #d1d5db; }
.contact-card.active-card .priority-badge { background:#6b7280; color:#fff !important; }

.lead-hero-section { background:linear-gradient(135deg,#f3f4f6,#e5e7eb) !important; border:1px solid #d1d5db; color:#1f2937 !important; text-shadow:none !important; }
.lead-hero-section * { color:#374151 !important; }
.lead-hero-section .hero-avatar { background:#d1d5db; border:3px solid #fff; }
.lead-hero-section .pill-badge-dark { background:#6b7280; color:#fff !important; }

.contacts-main .top-actions > button, .contacts-main .top-actions .folder-btn, .contacts-main .top-actions .action-trigger-btn { background:#eef0f3 !important; color:#1f2937 !important; }
.contacts-main .top-actions > button:hover, .contacts-main .top-actions .folder-btn:hover, .contacts-main .top-actions .action-trigger-btn:hover { background:#d1d5db !important; color:#111827 !important; }
.contacts-main .top-actions > button *, .contacts-main .top-actions .folder-btn *, .contacts-main .top-actions .action-trigger-btn * { color:inherit !important; }
.contacts-main .top-actions > button.is-starred { background:#fef9c3 !important; color:#854d0e !important; }

.dropdown-btn { background:#eef0f3 !important; color:#1f2937 !important; }
.filter-arrow { color:#4b5563; }
.btn-search-blue, .mic-btn, .panel-icon-circle, .view-more-btn { background:#e5e7eb; color:#1f2937; box-shadow:none; }
.btn-search-blue:hover, .mic-btn:hover, .view-more-btn:hover { background:#d1d5db; }
.search-container:focus-within { border-color:#6b7280; }
.property-info-card i { background:#eef0f3; color:#4b5563; }
.panel-data h2 { color:#1f2937 !important; }
/* text ko dark karne ke liye strong rules */
.contact-card.contact-card.active-card.active-card * { color:#1f2937 !important; text-shadow:none !important; }
.contact-card.contact-card.active-card.active-card .priority-badge { color:#fff !important; }
.lead-hero-section.lead-hero-section.lead-hero-section * { color:#374151 !important; text-shadow:none !important; opacity:1 !important; }
.lead-hero-section.lead-hero-section.lead-hero-section .pill-badge-dark { color:#fff !important; }
/* detail cards: hover ho ya na ho, text dark */
.table-info-row.table-info-row *, .table-info-row.table-info-row:hover * { color:#111827 !important; opacity:1 !important; }
.table-info-row.table-info-row .row-title-lbl, .table-info-row.table-info-row .info-cell-icon, .table-info-row.table-info-row .info-cell-icon * { color:#374151 !important; }
.table-info-row.table-info-row .row-title-lbl { font-weight:600; }
.table-info-row.table-info-row .highlight-blue { color:#1d4ed8 !important; }
.property-info-card.property-info-card label, .property-info-card.property-info-card i { color:#374151 !important; opacity:1 !important; }
.property-info-card.property-info-card h4 { color:#111827 !important; opacity:1 !important; }
/* property cards: bada font, dark text */
.property-info-card.property-info-card.property-info-card label { font-size:14px !important; font-weight:600 !important; color:#111827 !important; }
.property-info-card.property-info-card.property-info-card h4 { font-size:15px !important; font-weight:700 !important; color:#030712 !important; }
.property-info-card.property-info-card.property-info-card i { font-size:14px !important; color:#111827 !important; }
/* opportunity cards: property jaisa font size */
.table-info-row.table-info-row.table-info-row .row-title-lbl { font-size:14px !important; font-weight:600 !important; color:#111827 !important; }
.table-info-row.table-info-row.table-info-row .row-desc-val { font-size:15px !important; font-weight:700 !important; color:#030712 !important; }
.table-info-row.table-info-row.table-info-row .row-desc-val.highlight-blue { color:#1d4ed8 !important; }
.table-info-row.table-info-row.table-info-row .info-cell-icon { font-size:14px !important; color:#111827 !important; }
.table-info-row.table-info-row.table-info-row:hover { background:#f3f4f6 !important; }
/* description line: thoda bada */
.lead-hero-section.lead-hero-section p, .lead-hero-section.lead-hero-section .assignment-stamp, .lead-hero-section.lead-hero-section .status-sub-line, .lead-hero-section.lead-hero-section .status-sub-line * { font-size:17px !important; line-height:1.6 !important; }
${END}`;

const root = path.join(process.cwd(), 'src', 'app');
if (!fs.existsSync(root)) {
  console.log('src/app nahi mila. Script ko Angular project root me chalayein.');
  process.exit(1);
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const files = walk(root).filter(f => {
  const rel = path.relative(root, f);
  return /\.s?css$/.test(f) && /opp|propert/i.test(rel) && !/create|add|edit|form/i.test(rel);
});

const mode = process.argv[2];
const old = /\n*\/\* GREY-THEME-START \*\/[\s\S]*?\/\* GREY-THEME-END \*\/\n?/g;

for (const f of files) {
  const rel = path.relative(process.cwd(), f);
  if (mode === '--check') { console.log(rel); continue; }
  const clean = fs.readFileSync(f, 'utf8').replace(old, '\n');
  const out = mode === '--undo' ? clean : clean.trimEnd() + '\n\n' + BLOCK + '\n';
  fs.writeFileSync(f, out);
  console.log((mode === '--undo' ? 'Removed: ' : 'Updated: ') + rel);
}
console.log('Total files: ' + files.length);
