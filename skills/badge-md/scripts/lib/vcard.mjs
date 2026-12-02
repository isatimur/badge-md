// A small vCard 3.0 for the badge QR code. Only the fields a contact needs:
// name, organisation, job title, email, phone and web address.
// The QR encoder holds up to 213 bytes, so the card stays short.

import { qrMatrix } from './qr.mjs';

export const QR_MAX_BYTES = 213;

/** Escape a vCard text value (RFC 6350 section 3.4). */
export function vcardEscape(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, (c) => `\\${c}`);
}

/** "Ana María Ruiz" -> family "Ruiz", given "Ana María". One word stays whole. */
function splitName(name) {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length < 2) return { family: parts[0] || '', given: '' };
  return { family: parts[parts.length - 1], given: parts.slice(0, -1).join(' ') };
}

/** The vCard text for one person. Lines end in CRLF, as the format asks. */
export function vcard(person) {
  const { family, given } = splitName(person.name);
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vcardEscape(family)};${vcardEscape(given)};;;`, `FN:${vcardEscape(person.name)}`];
  if (person.company) lines.push(`ORG:${vcardEscape(person.company)}`);
  if (person.title) lines.push(`TITLE:${vcardEscape(person.title)}`);
  if (person.email) lines.push(`EMAIL:${vcardEscape(person.email)}`);
  if (person.phone) lines.push(`TEL:${vcardEscape(person.phone)}`);
  if (person.url) lines.push(`URL:${vcardEscape(person.url)}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export const byteLength = (text) => new TextEncoder().encode(text).length;

/** The QR matrix for a person's vCard. Throws when the card is too long. */
export function vcardMatrix(person) {
  return qrMatrix(vcard(person));
}
