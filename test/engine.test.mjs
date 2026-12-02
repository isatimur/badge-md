// Engine tests: examples, validation, CSV, roles and contrast, layout and
// duplex flipping, rendering, direction, and schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, MAX_NAME, LONG_NAME } from '../skills/badge-md/scripts/lib/validate.mjs';
import { renderBadges, renderPreview, previewPeople } from '../skills/badge-md/scripts/lib/render.mjs';
import { csvToPeople, parseCsv } from '../skills/badge-md/scripts/lib/csv.mjs';
import { planPages, sheetGrid, backSlot, pieceSize } from '../skills/badge-md/scripts/lib/layout.mjs';
import { buildModel, resolveRoles, BUILTIN_ROLES } from '../skills/badge-md/scripts/lib/model.mjs';
import { contrast, AA_TEXT } from '../skills/badge-md/scripts/lib/color.mjs';
import { textDir, langDir, notesToHtml } from '../skills/badge-md/scripts/lib/text.mjs';
import { SIZES, SIZE_IDS, SHEET_IDS, SIDES } from '../skills/badge-md/scripts/lib/sizes.mjs';
import { THEMES, THEME_IDS } from '../skills/badge-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const examples = fs.readdirSync(exDir).filter((f) => f.endsWith('.json')).map((f) => path.basename(f, '.json'));
const load = (name, dir = exDir) => ({
  doc: JSON.parse(fs.readFileSync(path.join(dir, `${name}.json`), 'utf8')),
  people: csvToPeople(fs.readFileSync(path.join(dir, `${name}.csv`), 'utf8')),
});
const ev = { event: 'Test Event' };
const one = [{ name: 'Ana Lo' }];
const errs = (doc, people = one) => validate(doc, people).errors.join('\n');

test('five or more examples, each with 8 to 12 people, all valid', () => {
  assert.ok(examples.length >= 5);
  for (const name of examples) {
    const { doc, people } = load(name);
    assert.ok(people.length >= 8 && people.length <= 12, `${name}: ${people.length} people`);
    assert.deepEqual(validate(doc, people).errors, [], name);
  }
});

test('the examples cover non-Latin and right-to-left names, and every theme', () => {
  const all = examples.map((n) => load(n));
  const names = all.flatMap((x) => x.people.map((p) => p.name)).join(' ');
  assert.match(names, /\p{Script=Arabic}|\p{Script=Hebrew}/u);
  assert.match(names, /\p{Script=Cyrillic}|\p{Script=Han}|\p{Script=Greek}|\p{Script=Hangul}/u);
  assert.deepEqual([...new Set(all.map((x) => x.doc.theme))].sort(), [...THEME_IDS].sort());
});

test('validate: required, unknown fields, enums, limits', () => {
  assert.deepEqual(validate(ev, one).errors, []);
  assert.match(errs({}), /"event" is required/);
  assert.match(errs({ ...ev, colour: 'red' }), /unknown field "colour"/);
  assert.match(errs({ ...ev, theme: 'ruled' }), /"theme" is "ruled"/);
  assert.match(errs({ ...ev, size: 'a5' }), /"size" is "a5"/);
  assert.match(errs({ ...ev, sheet: 'a3' }), /"sheet" is "a3"/);
  assert.match(errs({ ...ev, sides: 'both' }), /"sides" is "both"/);
  assert.match(errs({ ...ev, event: 'x'.repeat(61) }), /61 characters; the limit is 60/);
  assert.match(errs({ ...ev, back: 'info', sides: 'duplex' }), /"info" needs the text/);
  assert.match(errs({ ...ev, fields: ['a', 'b', 'c', 'd'] }), /room for 3/);
  assert.match(errs({ ...ev, fields: ['company'] }), /already prints/);
  assert.match(errs(ev, []), /there are no people/);
  assert.match(errs(ev, [{ name: ' ' }]), /"name" is empty/);
  assert.match(errs(ev, [{ name: 'A', role: 'wizard' }]), /role "wizard" is not known/);
});

test('validate: a new role needs a colour; a weak band label is refused with a fix', () => {
  assert.match(errs({ ...ev, roles: { mentor: { label: 'Mentor' } } }), /new role, so it needs a "color"/);
  const e = errs({ ...ev, roles: { speaker: { color: '#ffb800', text: '#ffffff' } } });
  assert.match(e, /contrast 1\.\d\d:1; it needs 4\.5:1\. Use #111111/);
  assert.deepEqual(validate({ ...ev, roles: { speaker: { color: '#ffb800', text: '#111111' } } }, one).errors, []);
});

test('every theme band and every custom band picks a label colour at WCAG AA', () => {
  for (const id of THEME_IDS) {
    const roles = resolveRoles(THEMES[id], { mentor: { color: '#7fd1ae' }, crew: { color: '#3a1d5c' } });
    for (const r of Object.values(roles)) assert.ok(contrast(r.color, r.ink) >= AA_TEXT, `${id}/${r.key}: ${r.ink} on ${r.color}`);
    for (const key of BUILTIN_ROLES) assert.ok(roles[key], `${id} has ${key}`);
  }
});

test('validate: long names warn; names over the size limit are refused', () => {
  for (const size of SIZE_IDS) {
    const warn = validate({ ...ev, size }, [{ name: 'x'.repeat(LONG_NAME[size] + 1) }]);
    assert.deepEqual(warn.errors, [], size);
    assert.match(warn.warnings.join(), /badge_name/);
    assert.match(errs({ ...ev, size }, [{ name: 'x'.repeat(MAX_NAME[size] + 1) }]), /Add a "badge_name" column/);
    assert.deepEqual(validate({ ...ev, size }, [{ name: 'x'.repeat(MAX_NAME[size] + 1), badge_name: 'X' }]).errors, []);
  }
});

test('validate: the contact QR must fit', () => {
  assert.match(errs({ ...ev, qr: true }, [{ name: 'A', company: 'c'.repeat(60), title: 't'.repeat(60), email: 'e'.repeat(90) }]), /contact QR needs \d+ bytes/);
});

test('CSV: quotes, BOM, CRLF, empty cells and header names', () => {
  const people = csvToPeople('﻿Name,Pronouns,Role,Dietary Needs\r\n"Lo, Ana",,speaker,"says ""hi"""\r\n');
  assert.deepEqual(people, [{ name: 'Lo, Ana', role: 'speaker', dietary_needs: 'says "hi"' }]);
  assert.deepEqual(parseCsv('a,b\n"x\ny",z\n'), [['a', 'b'], ['x\ny', 'z']]);
  assert.throws(() => csvToPeople('first,last\nA,B'), /"name" column/);
  assert.throws(() => csvToPeople('name\nA,B'), /more cells than the header/);
});

test('layout: sheets turn to fit more, and never place a badge off the page', () => {
  for (const size of SIZE_IDS) {
    for (const sides of SIDES) {
      for (const sheet of SHEET_IDS.filter((s) => s !== 'none')) {
        if (size === 'a6' && sides === 'fold') {
          // A folded A6 is 296 mm tall: it needs its own page, and the error says so.
          assert.throws(() => planPages({ count: 25, size, sheet, sides }), /"sheet": "none"/);
          continue;
        }
        const plan = planPages({ count: 25, size, sheet, sides });
        assert.ok(plan.perPage >= 1, `${size}/${sides}/${sheet}`);
        for (const page of plan.pages) {
          for (const s of page.slots) {
            assert.ok(s.x >= 5.99 && s.y >= 5.99, 'inside the margin');
            assert.ok(s.x + plan.piece.w <= plan.page.w - 5.99 && s.y + plan.piece.h <= plan.page.h - 5.99, 'inside the margin');
          }
        }
      }
    }
  }
  // A4 is 2 mm too narrow for two 4-inch badges with crop marks, so it turns.
  assert.equal(sheetGrid('a4', pieceSize('4x3', 'single')).perPage, 4);
  assert.ok(sheetGrid('a4', pieceSize('4x3', 'single')).page.w > 290);
  assert.equal(sheetGrid('letter', pieceSize('4x3', 'single')).perPage, 6);
  assert.equal(sheetGrid('a4', pieceSize('cr80', 'single')).perPage, 10);
  const none = planPages({ count: 3, size: 'a6', sheet: 'none', sides: 'duplex' });
  assert.deepEqual(none.pages.map((p) => p.side), ['front', 'back', 'front', 'back', 'front', 'back']);
});

// Turn the printed sheet over on its long edge and find where a back badge
// lands, seen from the front. A portrait sheet turns like a book (about the
// vertical axis); a landscape sheet turns like a wall calendar (about the
// horizontal axis). A badge on a lanyard spins about its vertical axis, so the
// back must read upright after a book turn of the badge itself.
function turnOver(page, piece, slot) {
  if (page.h >= page.w) return { x: page.w - slot.x - piece.w, y: slot.y, upright: slot.rotate === 0 };
  // A calendar turn shows the back upside down to someone who spins the badge
  // like a book, so the back must be printed turned 180 degrees.
  return { x: slot.x, y: page.h - slot.y - piece.h, upright: slot.rotate === 180 };
}

test('duplex: every back lands behind its own front and reads upright on a lanyard (flip on long edge)', () => {
  for (const size of SIZE_IDS) {
    for (const sheet of SHEET_IDS) {
      const plan = planPages({ count: 13, size, sheet, sides: 'duplex' });
      for (let p = 0; p < plan.pages.length; p += 2) {
        const [front, back] = [plan.pages[p], plan.pages[p + 1]];
        assert.equal(front.side, 'front');
        assert.equal(back.side, 'back');
        for (const b of back.slots) {
          const f = front.slots.find((s) => s.i === b.i);
          const seen = turnOver(plan.page, plan.piece, b);
          assert.ok(Math.abs(seen.x - f.x) < 0.02 && Math.abs(seen.y - f.y) < 0.02, `${size}/${sheet}: badge ${b.i} back at ${seen.x},${seen.y}, front at ${f.x},${f.y}`);
          assert.ok(seen.upright, `${size}/${sheet}: badge ${b.i} back reads upside down`);
        }
      }
    }
  }
  // An odd column count on a portrait sheet: the mirror is not the identity.
  assert.deepEqual(backSlot({ w: 210, h: 297 }, { w: 76.2, h: 101.6 }, 28.8, 10), { x: 105, y: 10, rotate: 0 });
});

test('fold: one piece twice as tall, back panel on top turned 180 degrees, fold marks', () => {
  const plan = planPages({ count: 4, size: '4x3', sheet: 'letter', sides: 'fold' });
  assert.equal(plan.piece.h, SIZES['4x3'].h * 2);
  assert.ok(plan.marks.folds.length >= 1);
  const { doc, people } = load('tidewater-symposium');
  const { html } = renderBadges(doc, people);
  assert.match(html, /\.piece\.fold \.panel-back\{top:0;transform:rotate\(180deg\)\}/);
  assert.equal((html.match(/class="piece fold"/g) || []).length, people.length);
  assert.match(html, /class="fold"/);
});

test('render: crop marks on sheets, @page matches the sheet, one badge per person', () => {
  const { doc, people } = load('northlight-summit');
  const { html, plan } = renderBadges(doc, people, { sheet: 'a4', sides: 'single' });
  assert.match(html, new RegExp(`@page\\{size:${plan.page.w}mm ${plan.page.h}mm;margin:0\\}`));
  assert.match(html, /<svg class="marks"/);
  assert.equal((html.match(/class="badge /g) || []).length, people.length);
  const solo = renderBadges(doc, people, { sheet: 'none', sides: 'single' });
  assert.doesNotMatch(solo.html, /<svg class="marks"/);
  assert.match(solo.html, /@page\{size:101.6mm 76.2mm;margin:0\}/);
});

test('render: pronouns print only when given; names carry the 24 pt floor', () => {
  const { html } = renderBadges(ev, [{ name: 'Ana Lo', pronouns: 'she/her' }, { name: 'Li Wei' }], { sheet: 'none' });
  assert.equal((html.match(/class="b-pron"/g) || []).length, 1);
  assert.match(html, /data-nmin="24"/);
  assert.doesNotMatch(html, /b-pron">\s*<bdi><\/bdi>/);
});

test('render: badge_name prints instead of the name; the QR holds the full name', () => {
  const { html } = renderBadges({ ...ev, qr: true }, [{ name: 'Alexandra Konstantinidou', badge_name: 'Alex K.' }], { sheet: 'none' });
  assert.match(html, /<h2 class="b-name"><bdi>Alex K\.<\/bdi>/);
  assert.match(html, /Contact card for Alexandra Konstantinidou/);
});

test('render: right-to-left pages and names', () => {
  const { doc, people } = load('qamar-data-forum');
  const { html } = renderBadges(doc, people);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /data-dir="rtl"/);
  assert.match(html, /<bdi class="rtl">/);
  assert.match(html, /Noto\+Sans\+Arabic/);
  const mixed = renderBadges(ev, [{ name: 'יעל כהן' }, { name: 'Мирон Беляев' }, { name: '王小明' }], { sheet: 'none' }).html;
  assert.match(mixed, /<html lang="en" dir="ltr"/);
  assert.match(mixed, /יעל כהן/);
  assert.match(mixed, /Noto\+Sans\+Hebrew/);
  assert.match(mixed, /Noto\+Sans\+SC/);
});

test('render: custom fields print with labels, and only for people who have them', () => {
  const { html } = renderBadges({ ...ev, fields: [{ key: 'table', label: 'Table no.' }, 'track'] }, [{ name: 'A', table: '7' }, { name: 'B' }], { sheet: 'none' });
  assert.equal((html.match(/<dl class="b-fields">/g) || []).length, 1);
  assert.match(html, /<dt><bdi>Table no\.<\/bdi><\/dt><dd><bdi>7<\/bdi><\/dd>/);
});

test('preview: the first person and the longest name, in each theme asked for', () => {
  const people = [{ name: 'Ana' }, { name: 'Bartholomew Fitzgerald-Ashcombe' }, { name: 'Li' }];
  assert.deepEqual(previewPeople(people).map((p) => p.name), ['Ana', 'Bartholomew Fitzgerald-Ashcombe']);
  const html = renderPreview(ev, people, { themes: ['bold', 'neon', 'meetup'] });
  assert.equal((html.match(/<figure/g) || []).length, 3);
  assert.throws(() => renderPreview(ev, people, { themes: ['ruled'] }), /unknown theme/);
});

test('model: CLI options override the document', () => {
  const m = buildModel({ ...ev, theme: 'swiss', size: 'a6' }, one, { theme: 'neon', size: 'cr80' });
  assert.equal(m.theme.id, 'neon');
  assert.equal(m.size, 'cr80');
});

test('text helpers: direction and notes', () => {
  assert.equal(textDir('سلمى'), 'rtl');
  assert.equal(textDir('123 Ana'), 'ltr');
  assert.equal(langDir('he-IL'), 'rtl');
  assert.equal(notesToHtml('a\nb\n\n- x\n- y'), '<p dir="auto">a<br>b</p>\n<ul><li dir="auto">x</li><li dir="auto">y</li></ul>');
});

test('the schema agrees with the engine', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(root, 'schema', 'badge-md.schema.json'), 'utf8'));
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.size.enum, SIZE_IDS);
  assert.deepEqual(schema.properties.sheet.enum, SHEET_IDS);
  assert.deepEqual(schema.properties.sides.enum, SIDES);
  const fields = Object.keys(schema.properties);
  for (const f of fields.filter((k) => k !== '$schema')) {
    assert.doesNotMatch(errs({ ...ev, [f]: undefined }), new RegExp(`unknown field "${f.replace('$', '\\$')}"`));
  }
  assert.match(errs({ ...ev, nope: 1 }), /allowed: event, subtitle/);
  assert.equal(fs.readFileSync(path.join(root, 'skills', 'badge-md', 'schema.json'), 'utf8'), fs.readFileSync(path.join(root, 'schema', 'badge-md.schema.json'), 'utf8'));
});

test('every theme is a full identity: own fonts, five role colours, CSS scoped to the theme', () => {
  const fonts = new Set();
  for (const id of THEME_IDS) {
    const t = THEMES[id];
    assert.ok(t.label && t.mood && t.css.includes(`.theme-${id}`), id);
    assert.ok(t.fonts.length >= 1, id);
    fonts.add(t.fonts.join('|'));
    for (const role of BUILTIN_ROLES) assert.match(t.roles[role], /^#[0-9a-f]{6}$/i, `${id}/${role}`);
    assert.doesNotMatch(t.fonts.join(), /^Inter\b/);
  }
  assert.equal(fonts.size, THEME_IDS.length, 'each theme has its own type');
});
