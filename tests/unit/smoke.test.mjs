// Smoke test for the build: asserts the BUILD OK success-line format (Requirement 2.5)
// and that the build runs offline and exits 0 (Requirement 2.6).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '../../..');
const BUILD_SCRIPT = path.join(ROOT, 'scripts', 'build.mjs');

test('build exits 0 and ends with a valid BUILD OK line', () => {
  const res = spawnSync(process.execPath, [BUILD_SCRIPT], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(res.status, 0, (res.stderr || '') + (res.stdout || ''));
  const lines = (res.stdout || '').split('\n').filter((l) => l.length > 0);
  const last = lines[lines.length - 1];
  assert.match(
    last,
    /^BUILD OK pages=\d+ shell_gz=\d+ max_page=\d+(\s+bundle_\w+=\d+)*$/,
    `unexpected last line: ${last}`
  );
});

test('formatBuildOk produces the contract line', async () => {
  const { formatBuildOk } = await import(path.join(ROOT, 'scripts', 'build.mjs'));
  assert.equal(
    formatBuildOk({ pages: 2, shellGz: 1024, maxPage: 512 }),
    'BUILD OK pages=2 shell_gz=1024 max_page=512'
  );
});
