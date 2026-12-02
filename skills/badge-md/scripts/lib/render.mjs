// Render badges to one self-contained HTML file.
// The output is print-ready: @page matches the page, every page is one sheet
// (or one badge), and a small inline script sizes each name to fit its badge
// without going under the 24 pt floor. It sets data-fit="ok" on <html> when
// every badge fits, for the print check.

import { esc, langDir, textDir, notesToHtml, scriptFonts, FALLBACK_FONTS } from './text.mjs';
import { SIZES, SHEETS, NAME_MIN_PT } from './sizes.mjs';
import { planPages, MARK } from './layout.mjs';
import { buildModel } from './model.mjs';
import { qrSvg } from './qr.mjs';
import { vcard } from './vcard.mjs';
import { THEMES, THEME_IDS } from '../themes/index.mjs';

// QR side length per badge size, in mm. Big enough for a phone at arm's length.
const QR_MM = { '4x3': 19, a6: 24, '3x4': 19, cr80: 17 };

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d9dad6;padding:36px 16px 56px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.pages{display:flex;flex-direction:column;align-items:center;gap:14px}
.page-label{font:500 13px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#33363b;margin-top:18px}
.page-label:first-child{margin-top:0}
.page{position:relative;flex:none;background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.08),0 12px 32px rgba(0,0,0,.16)}
.slot{position:absolute}
.slot.turn{transform:rotate(180deg)}
.marks{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.piece{position:relative;width:100%;height:100%}
.piece.fold .panel{position:absolute;left:0;width:100%;height:50%}
.piece.fold .panel-back{top:0;transform:rotate(180deg)}
.piece.fold .panel-front{bottom:0}
.badge{position:relative;width:var(--bw);height:var(--bh);overflow:hidden;display:flex;flex-direction:column;font-size:var(--base);line-height:1.2;overflow-wrap:anywhere}
.badge bdi.rtl,[dir=rtl] .badge *{letter-spacing:0!important}
.b-event,.b-role{flex:none}
.b-main{flex:1 1 auto;min-height:0;min-width:0;display:flex;flex-direction:column;overflow:hidden;font-size:calc(var(--meta,1) * 1em)}
.b-namebox{flex:1 1 0;min-height:0;display:flex;flex-direction:column;justify-content:center}
.b-name{font-size:var(--name-pt,${NAME_MIN_PT}pt);line-height:1;white-space:nowrap;overflow-wrap:normal}
.b-name.wrap{white-space:normal;text-wrap:balance;word-break:keep-all}
.badge .b-name[data-dir=rtl]{line-height:1.22;padding-bottom:.2em}
.b-name.tight{white-space:normal;overflow-wrap:anywhere;hyphens:auto}
.badge .b-name.many{line-height:1.08}
.badge.lean-1 .b-fields,.badge.lean-2 .b-fields,.badge.lean-2 .b-org{display:none}
.badge .b-name.many[data-dir=rtl]{line-height:1.3}
.b-foot{flex:none;display:flex;align-items:flex-end;gap:.9em}
.b-meta{flex:1 1 auto;min-width:0}
.b-qr{flex:none;width:var(--qr);height:var(--qr);background:#fff}
.b-qr svg{display:block;width:100%;height:100%}
.b-fields{display:flex;flex-wrap:wrap;gap:.25em .9em}
.b-fields div{display:flex;gap:.35em;align-items:baseline}
.b-info p+p,.b-info p+ul,.b-info ul+p,.b-info ul+ul{margin-top:.5em}
.b-info ul{list-style:none}
.b-info li{position:relative;padding-inline-start:1em}
.b-info li::before{content:"\\2013";position:absolute;inset-inline-start:0}
.preview-row{display:flex;flex-wrap:wrap;gap:28px;justify-content:center;align-items:flex-start;margin-bottom:36px}
.preview{display:flex;flex-direction:column;align-items:center;gap:10px}
.preview .pair{display:flex;gap:18px;flex-wrap:wrap;justify-content:center;align-items:flex-start}
.preview .badge{box-shadow:0 1px 2px rgba(0,0,0,.08),0 12px 32px rgba(0,0,0,.16)}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
@media print{
  html,body{width:var(--page-w);background:none}
  body{padding:0}
  .pages{display:block}
  .page-label{display:none}
  .page{box-shadow:none;break-after:page;page-break-after:always}
  .page:last-child{break-after:auto;page-break-after:auto}
}`;

// Size each name: the largest size from data-nmax down to data-nmin (points)
// that fits on one line, or on two lines when that is clearly larger. A name
// that fits neither way goes to the floor on as many lines as it needs, with
// open leading (class "many") so the lines never touch; as a last resort it
// breaks inside a word ("tight"). The name never goes under the floor.
// Then, while the badge or the name still overflows, shrink the small text
// (company, fields, pronouns) a little to give the name more room.
const FIT_SCRIPT = `(function(){
function lines(el){var lh=parseFloat(getComputedStyle(el).lineHeight)||1;return Math.round(el.offsetHeight/lh);}
function room(box){var cs=getComputedStyle(box);return box.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);}
function nameFits(box,el){return el.scrollWidth<=el.clientWidth+0.5&&el.offsetHeight<=room(box)+0.5;}
function fits(box,el,max){return nameFits(box,el)&&lines(el)<=max;}
function best(b,box,el,mode,max,hi,lo){el.className='b-name'+(mode?' '+mode:'');for(var s=hi;s>=lo;s-=1){b.style.setProperty('--name-pt',s+'pt');if(fits(box,el,max))return s;}return 0;}
function fitName(b){var box=b.querySelector('.b-namebox'),el=b.querySelector('.b-name');if(!box||!el)return;
var hi=parseFloat(b.dataset.nmax),lo=parseFloat(b.dataset.nmin);
var one=best(b,box,el,'',1,hi,lo);var two=best(b,box,el,'wrap',2,hi,lo);
var mode='',s=one;if(two&&(!one||two>=one*1.18)){mode='wrap';s=two;}
if(!s){s=lo;mode=best(b,box,el,'wrap many',99,lo,lo)?'wrap many':'tight many';}
el.className='b-name'+(mode?' '+mode:'');b.style.setProperty('--name-pt',s+'pt');
if(lines(el)<3)el.classList.remove('many');
b.setAttribute('data-name-pt',String(s));b.setAttribute('data-name-lines',String(lines(el)));}
function nameOver(b){var el=b.querySelector('.b-name'),box=b.querySelector('.b-namebox');return !!(el&&box&&!nameFits(box,el));}
function over(b){var m=b.querySelector('.b-main');return b.scrollHeight>b.clientHeight+1||(m&&m.scrollHeight>m.clientHeight+1)||nameOver(b);}
function fit(){var bad=0;document.querySelectorAll('.badge').forEach(function(b){var k=1;b.style.setProperty('--meta','1');b.classList.remove('lean-1','lean-2');b.removeAttribute('data-lean');fitName(b);
while(over(b)&&k>0.76){k=Math.round((k-0.06)*100)/100;b.style.setProperty('--meta',String(k));fitName(b);}
for(var l=1;l<=2&&over(b);l++){b.classList.add('lean-'+l);fitName(b);b.setAttribute('data-lean',String(l));}
b.setAttribute('data-meta',String(k));var ok=!over(b);b.setAttribute('data-fit',ok?'ok':'overflow');if(!ok)bad++;});
document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

const ARABIC_SCRIPT_LANGS = new Set(['ar', 'fa', 'ur', 'ps', 'sd', 'ug', 'ckb']);

const mm = (n) => `${Math.round(n * 100) / 100}mm`;

function fontLink(themes, text) {
  const families = [...new Set([...themes.flatMap((t) => t.fonts || []), ...scriptFonts(text)])];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

/** Every piece of user text, joined, to find the scripts that need fonts. */
function allText(model) {
  const parts = [model.event, model.subtitle, model.info, model.greeting, ...Object.values(model.roles).map((r) => r.label), ...model.fields.map((f) => f.label)];
  for (const p of model.people) parts.push(...Object.values(p).filter((v) => typeof v === 'string'));
  return parts.join(' ');
}

// Each value is isolated in <bdi>, so a right-to-left name sits correctly in a
// left-to-right badge. Arabic and Hebrew drop the theme's letter-spacing,
// which would break joined letters.
const bdi = (text) => `<bdi${textDir(text) === 'rtl' ? ' class="rtl"' : ''}>${esc(text)}</bdi>`;

function eventHead(model) {
  return `<div class="b-event"><span class="b-event-name">${bdi(model.event)}</span>${model.subtitle ? `<span class="b-sub">${bdi(model.subtitle)}</span>` : ''}</div>`;
}

function roleBand(person) {
  return `<div class="b-role"><span class="b-role-label">${bdi(person.role.label)}</span></div>`;
}

function qrBlock(model, person) {
  const svg = qrSvg(vcard(person), { dark: '#111111', light: '#ffffff', title: esc(`Contact card for ${person.name}`) });
  return `<div class="b-qr">${svg}</div>`;
}

function metaBlock(model, person) {
  const org = [person.title, person.company].filter(Boolean);
  const fields = model.fields.filter((f) => person[f.key]);
  let html = '';
  // A middle dot looks like the Arabic zero, so Arabic-script pages use a comma.
  const sep = ARABIC_SCRIPT_LANGS.has(model.lang.toLowerCase().split('-')[0]) ? '، ' : ' · ';
  if (org.length) html += `<p class="b-org">${org.map((t, i) => `<span class="${i === 0 && person.title ? 'b-title' : 'b-company'}">${bdi(t)}</span>`).join(`<span class="b-dot" aria-hidden="true">${sep}</span>`)}</p>`;
  if (fields.length) html += `<dl class="b-fields">${fields.map((f) => `<div><dt>${bdi(f.label)}</dt><dd>${bdi(person[f.key])}</dd></div>`).join('')}</dl>`;
  return html;
}

function badgeAttrs(model, person, side) {
  const s = SIZES[model.size];
  const t = model.theme;
  const nmax = Math.max(NAME_MIN_PT, Math.round(s.nameMax * (t.nameScale || 1)));
  const style = `--bw:${mm(s.w)};--bh:${mm(s.h)};--base:${s.base}pt;--qr:${mm(QR_MM[model.size])};--role:${person.role.color};--role-ink:${person.role.ink}`;
  return `class="badge theme-${t.id} size-${model.size} side-${side}" data-role="${esc(person.role.key)}" data-nmax="${nmax}" data-nmin="${NAME_MIN_PT}" style="${style}"`;
}

/** The front of one badge. Every user string is escaped here. */
export function badgeFront(model, person, { qr = model.qr } = {}) {
  const printed = person.badge_name || person.name;
  const meta = metaBlock(model, person);
  const foot = meta || qr ? `<div class="b-foot"><div class="b-meta">${meta}</div>${qr ? qrBlock(model, person) : ''}</div>` : '';
  return `<section ${badgeAttrs(model, person, 'front')}>
${eventHead(model)}
<div class="b-main">${model.greeting ? `<p class="b-greet">${bdi(model.greeting)}</p>` : ''}<div class="b-namebox"><h2 class="b-name"${textDir(printed) === 'rtl' ? ' data-dir="rtl"' : ''}>${bdi(printed)}</h2></div>${person.pronouns ? `<p class="b-pron">${bdi(person.pronouns)}</p>` : ''}${foot}</div>
${roleBand(person)}
</section>`;
}

/** The info back: the owner's name small, the event text, and the QR. */
export function badgeInfo(model, person) {
  return `<section ${badgeAttrs(model, person, 'back')}>
${eventHead(model)}
<div class="b-main b-back"><p class="b-owner">${bdi(person.badge_name || person.name)}</p><div class="b-info">${notesToHtml(model.info)}</div>${model.qr ? `<div class="b-foot"><div class="b-meta"></div>${qrBlock(model, person)}</div>` : ''}</div>
${roleBand(person)}
</section>`;
}

/** Where the QR goes: on the info back when there is one, else on the front. */
const qrOnFront = (model) => model.qr && model.back !== 'info';

function backOf(model, person) {
  return model.back === 'info' ? badgeInfo(model, person) : badgeFront(model, person, { qr: qrOnFront(model) });
}

/** One cut piece: a badge, a badge back, or a fold piece (back on top, turned). */
function piece(model, person, side) {
  if (model.sides === 'fold') {
    return `<div class="piece fold"><div class="panel panel-back">${backOf(model, person)}</div><div class="panel panel-front">${badgeFront(model, person, { qr: qrOnFront(model) })}</div></div>`;
  }
  return side === 'back' ? backOf(model, person) : badgeFront(model, person, { qr: qrOnFront(model) });
}

function cropMarks(plan) {
  const m = plan.marks;
  if (!m) return '';
  const { gap, len } = MARK;
  const line = (x1, y1, x2, y2, cls = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${cls} />`;
  const out = [];
  for (const x of m.xs) out.push(line(x, m.top - gap, x, m.top - gap - len), line(x, m.bottom + gap, x, m.bottom + gap + len));
  for (const y of m.ys) out.push(line(m.left - gap, y, m.left - gap - len, y), line(m.right + gap, y, m.right + gap + len, y));
  for (const y of m.folds) out.push(line(m.left - gap, y, m.left - gap - len, y, ' class="fold"'), line(m.right + gap, y, m.right + gap + len, y, ' class="fold"'));
  return `<svg class="marks" viewBox="0 0 ${plan.page.w} ${plan.page.h}" preserveAspectRatio="none" aria-hidden="true"><g stroke="#000" stroke-width="0.2" fill="none">${out.join('')}</g><style>.fold{stroke-dasharray:0.8 0.6}</style></svg>`;
}

function pageLabel(model, plan, page, n) {
  const sheet = model.sheet !== 'none';
  const where = sheet ? `Sheet ${page.sheet + 1}` : `Badge ${page.sheet + 1}`;
  if (page.side === 'back') return `${where}, back · print double-sided, flip on long edge`;
  return `${where}${model.sides === 'duplex' ? ', front' : ''} · page ${n} of ${plan.pages.length}`;
}

function htmlPage({ model, themes, title, pageSize, body, webfonts }) {
  const lang = model.lang;
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${webfonts ? fontLink(themes, allText(model)) : ''}
<style>
@page{size:${mm(pageSize.w)} ${mm(pageSize.h)};margin:0}
:root{--page-w:${mm(pageSize.w)};--page-h:${mm(pageSize.h)};--fallback:${FALLBACK_FONTS}}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/**
 * Render every badge for an event. people is the list from the CSV or doc.people.
 * opts: theme, size, sheet, sides (each overrides the document), webfonts.
 */
export function renderBadges(doc, people, opts = {}) {
  const model = buildModel(doc, people, opts);
  const plan = planPages({ count: model.people.length, size: model.size, sheet: model.sheet, sides: model.sides });
  const pages = plan.pages
    .map((page, n) => {
      const slots = page.slots
        .map((s) => `<div class="slot${s.rotate ? ' turn' : ''}" style="left:${mm(s.x)};top:${mm(s.y)};width:${mm(plan.piece.w)};height:${mm(plan.piece.h)}" data-i="${s.i}">${piece(model, model.people[s.i], page.side)}</div>`)
        .join('\n');
      return `<p class="page-label">${esc(pageLabel(model, plan, page, n + 1))}</p>
<div class="page page-${page.side}" data-sheet="${page.sheet}" style="width:${mm(plan.page.w)};height:${mm(plan.page.h)}">${cropMarks(plan)}
${slots}
</div>`;
    })
    .join('\n');
  const html = htmlPage({ model, themes: [model.theme], title: `${model.event} · badges`, pageSize: plan.page, body: `<main class="pages">\n${pages}\n</main>`, webfonts: opts.webfonts !== false });
  return { html, plan, model };
}

/** Pick sample people for a preview: the first, and the longest printed name. */
export function previewPeople(people) {
  if (people.length < 2) return people.slice(0, 1);
  const len = (p) => [...String(p.badge_name || p.name || '')].length;
  const longest = people.reduce((a, b) => (len(b) > len(a) ? b : a), people[0]);
  return longest === people[0] ? people.slice(0, 2) : [people[0], longest];
}

/** The same sample badges in several themes side by side, for the user to pick one. */
export function renderPreview(doc, people, { themes = THEME_IDS.slice(0, 3), size, sides, webfonts = true } = {}) {
  const sample = previewPeople(people);
  const list = themes.map((id) => {
    if (!THEMES[id]) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
    return THEMES[id];
  });
  let model;
  const figures = list.map((t) => {
    model = buildModel(doc, sample, { theme: t.id, size, sides });
    const badges = model.people.map((p) => badgeFront(model, p, { qr: qrOnFront(model) })).join('');
    const back = model.back === 'info' ? badgeInfo(model, model.people[0]) : '';
    return `<figure class="preview"><div class="pair">${badges}${back}</div><figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`;
  });
  const s = SIZES[model.size];
  return htmlPage({ model, themes: list, title: `${model.event} · theme preview`, pageSize: { w: s.w, h: s.h }, body: `<main class="preview-row">\n${figures.join('\n')}\n</main>`, webfonts });
}

export { SHEETS };
