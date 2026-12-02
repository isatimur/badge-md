#!/usr/bin/env node
// badge-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { renderBadges, renderPreview } from './lib/render.mjs';
import { csvToPeople } from './lib/csv.mjs';
import { SIZES, SIZE_IDS, SHEETS, SHEET_IDS, SIDES, DEFAULT_SIZE, DEFAULT_SHEET } from './lib/sizes.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `badge-md ${VERSION}: an attendee list to name badges people can read across the room

Usage:
  badge-md validate <event.json> [--csv people.csv]
  badge-md render   <event.json> [--csv people.csv] [--theme <id>] [--size <id>] [--sheet <id>] [--sides <id>] [--out badges.html]
  badge-md preview  <event.json> [--csv people.csv] [--themes a,b,c] [--out previews.html]
  badge-md pdf      <badges.html> [--out badges.pdf]      (needs Playwright)
  badge-md themes [--json]
  badge-md help | --version

People come from --csv, else from "people" in the JSON, else from the CSV
with the same name next to the JSON (event.json -> event.csv).
The CSV needs a "name" column. Optional: badge_name, pronouns, role, company,
title, email, phone, url, and any extra columns listed in "fields".

Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Sizes:  ${SIZE_IDS.join(', ')} (default ${DEFAULT_SIZE})
Sheets: ${SHEET_IDS.join(', ')} (default ${DEFAULT_SHEET}; none = one badge per page)
Sides:  ${SIDES.join(', ')} (duplex prints a back page after each front, for flip on long edge)
Options:
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readText(file, what) {
  try {
    const text = fs.readFileSync(file, 'utf8');
    return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  } catch (e) {
    throw new Error(`cannot read ${what} ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the event JSON file.');
  const text = readText(file, 'the event file');
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

/** People from --csv, else doc.people, else the CSV next to the JSON. */
function loadPeople(file, doc, csvFlag) {
  if (csvFlag === true) throw new UsageError('--csv needs a file name.');
  let csv = csvFlag;
  if (!csv && !Array.isArray(doc.people)) {
    const sibling = file.replace(/\.json$/i, '') + '.csv';
    if (fs.existsSync(sibling)) csv = sibling;
  }
  if (!csv) return { people: doc.people, source: 'the JSON' };
  try {
    return { people: csvToPeople(readText(csv, 'the CSV')), source: csv };
  } catch (e) {
    throw new Error(`${csv}: ${e.message}`);
  }
}

/** Validate and print warnings; throw with every error listed. */
function checked(file, args, overrides = {}) {
  const doc = readDoc(file);
  const { people, source } = loadPeople(file, doc, args.csv);
  const set = Object.fromEntries(Object.entries(overrides).filter(([, v]) => v !== undefined));
  const { errors, warnings } = validate({ ...doc, ...set }, people);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return { doc, people, source };
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: event.json -> event.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const { people, source } = checked(file, args);
      process.stdout.write(`ok: ${file} is valid, ${people.length} ${people.length === 1 ? 'person' : 'people'} from ${source}\n`);
      return;
    }
    case 'render': {
      const opts = {
        theme: option(args.theme, THEME_IDS, 'theme'),
        size: option(args.size, SIZE_IDS, 'size'),
        sheet: option(args.sheet, SHEET_IDS, 'sheet'),
        sides: option(args.sides, SIDES, 'sides'),
        webfonts,
      };
      const { doc, people } = checked(file, args, { theme: opts.theme, size: opts.size, sheet: opts.sheet, sides: opts.sides });
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.html');
      const { html, plan, model } = renderBadges(doc, people, opts);
      write(out, html);
      const where = model.sheet === 'none' ? 'one per page' : `${plan.perPage} per ${SHEETS[model.sheet].label} sheet`;
      process.stdout.write(
        `wrote ${out}: ${people.length} badge${people.length === 1 ? '' : 's'}, theme ${model.theme.id}, ${SIZES[model.size].label}, ${model.sides}, ${where}, ${plan.pages.length} page${plan.pages.length === 1 ? '' : 's'}\n`,
      );
      if (model.sides === 'duplex') process.stdout.write('print double-sided and choose "flip on long edge"\n');
      return;
    }
    case 'preview': {
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
      for (const t of themes || []) option(t, THEME_IDS, 'themes');
      const { doc, people } = checked(file, args);
      const list = themes || [doc.theme || DEFAULT_THEME, ...THEME_IDS.filter((t) => t !== (doc.theme || DEFAULT_THEME))].slice(0, 3);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, people, { themes: list, webfonts }));
      process.stdout.write(`wrote ${out}: ${list.length} theme preview${list.length === 1 ? '' : 's'} (${list.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(10)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
