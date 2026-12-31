// Builds a one-toy board in a temporary folder and checks which files get published.
// Usage: node --test scripts/build.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { ROOT } from './lib/toys.mjs';

test('the site holds what pages load, and no sources, documents or dotfiles', t => {
  const root = mkdtempSync(join(tmpdir(), 'toy-box-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['scripts', 'site']) cpSync(join(ROOT, dir), join(root, dir), { recursive: true });
  const put = (path, text = '') => { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); };

  const served = ['main.js', 'levels/one.mjs', 'levels/data.json', 'models.glb', 'PHOTO.JPG'];
  const kept = ['README.md', 'levels/NOTES.MD', 'blender/models.py', 'blender/scene.blend', 'Makefile', '.env', '.cache/old.js'];
  put('probe/toy.json', JSON.stringify({ title: 'Probe', blurb: 'A toy.' }));
  put('probe/index.html', '<title>Probe</title><body></body>');
  for (const f of [...served, ...kept, '.DS_Store']) put('probe/' + f);
  put('site/.DS_Store');
  put('site/notes.md');

  const log = execFileSync(process.execPath, [join(root, 'scripts/build.mjs')], { encoding: 'utf8' });
  const dist = join(root, 'dist');
  const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter(d => d.isFile())
    .map(d => join(d.parentPath, d.name).slice(dist.length + 1).split(sep).join('/'));
  const site = ['index.html', ...readdirSync(join(ROOT, 'site')).filter(f => /\.(svg|png)$/.test(f))];
  assert.deepEqual(files.sort(), [...site, 'probe/index.html', ...served.map(f => 'probe/' + f)].sort());
  for (const f of [...kept.map(f => 'probe/' + f), 'site/notes.md']) assert.ok(log.includes(f), `the build should say it left out ${f}`);
});
