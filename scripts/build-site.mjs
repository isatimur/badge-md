// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>.html   every example as the engine prints it
//   site/shots/<theme>.jpg          two badges from the theme's own example
//   site/shots/badge-<theme>.jpg    one badge, for the hero
//   site/shots/sheet-<example>.jpg  the first printed page of each example
//   site/sitemap.xml                the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderBadges, renderPreview } from '../skills/badge-md/scripts/lib/render.mjs';
import { validate } from '../skills/badge-md/scripts/lib/validate.mjs';
import { csvToPeople } from '../skills/badge-md/scripts/lib/csv.mjs';
import { THEME_IDS } from '../skills/badge-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/badge-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
const tmpDir = path.join(root, '.cache', 'site');
for (const d of [exDir, shotDir]) rmSync(d, { recursive: true, force: true });
for (const d of [exDir, shotDir, tmpDir]) mkdirSync(d, { recursive: true });

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).map((f) => path.basename(f, '.json')).sort();
const loaded = {};
for (const name of examples) {
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', `${name}.json`), 'utf8'));
  const people = csvToPeople(readFileSync(path.join(root, 'examples', `${name}.csv`), 'utf8'));
  const { errors } = validate(doc, people);
  if (errors.length) throw new Error(`${name}: ${errors.join('; ')}`);
  loaded[name] = { doc, people };
  writeFileSync(path.join(exDir, `${name}.html`), renderBadges(doc, people).html);
}
console.log(`rendered ${examples.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(examples.map((n) => `  <url><loc>${SITE_URL}examples/${n}.html</loc></url>`));
writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
  const shoot = async (file, selector, target) => {
    await openCard(page, file);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: a badge does not fit`);
    await page.evaluate(() => { document.body.style.background = 'transparent'; });
    await (await page.$(selector)).screenshot({ path: path.join(shotDir, target), type: 'jpeg', quality: 86 });
    console.log(`shot site/shots/${target}`);
  };
  for (const theme of THEME_IDS) {
    const name = examples.find((n) => loaded[n].doc.theme === theme) || examples[0];
    const { doc, people } = loaded[name];
    // The theme's own example on one 4 x 3 badge, so every theme shot has the same shape.
    const file = path.join(tmpDir, `preview-${theme}.html`);
    writeFileSync(file, renderPreview({ ...doc, sides: 'single', back: undefined, size: '4x3' }, people, { themes: [theme], size: '4x3', sides: 'single' }));
    await shoot(file, '.pair', `${theme}.jpg`);
    await shoot(file, '.badge', `badge-${theme}.jpg`);
  }
  for (const name of examples) await shoot(path.join(exDir, `${name}.html`), '.page', `sheet-${name}.jpg`);
  // The back of a double-sided example, to show the mirrored layout.
  const duplex = examples.find((n) => loaded[n].doc.sides === 'duplex' && loaded[n].doc.back === 'info');
  if (duplex) await shoot(path.join(exDir, `${duplex}.html`), '.page-back', `back-${duplex}.jpg`);
  await browser.close();
}
