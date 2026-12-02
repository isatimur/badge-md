// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import bold from './bold.mjs';
import swiss from './swiss.mjs';
import neon from './neon.mjs';
import symposium from './symposium.mjs';
import meetup from './meetup.mjs';

export const THEMES = Object.fromEntries([bold, swiss, neon, symposium, meetup].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'bold';
