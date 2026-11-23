// tests/unit/build.test.mjs
// Task 4 — enforce build budgets. Each case runs the real scripts/build.mjs
// against a fixture pages/ tree (GHOST_PAGES_DIR) with dist routed to the OS
// temp dir (GHOST_DIST_DIR). Validation fails before dist/ is touched, so the
// temp dir is never written to. Each case asserts a non-zero exit and an
// `ERROR <file>:<row>` line, matching the build's error contract.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const FIXTURES = path.join(ROOT, 'tests', 'fixtures');

// Run the build against a fixture tree. The relative `scripts/build.mjs`
// resolves against cwd = project root.
function runBuild(pagesDir) {
  return spawnSync(process.execPath, ['scripts/build.mjs'], {
    cwd: ROOT,
    env: { ...process.env, GHOST_PAGES_DIR: pagesDir, GHOST_DIST_DIR: os.tmpdir() },
    encoding: 'utf8',
  });
}

test('build fails with exit 1 on the forbidden {b} marker', () => {
  const res = runBuild(path.join(FIXTURES, 'bad-marker'));
  assert.equal(res.status, 1, 'build should exit non-zero');
  const out = (res.stdout ?? '') + (res.stderr ?? '');
  assert.match(out, /ERROR .*:\d+/, 'should print an ERROR <file>:<row> line');
  assert.match(out, /blue marker \{b\}/);
});

test('build fails with exit 1 on a page over 1,024 bytes', () => {
  const res = runBuild(path.join(FIXTURES, 'bad-size'));
  assert.equal(res.status, 1, 'build should exit non-zero');
  const out = (res.stdout ?? '') + (res.stderr ?? '');
  assert.match(out, /ERROR .*:\d+/, 'should print an ERROR <file>:<row> line');
  assert.match(out, /too large/);
});
