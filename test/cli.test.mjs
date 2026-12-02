// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/badge-md/scripts/badge-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'badge-md.mjs');
const ENGINE = path.join(root, 'skills', 'badge-md', 'scripts', 'badge-md.mjs');
const example = path.join(root, 'examples', 'northlight-summit.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'badge-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.deepEqual(list.map((t) => t.id), ['bold', 'swiss', 'neon', 'symposium', 'meetup']);
});

test('validate: ok exits 0 and counts the people from the CSV next to the JSON', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid, 10 people from .*northlight-summit\.csv/);
});

test('validate: a bad file exits 1 and lists every problem with a fix', () => {
  const bad = run(['validate', write('bad.json', { event: '', theme: 'ruled', extra: 1, people: [{ name: 'A' }] })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  assert.match(bad.stderr, /use one of: bold, swiss/);
  const broken = run(['validate', write('broken.json', '{ "event": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + '{"event":"E","people":[{"name":"A"}]}')]);
  assert.equal(bom.status, 0, bom.stderr);
  const noName = run(['validate', write('e.json', { event: 'E' }), '--csv', write('p.csv', 'first,last\nA,B\n')]);
  assert.equal(noName.status, 1);
  assert.match(noName.stderr, /needs a "name" column/);
});

test('render writes the HTML; theme, size, sheet and sides flags apply', () => {
  const out = path.join(tmp, 'out', 'badges.html');
  const r = run(['render', example, '--theme', 'neon', '--size', '3x4', '--sheet', 'a4', '--sides', 'duplex', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /10 badges, theme neon, 3 × 4 in, duplex, \d+ per A4 sheet/);
  assert.match(r.stdout, /flip on long edge/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="badge theme-neon size-3x4 side-front"/);
  assert.match(html, /class="page page-back"/);
});

test('render validates against the flags: a name too long for CR80 is refused', () => {
  const input = write('long.json', { event: 'E', size: 'a6', people: [{ name: 'Maria Fernanda de los Ángeles Castellanos-Villarreal Ortiz' }] });
  assert.equal(run(['render', input, '--out', path.join(tmp, 'l.html')]).status, 0);
  const r = run(['render', input, '--size', 'cr80', '--out', path.join(tmp, 'l.html')]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /badge_name/);
});

test('render defaults the output next to the input file, and reads --csv', () => {
  const input = write('ev.json', { event: 'E', sheet: 'none' });
  const csv = write('people.csv', 'name,pronouns,role\nAna Lo,she/her,speaker\nLi Wei,,staff\n');
  const r = run(['render', input, '--csv', csv]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /2 badges/);
  assert.ok(fs.existsSync(path.join(tmp, 'ev.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'swiss,meetup', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 2);
  assert.match(run(['preview', example, '--out', out]).stdout, /3 theme previews \(bold, /);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'ruled']).status, 2);
  assert.equal(run(['render', example, '--size', 'a5']).status, 2);
  assert.equal(run(['render', example, '--sides']).status, 2);
  assert.equal(run(['render', example, '--csv']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'bold,nope']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
