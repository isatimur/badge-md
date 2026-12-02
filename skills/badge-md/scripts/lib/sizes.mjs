// Badge sizes and print sheets, in millimetres.
// A badge size is the trimmed badge as it hangs: w across, h down.
// nameMax and nameMin are the name sizes in points. nameMin is the floor that
// keeps a name readable at 2 m: 24 pt type has capitals about 6 mm tall.

export const NAME_MIN_PT = 24;

export const SIZES = {
  '4x3': { w: 101.6, h: 76.2, label: '4 × 3 in', base: 9, nameMax: 56 },
  a6: { w: 105, h: 148, label: 'A6', base: 10.5, nameMax: 72 },
  '3x4': { w: 76.2, h: 101.6, label: '3 × 4 in', base: 8.5, nameMax: 46 },
  cr80: { w: 53.98, h: 85.6, label: 'CR80 card', base: 7, nameMax: 34 },
};
export const SIZE_IDS = Object.keys(SIZES);
export const DEFAULT_SIZE = '4x3';

// Sheets are given portrait; the layout turns them when that fits more badges.
export const SHEETS = {
  none: null,
  a4: { w: 210, h: 297, label: 'A4' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
};
export const SHEET_IDS = Object.keys(SHEETS);
export const DEFAULT_SHEET = 'a4';

export const SIDES = ['single', 'duplex', 'fold'];
export const DEFAULT_SIDES = 'single';
