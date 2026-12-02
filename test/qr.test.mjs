// The QR encoder is checked against an independent decoder, jsQR (a dev dependency).
// The encoder and these decode tests come from menu-md (https://github.com/isatimur/menu-md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qrMatrix, qrSvg } from '../skills/badge-md/scripts/lib/qr.mjs';
import { vcard, vcardEscape, byteLength, QR_MAX_BYTES } from '../skills/badge-md/scripts/lib/vcard.mjs';

let jsQR = null;
try {
  jsQR = (await import('jsqr')).default;
} catch {
  /* jsqr not installed: the decode tests skip */
}

function decode(matrix, scale = 4) {
  const quiet = 4;
  const n = (matrix.length + quiet * 2) * scale;
  const px = new Uint8ClampedArray(n * n * 4).fill(255);
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (!dark) return;
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const i = (((y + quiet) * scale + dy) * n + (x + quiet) * scale + dx) * 4;
        px[i] = px[i + 1] = px[i + 2] = 0;
      }
    }
  }));
  return jsQR(px, n, n);
}

const SAMPLES = [
  'https://x.co',
  'https://isatimur.github.io/badge-md/',
  'Café · badge · 日本語',
  `https://badge.example/${'a'.repeat(120)}`,
  `https://badge.example/${'b'.repeat(190)}`,
  vcard({ name: 'Ines Albuquerque', company: 'Harbourline Studio', title: 'Design Director', email: 'ines@example.org' }),
  vcard({ name: 'سلمى العتيبي', company: 'مختبر الواحة للبيانات', email: 'salma@example.org' }),
  vcard({ name: 'Mirela Stan, PhD', company: 'Acme; Sons', phone: '+351 900 000 000' }),
];

for (const text of SAMPLES) {
  test(`QR decodes back to the same text (${byteLength(text)} bytes)`, { skip: !jsQR && 'jsqr not installed' }, () => {
    const result = decode(qrMatrix(text));
    assert.ok(result, 'decoder found no QR code');
    assert.equal(result.data, text);
  });
}

test('QR picks the smallest version that fits', () => {
  assert.equal(qrMatrix('https://x.co').length, 21); // version 1
  assert.equal(qrMatrix(`https://badge.example/${'b'.repeat(190)}`).length, 57); // version 10
});

test('QR rejects text longer than version 10 holds', () => {
  assert.throws(() => qrMatrix('x'.repeat(QR_MAX_BYTES + 1)), /too long/);
});

test('QR SVG has a quiet zone and a white tile', () => {
  const svg = qrSvg('https://x.co');
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('viewBox="0 0 29 29"'));
  assert.ok(svg.includes('fill="#fff"'));
});

test('vCard escapes commas, semicolons, backslashes and newlines', () => {
  assert.equal(vcardEscape('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
  const card = vcard({ name: 'Ana María Ruiz', company: 'Ruiz, Hijos' });
  assert.match(card, /^BEGIN:VCARD\r\nVERSION:3\.0\r\nN:Ruiz;Ana María;;;\r\nFN:Ana María Ruiz\r\nORG:Ruiz\\, Hijos\r\nEND:VCARD$/);
  assert.doesNotMatch(vcard({ name: 'Li' }), /ORG|TITLE|EMAIL|TEL|URL/);
});
