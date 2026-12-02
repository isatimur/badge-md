// Validate an event document and its people. Zero dependencies: this mirrors
// schema/badge-md.schema.json, and test/engine.test.mjs keeps the two in step.

import { THEME_IDS, THEMES, DEFAULT_THEME } from '../themes/index.mjs';
import { SIZE_IDS, SHEET_IDS, SIDES, DEFAULT_SIZE, DEFAULT_SHEET, DEFAULT_SIDES } from './sizes.mjs';
import { charCount } from './text.mjs';
import { isHex, contrast, bestText, ratio, AA_TEXT } from './color.mjs';
import { planPages } from './layout.mjs';
import { vcard, byteLength, QR_MAX_BYTES } from './vcard.mjs';
import { BUILTIN_ROLES, PERSON_KEYS, roleKey, resolveRoles, DEFAULT_ROLE } from './model.mjs';

export const LIMITS = { event: 60, subtitle: 80, info: 500, greeting: 40 };
export const PERSON_LIMITS = {
  name: 80, badge_name: 40, pronouns: 24, role: 30, company: 60, title: 60, email: 100, phone: 40, url: 100,
};
export const CUSTOM_LIMIT = 40;
export const MAX_FIELDS = 3;
export const MAX_PEOPLE = 2000;
export const REQUIRED = ['event'];
const FIELDS = ['$schema', 'event', 'subtitle', 'theme', 'size', 'sheet', 'sides', 'back', 'info', 'greeting', 'qr', 'fields', 'roles', 'default_role', 'lang', 'people'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const KEY = /^[a-z0-9][a-z0-9_-]*$/;
// A printed name longer than this (in characters) is likely to need three
// lines at the 24 pt floor on that badge size.
export const LONG_NAME = { '4x3': 36, a6: 36, '3x4': 26, cr80: 18 };
// A printed name longer than this cannot fit the badge at the 24 pt floor,
// even on five or six lines, so it is an error. The print check proves that
// names of exactly this length fit (test/fixtures/long-names.csv has a
// 52-character and a 70-character name).
export const MAX_NAME = { '4x3': 52, a6: 70, '3x4': 70, cr80: 52 };

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Check a document and its people (from the CSV, or doc.people when there is no CSV).
 * Returns { errors, warnings }; errors block rendering.
 */
export function validate(doc, people = doc?.people) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  if (typeof doc.event !== 'string' || doc.event.trim() === '') errors.push('"event" is required and must be non-empty text, such as "Northlight Summit 2027"');
  for (const key of ['$schema', 'subtitle', 'info', 'greeting', 'theme', 'size', 'sheet', 'sides', 'back', 'lang', 'default_role']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
  }
  const oneOf = (key, allowed) => {
    if (typeof doc[key] === 'string' && !allowed.includes(doc[key])) errors.push(`"${key}" is "${doc[key]}"; use one of: ${allowed.join(', ')}`);
  };
  oneOf('theme', THEME_IDS);
  oneOf('size', SIZE_IDS);
  oneOf('sheet', SHEET_IDS);
  oneOf('sides', SIDES);
  oneOf('back', ['same', 'info']);
  if (doc.qr !== undefined && typeof doc.qr !== 'boolean') errors.push('"qr" must be true or false');
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (doc.back === 'info' && !(typeof doc.info === 'string' && doc.info.trim())) errors.push('"back" is "info", so "info" needs the text for the back, such as the Wi-Fi name and the schedule');
  if (doc.back && (doc.sides || DEFAULT_SIDES) === 'single') warnings.push(`"back" has no effect with "sides": "single"; use "duplex" or "fold"`);
  if (typeof doc.info === 'string' && doc.info.trim() && doc.back !== 'info') warnings.push('"info" prints only with "back": "info" and "sides": "duplex" or "fold"');

  // Fields.
  if (doc.fields !== undefined) {
    if (!Array.isArray(doc.fields)) errors.push('"fields" must be a list of column names, such as ["track", "table"]');
    else {
      if (doc.fields.length > MAX_FIELDS) errors.push(`"fields" lists ${doc.fields.length} columns; a badge has room for ${MAX_FIELDS}`);
      doc.fields.forEach((f, i) => {
        const key = typeof f === 'string' ? f : f && typeof f === 'object' && !Array.isArray(f) ? f.key : undefined;
        if (typeof key !== 'string' || !KEY.test(key)) errors.push(`fields[${i}] needs a column name in lower case, such as "track"`);
        else if (PERSON_KEYS.includes(key)) errors.push(`fields[${i}] is "${key}", which already prints on the badge; list only extra columns`);
        if (f && typeof f === 'object') {
          for (const k of Object.keys(f)) if (!['key', 'label'].includes(k)) errors.push(`fields[${i}]: unknown key "${k}" (allowed: key, label)`);
          if (f.label !== undefined && (typeof f.label !== 'string' || charCount(f.label) > 24)) errors.push(`fields[${i}].label must be text of up to 24 characters`);
        }
      });
    }
  }

  // Roles.
  const theme = THEMES[THEME_IDS.includes(doc.theme) ? doc.theme : DEFAULT_THEME];
  if (doc.roles !== undefined) {
    if (!doc.roles || typeof doc.roles !== 'object' || Array.isArray(doc.roles)) errors.push('"roles" must be an object, such as { "speaker": { "color": "#d92a1c" } }');
    else {
      for (const [k, r] of Object.entries(doc.roles)) {
        const at = `roles.${k}`;
        if (!KEY.test(roleKey(k))) { errors.push(`${at}: use a role name of letters, digits and dashes`); continue; }
        if (!r || typeof r !== 'object' || Array.isArray(r)) { errors.push(`${at} must be an object with "label", "color" or "text"`); continue; }
        for (const key of Object.keys(r)) if (!['label', 'color', 'text'].includes(key)) errors.push(`${at}: unknown key "${key}" (allowed: label, color, text)`);
        if (r.label !== undefined && (typeof r.label !== 'string' || !r.label.trim() || charCount(r.label) > 24)) errors.push(`${at}.label must be text of 1 to 24 characters`);
        for (const c of ['color', 'text']) if (r[c] !== undefined && !isHex(r[c])) errors.push(`${at}.${c} is "${r[c]}"; use a hex colour such as "#1f6feb"`);
        if (!BUILTIN_ROLES.includes(roleKey(k)) && r.color === undefined) errors.push(`${at} is a new role, so it needs a "color"`);
        // The accessible-contrast check: the band label must reach WCAG AA.
        if (isHex(r.text)) {
          const bg = isHex(r.color) ? r.color : theme.roles[roleKey(k)] || theme.roles.attendee;
          const c = contrast(bg, r.text);
          if (c < AA_TEXT) {
            const better = bestText(bg, ['#111111', '#ffffff']);
            errors.push(`${at}: the label colour ${r.text} on the band ${bg} has contrast ${ratio(c)}:1; it needs ${AA_TEXT}:1. Use ${better} (${ratio(contrast(bg, better))}:1) or leave "text" out to pick it for you`);
          }
        }
      }
    }
  }
  const roleKeys = new Set([...BUILTIN_ROLES, ...(doc.roles && typeof doc.roles === 'object' ? Object.keys(doc.roles).map(roleKey) : [])]);
  const defaultRole = roleKey(typeof doc.default_role === 'string' ? doc.default_role : DEFAULT_ROLE);
  if (!roleKeys.has(defaultRole)) errors.push(`"default_role" is "${doc.default_role}"; use one of: ${[...roleKeys].join(', ')}`);

  // People.
  if (doc.people !== undefined && !Array.isArray(doc.people)) errors.push('"people" must be a list of people, or leave it out and pass a CSV');
  const list = Array.isArray(people) ? people : [];
  if (!list.length) errors.push('there are no people: add a CSV with a "name" column (--csv people.csv), or a "people" list');
  if (list.length > MAX_PEOPLE) errors.push(`there are ${list.length} people; split the list into files of up to ${MAX_PEOPLE}`);
  const usedRoles = new Map();
  const fieldKeys = Array.isArray(doc.fields) ? doc.fields.map((f) => (typeof f === 'string' ? f : f?.key)) : [];
  const seenField = new Set();
  let longNames = 0;
  const sizeId = SIZE_IDS.includes(doc.size) ? doc.size : DEFAULT_SIZE;
  const longName = LONG_NAME[sizeId];
  const maxName = MAX_NAME[sizeId];
  list.slice(0, MAX_PEOPLE).forEach((p, i) => {
    const who = `person ${i + 1}${p && typeof p.name === 'string' && p.name.trim() ? ` (${p.name.trim()})` : ''}`;
    if (!p || typeof p !== 'object' || Array.isArray(p)) { errors.push(`person ${i + 1} must be an object with a "name"`); return; }
    if (typeof p.name !== 'string' || !p.name.trim()) errors.push(`${who}: "name" is empty; every row needs a name`);
    for (const [k, v] of Object.entries(p)) {
      if (!KEY.test(k)) { errors.push(`${who}: column "${k}" is not a plain name; use lower case letters, digits and _`); continue; }
      if (typeof v !== 'string') { errors.push(`${who}: "${k}" must be text`); continue; }
      const max = PERSON_LIMITS[k] ?? CUSTOM_LIMIT;
      if (charCount(v) > max) errors.push(`${who}: "${k}" has ${charCount(v)} characters; the limit is ${max}`);
      if (fieldKeys.includes(k) && v.trim()) seenField.add(k);
    }
    const r = roleKey(p.role || defaultRole);
    if (!roleKeys.has(r)) errors.push(`${who}: role "${p.role}" is not known; use one of: ${[...roleKeys].join(', ')}, or add it under "roles" with a colour`);
    usedRoles.set(r, (usedRoles.get(r) || 0) + 1);
    const printed = typeof p.badge_name === 'string' && p.badge_name.trim() ? p.badge_name : p.name;
    if (typeof printed === 'string' && charCount(printed) > maxName) {
      errors.push(`${who}: the name has ${charCount(printed)} characters; a ${sizeId} badge fits ${maxName} at the 24 pt floor. Add a "badge_name" column with a shorter name, or use a bigger size`);
    } else if (typeof printed === 'string' && charCount(printed) > longName) longNames++;
    if (doc.qr === true && typeof p.name === 'string') {
      const bytes = byteLength(vcard(p));
      if (bytes > QR_MAX_BYTES) errors.push(`${who}: the contact QR needs ${bytes} bytes; it holds ${QR_MAX_BYTES}. Leave out the url, phone or email, or shorten the title or company`);
    }
  });
  for (const k of fieldKeys) if (typeof k === 'string' && list.length && !seenField.has(k)) warnings.push(`no one has a value for the field "${k}"; check the CSV header`);
  if (longNames) warnings.push(`${plural(longNames, 'name')} ${longNames === 1 ? 'is' : 'are'} over ${longName} characters and may print at the 24 pt floor on three lines; add a "badge_name" column with a shorter name`);

  // The layout must fit the sheet.
  if (!errors.length) {
    try {
      planPages({ count: list.length, size: doc.size || DEFAULT_SIZE, sheet: doc.sheet || DEFAULT_SHEET, sides: doc.sides || DEFAULT_SIDES });
    } catch (e) {
      errors.push(e.message);
    }
    resolveRoles(theme, doc.roles); // throws only on a bad colour, caught above
  }
  return { errors, warnings, roles: Object.fromEntries(usedRoles) };
}

/** Check that a render option combination fits; returns an error message or ''. */
export function checkLayout({ count, size, sheet, sides }) {
  try {
    planPages({ count, size, sheet, sides });
    return '';
  } catch (e) {
    return e.message;
  }
}
