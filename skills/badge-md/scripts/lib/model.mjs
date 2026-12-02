// Turn an event document and a list of people into the model the renderer
// draws: defaults filled in, roles merged with the theme's colours, the band
// label colour picked for contrast, and each person's role resolved.

import { THEMES, DEFAULT_THEME } from '../themes/index.mjs';
import { DEFAULT_SIZE, DEFAULT_SHEET, DEFAULT_SIDES } from './sizes.mjs';
import { bestText } from './color.mjs';

export const BUILTIN_ROLES = ['attendee', 'speaker', 'staff', 'sponsor', 'press'];
export const ROLE_LABELS = { attendee: 'Attendee', speaker: 'Speaker', staff: 'Staff', sponsor: 'Sponsor', press: 'Press' };
export const DEFAULT_ROLE = 'attendee';
// Columns with a fixed meaning. Any other column is a custom field.
export const PERSON_KEYS = ['name', 'badge_name', 'pronouns', 'role', 'company', 'title', 'email', 'phone', 'url'];

/** "Keynote Speaker " -> "keynote-speaker". */
export function roleKey(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');
}

/** "dietary_needs" -> "Dietary needs". */
export function fieldLabel(key) {
  const s = String(key).replace(/[_-]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** The fields to print, as [{ key, label }]. Accepts "track" or { key, label }. */
export function normaliseFields(fields) {
  return (Array.isArray(fields) ? fields : []).map((f) => (typeof f === 'string' ? { key: f, label: fieldLabel(f) } : { key: f.key, label: f.label ?? fieldLabel(f.key) }));
}

/** Theme role colours merged with the document's roles. */
export function resolveRoles(theme, docRoles = {}) {
  const out = {};
  const keys = [...new Set([...BUILTIN_ROLES, ...Object.keys(docRoles || {}).map(roleKey)])];
  for (const key of keys) {
    const own = Object.entries(docRoles || {}).find(([k]) => roleKey(k) === key)?.[1] || {};
    const color = own.color || theme.roles[key] || theme.roles.attendee;
    const label = own.label || ROLE_LABELS[key] || fieldLabel(key);
    const ink = own.text || bestText(color, [theme.bandInk || '#111111', '#ffffff']);
    out[key] = { key, label, color, ink };
  }
  return out;
}

/** The greeting line. A theme may ask for one; English gets a default. */
export function greeting(doc, theme) {
  if (typeof doc.greeting === 'string') return doc.greeting;
  if (theme.greeting && /^en\b/i.test(doc.lang || 'en')) return theme.greeting;
  return '';
}

/** Build the render model. opts override the document: theme, size, sheet, sides. */
export function buildModel(doc, people, opts = {}) {
  const themeId = opts.theme || doc.theme || DEFAULT_THEME;
  const theme = THEMES[themeId];
  if (!theme) throw new Error(`unknown theme "${themeId}"`);
  const roles = resolveRoles(theme, doc.roles);
  const defaultRole = roleKey(doc.default_role || DEFAULT_ROLE);
  const sides = opts.sides || doc.sides || DEFAULT_SIDES;
  return {
    event: doc.event,
    subtitle: doc.subtitle || '',
    info: doc.info || '',
    back: sides === 'single' ? null : doc.back || 'same',
    qr: doc.qr === true,
    lang: doc.lang || 'en',
    greeting: greeting(doc, theme),
    fields: normaliseFields(doc.fields),
    theme,
    size: opts.size || doc.size || DEFAULT_SIZE,
    sheet: opts.sheet || doc.sheet || DEFAULT_SHEET,
    sides,
    roles,
    people: people.map((p) => ({ ...p, role: roles[roleKey(p.role || defaultRole)] || roles[defaultRole] || roles.attendee })),
  };
}
