// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every event field, person field, role label and
//      custom field, in every theme, size and sides mode;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderBadges, renderPreview } from '../skills/badge-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/badge-md/scripts/themes/index.mjs';
import { SIZE_IDS, SIDES } from '../skills/badge-md/scripts/lib/sizes.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '- <b onmouseover=alert(1)>list item</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const DOC_FIELDS = ['event', 'subtitle', 'info', 'greeting'];
const PERSON_FIELDS = ['name', 'badge_name', 'pronouns', 'company', 'title', 'email', 'phone', 'url', 'track'];

/** The only <script> is the fit script; no tag carries an on* handler; the only SVGs are ours. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b)\b/i, `${label}: injected tag`);
  for (const [svg] of html.matchAll(/<svg\b[^>]*>/gi)) {
    assert.ok(svg.startsWith('<svg class="marks"') || svg.includes('class="qr-svg"'), `${label}: injected ${svg.slice(0, 60)}`);
  }
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
}

const base = { event: 'E', back: 'info', info: 'Wi-Fi', fields: ['track'] };
const person = { name: 'Ana Lo', role: 'crew' };
const roles = (label) => ({ crew: { label, color: '#1f6feb' } });

test('attack strings in every field, theme, size and sides mode are escaped', () => {
  for (const attack of ATTACKS) {
    for (const theme of THEME_IDS) {
      for (const size of SIZE_IDS) {
        for (const sides of SIDES) {
          const opts = { theme, size, sides, sheet: 'none' };
          for (const f of DOC_FIELDS) assertSafe(renderBadges({ ...base, roles: roles('Crew'), [f]: attack }, [person], opts).html, `${f}/${theme}/${size}/${sides}`);
          // A QR holds at most 213 bytes, so the person test runs with and without it.
          const p = Object.fromEntries(PERSON_FIELDS.map((f) => [f, attack]));
          assertSafe(renderBadges({ ...base, qr: true, roles: roles(attack) }, [{ name: attack, title: attack, role: 'crew' }], opts).html, `qr/${theme}/${size}/${sides}`);
          assertSafe(renderBadges({ ...base, roles: roles(attack) }, [{ ...p, role: 'crew' }], opts).html, `person/${theme}/${size}/${sides}`);
        }
      }
    }
  }
});

test('field labels, the lang attribute and the title cannot break out', () => {
  const html = renderBadges({ event: '</title><script>x</script>', lang: 'en" onload="alert(1)', fields: [{ key: 'track', label: '<img src=x>' }] }, [{ name: 'A', track: 'T' }]).html;
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'labels');
});

test('preview escapes too', () => {
  const html = renderPreview({ event: ATTACKS[0], subtitle: ATTACKS[1], greeting: ATTACKS[2], back: 'info', sides: 'duplex', info: ATTACKS[6] }, [{ name: ATTACKS[3], pronouns: ATTACKS[4], company: ATTACKS[5] }, { name: ATTACKS[1] + ATTACKS[2] }], { themes: THEME_IDS.slice(0, 3) });
  assertSafe(html, 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '\n\n', '- ', 'مرحبا', 'שלום', '種', '🎟', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 300;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = { event: text(10), subtitle: text(8), greeting: text(5), info: text(40), back: 'info', sides: 'duplex', qr: true, fields: ['track'], roles: { crew: { label: text(6), color: '#e4002b' } } };
    const people = [{ name: text(12), pronouns: text(4), company: text(8), title: text(6), track: text(6), role: 'crew' }];
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderBadges(doc, people, { theme, sheet: 'none' }).html, `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
