// Page layout: where each badge goes on each printed page.
//
// Two modes:
//   sheet "none"      one badge (or one fold piece) per page, page = badge.
//   sheet a4|letter   a grid of badges, butted edge to edge, with crop marks
//                     in the margin. The sheet turns to landscape when that
//                     fits more badges.
//
// Double-sided ("duplex") output prints each front page, then its back page.
// The back is laid out for "flip on long edge":
//   portrait page   the sheet turns about its vertical edge, so the back
//                   mirrors left and right: x' = W - x - w.
//   landscape page  the sheet turns about its top edge, so the back mirrors
//                   top and bottom: y' = H - y - h. A badge on a lanyard spins
//                   about its vertical axis, so each back badge also turns
//                   180 degrees to read upright when the badge spins round.
//
// A fold piece is one badge twice as tall: the front at the bottom, the back
// on top, turned 180 degrees, so it reads upright after the fold.

import { SIZES, SHEETS } from './sizes.mjs';

// The smallest sheet margin: room for crop marks. 6 mm lets two 4-inch badges
// sit side by side on US Letter. Marks run from 1 mm to 4.5 mm off the trim.
export const MARGIN_MM = 6;
export const MARK = { gap: 1, len: 3.5 };

const round = (n) => Math.round(n * 100) / 100;

/** The cut piece for a size and sides mode. */
export function pieceSize(sizeId, sides) {
  const s = SIZES[sizeId];
  if (!s) throw new Error(`unknown size "${sizeId}"`);
  return sides === 'fold' ? { w: s.w, h: s.h * 2 } : { w: s.w, h: s.h };
}

function grid(page, piece) {
  const cols = Math.floor((page.w - 2 * MARGIN_MM + 0.01) / piece.w);
  const rows = Math.floor((page.h - 2 * MARGIN_MM + 0.01) / piece.h);
  return { cols, rows, n: Math.max(0, cols) * Math.max(0, rows) };
}

/** Pick the sheet orientation that fits the most pieces; portrait wins a tie. */
export function sheetGrid(sheetId, piece) {
  const s = SHEETS[sheetId];
  const portrait = { w: s.w, h: s.h };
  const landscape = { w: s.h, h: s.w };
  const a = grid(portrait, piece);
  const b = grid(landscape, piece);
  const page = b.n > a.n ? landscape : portrait;
  const g = b.n > a.n ? b : a;
  return {
    page,
    cols: g.cols,
    rows: g.rows,
    perPage: g.n,
    origin: { x: round((page.w - g.cols * piece.w) / 2), y: round((page.h - g.rows * piece.h) / 2) },
  };
}

/** Where a back badge goes for a front badge at (x, y), for flip on long edge. */
export function backSlot(page, piece, x, y) {
  if (page.h >= page.w) return { x: round(page.w - x - piece.w), y, rotate: 0 };
  return { x, y: round(page.h - y - piece.h), rotate: 180 };
}

/**
 * Plan every page. Returns
 *   { page:{w,h}, piece:{w,h}, perPage, cols, rows, origin, marks, pages:[{side, sheet, slots:[{i,x,y,rotate}]}] }
 * where i is the person's index.
 */
export function planPages({ count, size, sheet, sides }) {
  const piece = pieceSize(size, sides);
  const duplex = sides === 'duplex';
  const pages = [];
  if (!sheet || sheet === 'none') {
    const page = { w: piece.w, h: piece.h };
    for (let i = 0; i < count; i++) {
      pages.push({ side: 'front', sheet: i, slots: [{ i, x: 0, y: 0, rotate: 0 }] });
      if (duplex) pages.push({ side: 'back', sheet: i, slots: [{ i, ...backSlot(page, piece, 0, 0) }] });
    }
    return { page, piece, perPage: 1, cols: 1, rows: 1, origin: { x: 0, y: 0 }, marks: null, pages };
  }
  if (!SHEETS[sheet]) throw new Error(`unknown sheet "${sheet}"`);
  const g = sheetGrid(sheet, piece);
  if (g.perPage === 0) {
    throw new Error(
      `a ${round(piece.w)} × ${round(piece.h)} mm ${sides === 'fold' ? 'fold piece' : 'badge'} does not fit on ${SHEETS[sheet].label} ` +
        `with ${MARGIN_MM} mm margins for crop marks. Use "sheet": "none" (one badge per page) or a smaller size.`,
    );
  }
  const sheets = Math.ceil(count / g.perPage);
  for (let s = 0; s < sheets; s++) {
    const front = [];
    for (let k = 0; k < g.perPage && s * g.perPage + k < count; k++) {
      const c = k % g.cols;
      const r = Math.floor(k / g.cols);
      front.push({ i: s * g.perPage + k, x: round(g.origin.x + c * piece.w), y: round(g.origin.y + r * piece.h), rotate: 0 });
    }
    pages.push({ side: 'front', sheet: s, slots: front });
    if (duplex) pages.push({ side: 'back', sheet: s, slots: front.map((f) => ({ i: f.i, ...backSlot(g.page, piece, f.x, f.y) })) });
  }
  const xs = Array.from({ length: g.cols + 1 }, (_, c) => round(g.origin.x + c * piece.w));
  const ys = Array.from({ length: g.rows + 1 }, (_, r) => round(g.origin.y + r * piece.h));
  const folds = sides === 'fold' ? Array.from({ length: g.rows }, (_, r) => round(g.origin.y + r * piece.h + piece.h / 2)) : [];
  return {
    page: g.page,
    piece,
    perPage: g.perPage,
    cols: g.cols,
    rows: g.rows,
    origin: g.origin,
    marks: { xs, ys, folds, top: g.origin.y, bottom: round(g.origin.y + g.rows * piece.h), left: g.origin.x, right: round(g.origin.x + g.cols * piece.w) },
    pages,
  };
}
