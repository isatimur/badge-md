// Colour helpers for the role bands: parse hex colours, measure WCAG 2
// contrast, and pick the label colour that reads best on a band.

export const AA_TEXT = 4.5; // WCAG 2 AA for normal text

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isHex(value) {
  return typeof value === 'string' && HEX.test(value);
}

/** '#abc' or '#aabbcc' to [r, g, b] in 0..255. */
export function parseHex(hex) {
  if (!isHex(hex)) throw new Error(`"${hex}" is not a colour; use #rrggbb`);
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** WCAG 2 relative luminance. */
export function luminance(hex) {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio, 1 to 21. */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Of the candidates, the one with the highest contrast on bg. */
export function bestText(bg, candidates = ['#ffffff', '#111111']) {
  return candidates.reduce((best, c) => (contrast(bg, c) > contrast(bg, best) ? c : best));
}

/** Round a ratio for messages: 4.4999 -> "4.49". */
export const ratio = (n) => (Math.floor(n * 100) / 100).toFixed(2);
