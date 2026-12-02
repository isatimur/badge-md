// Text helpers: HTML escaping, text direction, and notes to HTML.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

const BULLET = /^[-*•]\s+/;

/**
 * Turn rough notes into safe HTML.
 * A blank line starts a new paragraph. A block where every line starts with
 * "- " becomes a list. A single newline inside a paragraph becomes <br>.
 */
export function notesToHtml(notes) {
  const blocks = String(notes ?? '').replace(/\r\n?/g, '\n').trim().split(/\n[ \t]*\n/);
  const out = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.every((l) => BULLET.test(l))) {
      out.push(`<ul>${lines.map((l) => `<li dir="auto">${esc(l.replace(BULLET, ''))}</li>`).join('')}</ul>`);
    } else {
      out.push(`<p dir="auto">${lines.map(esc).join('<br>')}</p>`);
    }
  }
  return out.join('\n');
}

// Scripts that need a fallback font, and the Google Fonts family for each.
// Only the scripts that appear in the data are loaded.
const SCRIPTS = [
  ['arabic', /\p{Script=Arabic}/u, 'Noto+Sans+Arabic:wght@400;600;800'],
  ['hebrew', /\p{Script=Hebrew}/u, 'Noto+Sans+Hebrew:wght@400;600;800'],
  ['kana', /[\p{Script=Hiragana}\p{Script=Katakana}]/u, 'Noto+Sans+JP:wght@400;600;800'],
  ['han', /\p{Script=Han}/u, 'Noto+Sans+SC:wght@400;600;800'],
  ['hangul', /\p{Script=Hangul}/u, 'Noto+Sans+KR:wght@400;600;800'],
  ['devanagari', /\p{Script=Devanagari}/u, 'Noto+Sans+Devanagari:wght@400;600;800'],
  ['thai', /\p{Script=Thai}/u, 'Noto+Sans+Thai:wght@400;600;800'],
  ['greek-cyrillic', /[\p{Script=Greek}\p{Script=Cyrillic}]/u, 'Noto+Sans:wght@400;600;800'],
];

/** The CSS fallback stack after a theme's own fonts: covers every script above. */
export const FALLBACK_FONTS = '"Noto Sans","Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP","Noto Sans SC","Noto Sans KR","Noto Sans Devanagari","Noto Sans Thai"';

/** Google Fonts families for the scripts found in the text. */
export function scriptFonts(text) {
  const s = String(text ?? '');
  return SCRIPTS.filter(([, re]) => re.test(s)).map(([, , family]) => family);
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}
