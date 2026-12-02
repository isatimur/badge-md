// Prove the print layout. For every example in every theme on A4, US Letter
// and its own sheet, and for the long-names fixture at every badge size:
//   - print to PDF in Chromium and require the planned page count;
//   - require every badge to fit (data-fit="ok") with every name at or above
//     the 24 pt floor;
//   - require open leading on names of three or more lines, so lines never touch.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderBadges } from '../skills/badge-md/scripts/lib/render.mjs';
import { validate, MAX_NAME } from '../skills/badge-md/scripts/lib/validate.mjs';
import { csvToPeople } from '../skills/badge-md/scripts/lib/csv.mjs';
import { NAME_MIN_PT, SIZE_IDS } from '../skills/badge-md/scripts/lib/sizes.mjs';
import { THEME_IDS } from '../skills/badge-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// Line height over font size for a name on three or more lines. Below this,
// descenders on one line meet the capitals on the next.
const MIN_LEADING = 1.04;

function load(dir, base) {
  const doc = JSON.parse(readFileSync(path.join(dir, `${base}.json`), 'utf8'));
  const people = csvToPeople(readFileSync(path.join(dir, `${base}.csv`), 'utf8'));
  return { doc, people };
}

const jobs = [];
const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).map((f) => path.basename(f, '.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');
for (const name of examples) {
  const { doc, people } = load(path.join(root, 'examples'), name);
  for (const theme of THEME_IDS) {
    for (const sheet of [...new Set([doc.sheet || 'a4', 'a4', 'letter'])]) jobs.push({ label: `${name}-${theme}-${sheet}`, doc, people, opts: { theme, sheet } });
  }
}
// The long-names fixture: every size, every theme, duplex on A4. Each size
// gets every name up to its MAX_NAME, so the limit itself is proven.
const fixture = load(path.join(root, 'test', 'fixtures'), 'long-names');
for (const size of SIZE_IDS) {
  const people = fixture.people.filter((p) => [...p.name].length <= MAX_NAME[size]);
  for (const theme of THEME_IDS) jobs.push({ label: `long-names-${size}-${theme}`, doc: fixture.doc, people, opts: { theme, size, sheet: 'a4' } });
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
for (const job of jobs) {
  const { errors } = validate({ ...job.doc, ...job.opts }, job.people);
  if (errors.length) throw new Error(`${job.label}: ${errors.join('; ')}`);
  const { html, plan } = renderBadges(job.doc, job.people, job.opts);
  const file = path.join(outDir, `${job.label}.html`);
  writeFileSync(file, html);
  await openCard(page, file);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  const r = await page.evaluate(() => {
    const badges = [...document.querySelectorAll('.badge')];
    // Info backs carry the owner's name small, not the fitted name.
    const names = badges.filter((b) => b.querySelector('.b-name')).map((b) => {
      const cs = getComputedStyle(b.querySelector('.b-name'));
      return { pt: Number(b.dataset.namePt || 0), lines: Number(b.dataset.nameLines || 0), leading: parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) };
    });
    return { fit: document.documentElement.dataset.fit, count: badges.length, names };
  });
  const pdf = await page.pdf({ path: path.join(outDir, `${job.label}.pdf`), preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const pages = countPdfPages(pdf);
  const minPt = Math.min(...r.names.map((n) => n.pt));
  const tight = r.names.filter((n) => n.lines >= 3 && n.leading < MIN_LEADING).length;
  const ok = pages === plan.pages.length && r.fit === 'ok' && minPt >= NAME_MIN_PT && !tight;
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${job.label}: ${pages}/${plan.pages.length} pages, fit=${r.fit}, smallest name ${minPt} pt${tight ? `, ${tight} names with touching lines` : ''}`);
}
await browser.close();
console.log(failures ? `${failures} of ${jobs.length} layouts failed` : `all ${jobs.length} layouts print on the planned pages, every name at ${NAME_MIN_PT} pt or more (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
