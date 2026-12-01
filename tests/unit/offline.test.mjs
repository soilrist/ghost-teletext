// tests/unit/offline.test.mjs
// Unit tests for the offline-cache feature:
//   - parseBundle (pure function in src/viewer.js)
//   - pageFromBundle (pure function in src/viewer.js)
//   - checkBundleBudget (build helper in scripts/build.mjs)
// Properties P10-P12 from design.md using fast-check.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fc from 'fast-check';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

// Pure functions from viewer.js (CommonJS export via src/package.json).
const { parseBundle, pageFromBundle, updateStatusRow, statusText, createBundleStore, getBundleEntry, hasBundle, setBundle, parsePage } = await import('../../src/viewer.js');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Build a minimal valid GT1 page string for a given page number and subpage.
function makePageText(number = 100, sub = 1, total = 1, body = '') {
  const lines = [
    `GT1 ${number} ${sub}/${total} static - -`,
    `Title for page ${number}`,
  ];
  if (body) lines.push(body);
  lines.push('100 Index|101 Help|110 Alert|190 Hold');
  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// parseBundle — basic unit tests
// ---------------------------------------------------------------------------

test('parseBundle: empty string returns empty map', () => {
  const map = parseBundle('', 'en');
  assert.equal(map.size, 0);
});

test('parseBundle: single entry returns map with one key', () => {
  const text = makePageText(100);
  const map = parseBundle(text, 'en');
  assert.equal(map.size, 1);
  assert.ok(map.has('en/100'));
});

test('parseBundle: multiple entries separated by \\x1e', () => {
  const p100 = makePageText(100);
  const p110 = makePageText(110);
  const p150 = makePageText(150);
  const bundle = [p100, p110, p150].map((s) => s.trimEnd()).join('\x1e');
  const map = parseBundle(bundle, 'en');
  assert.equal(map.size, 3);
  assert.ok(map.has('en/100'));
  assert.ok(map.has('en/110'));
  assert.ok(map.has('en/150'));
});

test('parseBundle: entries with trailing whitespace are handled', () => {
  const p100 = makePageText(100) + '   \n';
  const p110 = makePageText(110) + '\t\n';
  const bundle = [p100, p110].map((s) => s.trimEnd()).join('\x1e');
  const map = parseBundle(bundle, 'en');
  assert.equal(map.size, 2);
});

test('parseBundle: subpage > 1 uses .<sub> key suffix', () => {
  const p110_1 = makePageText(110, 1, 2);
  const p110_2 = makePageText(110, 2, 2);
  const bundle = [p110_1, p110_2].map((s) => s.trimEnd()).join('\x1e');
  const map = parseBundle(bundle, 'en');
  assert.equal(map.size, 2);
  assert.ok(map.has('en/110'), 'sub=1 should not have suffix');
  assert.ok(map.has('en/110.2'), 'sub=2 should have .2 suffix');
});

test('parseBundle: subpage 1 has no suffix in key', () => {
  const text = makePageText(200, 1, 1);
  const map = parseBundle(text, 'ko');
  assert.ok(map.has('ko/200'));
  assert.ok(!map.has('ko/200.1'), 'sub=1 must not have .1 suffix');
});

test('parseBundle: entries with invalid meta are silently skipped', () => {
  const good = makePageText(100).trimEnd();
  const bad = 'not a valid GT1 line\nsome content\n100 Index|101 Help|110 Alert|190 Hold';
  const bundle = [good, bad].join('\x1e');
  const map = parseBundle(bundle, 'en');
  assert.equal(map.size, 1);
  assert.ok(map.has('en/100'));
});

test('parseBundle: stored value matches the original trimmed entry text', () => {
  const text = makePageText(888);
  const bundle = text.trimEnd();
  const map = parseBundle(bundle, 'en');
  assert.equal(map.get('en/888'), bundle);
});

// ---------------------------------------------------------------------------
// pageFromBundle — unit tests
// ---------------------------------------------------------------------------

test('pageFromBundle: returns null for missing page', () => {
  const map = parseBundle(makePageText(100), 'en');
  assert.equal(pageFromBundle(map, 'en', 999, 1), null);
});

test('pageFromBundle: returns correct text for present page', () => {
  const text = makePageText(110);
  const map = parseBundle(text.trimEnd(), 'en');
  const result = pageFromBundle(map, 'en', 110, 1);
  assert.ok(result !== null);
  assert.ok(result.startsWith('GT1 110'));
});

test('pageFromBundle: returns null when bundleMap is null', () => {
  assert.equal(pageFromBundle(null, 'en', 100, 1), null);
});

test('pageFromBundle: handles sub > 1 lookup', () => {
  const p1 = makePageText(110, 1, 2).trimEnd();
  const p2 = makePageText(110, 2, 2).trimEnd();
  const map = parseBundle([p1, p2].join('\x1e'), 'en');
  assert.ok(pageFromBundle(map, 'en', 110, 2) !== null);
  assert.ok(pageFromBundle(map, 'en', 110, 2).startsWith('GT1 110 2/2'));
});

// ---------------------------------------------------------------------------
// checkBundleBudget — boundary tests (run in subprocess to avoid process.exit)
// ---------------------------------------------------------------------------

function runBudgetCheck(byteLength) {
  // Spawn a small inline script that imports checkBundleBudget and calls it
  // with a string of exactly byteLength ASCII bytes (1 byte each).
  const script = `
import { checkBundleBudget } from '${path.join(ROOT, 'scripts/build.mjs').replace(/\\/g, '/')}';
const s = 'x'.repeat(${byteLength});
checkBundleBudget(s);
process.exit(0);
`.trim();
  return spawnSync(process.execPath, ['--input-type=module'], {
    input: script,
    encoding: 'utf8',
    cwd: ROOT,
  });
}

test('checkBundleBudget: 102400 bytes passes (exit 0)', () => {
  const res = runBudgetCheck(102_400);
  assert.equal(res.status, 0, `expected exit 0 at exactly 102400 bytes; stderr: ${res.stderr}`);
});

test('checkBundleBudget: 102401 bytes fails (exit 1)', () => {
  const res = runBudgetCheck(102_401);
  assert.equal(res.status, 1, 'expected exit 1 at 102401 bytes');
  assert.match((res.stdout ?? '') + (res.stderr ?? ''), /too large/);
});

// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// updateStatusRow — unit tests (offline-cache task 6)
// ---------------------------------------------------------------------------

test('updateStatusRow: true appends SAVED', () => {
  const result = updateStatusRow('P100 SOURCE - 12:00', true);
  assert.ok(result.endsWith('SAVED'), `expected to end with SAVED, got: ${result}`);
});

test('updateStatusRow: false removes existing SAVED', () => {
  const result = updateStatusRow('P100 SOURCE - 12:00 SAVED', false);
  assert.ok(!result.includes('SAVED'), `expected SAVED to be removed, got: ${result}`);
});

test('updateStatusRow: calling with true twice does not duplicate SAVED', () => {
  const once = updateStatusRow('P100 SOURCE - 12:00', true);
  const twice = updateStatusRow(once, true);
  const count = (twice.match(/SAVED/g) || []).length;
  assert.equal(count, 1, `expected exactly one SAVED, got: ${twice}`);
});

// ---------------------------------------------------------------------------
// P10 — parseBundle round-trip
// For any array of valid GT1 page strings, joining with \x1e and parsing with
// parseBundle produces a map whose size equals the input array length and
// whose values match the original trimmed strings.
// ---------------------------------------------------------------------------
test('P10 parseBundle round-trip: map size matches input; values match originals', () => {
  // Build an arbitrary for a small array of distinct page texts.
  const pageNumArb = fc.uniqueArray(
    fc.integer({ min: 100, max: 999 }),
    { minLength: 1, maxLength: 10 }
  );
  fc.assert(
    fc.property(pageNumArb, (numbers) => {
      const entries = numbers.map((n) => makePageText(n).trimEnd());
      const bundle = entries.join('\x1e');
      const map = parseBundle(bundle, 'en');
      assert.equal(
        map.size, numbers.length,
        `expected map.size ${numbers.length} but got ${map.size} for numbers ${numbers}`
      );
      for (const entry of entries) {
        const metaLine = entry.split('\n')[0];
        const numMatch = /^GT1 (\d+)/.exec(metaLine);
        if (!numMatch) continue;
        const key = 'en/' + numMatch[1];
        assert.equal(map.get(key), entry, `value mismatch for key ${key}`);
      }
    }),
    { numRuns: 300 }
  );
});

// ---------------------------------------------------------------------------
// P11 — parseBundle key format
// Every key in the map returned by parseBundle matches /^(en|ko)\/\d{3}(\.\d+)?$/.
// ---------------------------------------------------------------------------
test('P11 parseBundle key format: all keys match the expected pattern', () => {
  const KEY_RE = /^(en|ko)\/\d{3}(\.\d+)?$/;
  const pageNumArb = fc.uniqueArray(
    fc.integer({ min: 100, max: 999 }),
    { minLength: 1, maxLength: 10 }
  );
  const langArb = fc.constantFrom('en', 'ko');
  fc.assert(
    fc.property(pageNumArb, langArb, (numbers, lang) => {
      const entries = numbers.map((n) => makePageText(n).trimEnd());
      const bundle = entries.join('\x1e');
      const map = parseBundle(bundle, lang);
      for (const key of map.keys()) {
        assert.match(key, KEY_RE, `key ${key} does not match expected pattern`);
      }
    }),
    { numRuns: 300 }
  );
});

// ---------------------------------------------------------------------------
// P12 — bundle budget
// checkBundleBudget passes for strings at or below 102400 bytes and exits with
// code 1 for strings above 102400 bytes. Tested at boundary + small offsets.
// ---------------------------------------------------------------------------
test('P12 bundle budget: boundary conditions are enforced', () => {
  // At limit: should pass.
  const atLimit = runBudgetCheck(102_400);
  assert.equal(atLimit.status, 0, 'expected pass at exactly 102400 bytes');

  // One over: should fail.
  const oneOver = runBudgetCheck(102_401);
  assert.equal(oneOver.status, 1, 'expected fail at 102401 bytes');

  // Well under: should pass.
  const under = runBudgetCheck(1024);
  assert.equal(under.status, 0, 'expected pass at 1024 bytes');
});

// ---------------------------------------------------------------------------
// Per-language bundle store (offline-cache task 7)
// The store keeps one parsed bundle per language for the whole session so a
// language switch reuses a bundle loaded earlier (no refetch), and the
// from-cache flag is tracked per language.
// ---------------------------------------------------------------------------

test('bundle store: starts empty for both languages', () => {
  const store = createBundleStore();
  assert.equal(hasBundle(store, 'en'), false);
  assert.equal(hasBundle(store, 'ko'), false);
  assert.equal(getBundleEntry(store, 'en'), null);
  assert.equal(getBundleEntry(store, 'ko'), null);
});

test('bundle store: setting one language does not mark the other loaded', () => {
  const store = createBundleStore();
  const map = parseBundle(makePageText(100).trimEnd(), 'en');
  setBundle(store, 'en', map, true);
  assert.equal(hasBundle(store, 'en'), true);
  assert.equal(hasBundle(store, 'ko'), false, 'ko must stay unloaded');
});

test('bundle store: both languages can be held simultaneously (switch reuse)', () => {
  const store = createBundleStore();
  const enMap = parseBundle(makePageText(100).trimEnd(), 'en');
  const koMap = parseBundle(makePageText(100).trimEnd(), 'ko');
  setBundle(store, 'en', enMap, false);
  setBundle(store, 'ko', koMap, true);
  assert.ok(hasBundle(store, 'en'));
  assert.ok(hasBundle(store, 'ko'));
  // The en entry is untouched by the ko load.
  assert.equal(getBundleEntry(store, 'en').map, enMap);
  assert.equal(getBundleEntry(store, 'ko').map, koMap);
});

test('bundle store: from-cache flag is per language', () => {
  const store = createBundleStore();
  setBundle(store, 'en', new Map(), false);
  setBundle(store, 'ko', new Map(), true);
  assert.equal(getBundleEntry(store, 'en').fromCache, false);
  assert.equal(getBundleEntry(store, 'ko').fromCache, true);
  // Switching back to en still reports its own flag.
  setBundle(store, 'en', new Map(), true);
  assert.equal(getBundleEntry(store, 'ko').fromCache, true, 'ko flag unchanged');
});

test('bundle store: a non-Map value is not a loaded bundle', () => {
  const store = createBundleStore();
  setBundle(store, 'en', null, true);
  assert.equal(hasBundle(store, 'en'), false, 'null map must not count as loaded');
});

test('bundle store: invalid language is rejected', () => {
  const store = createBundleStore();
  setBundle(store, 'ja', new Map(), true);
  assert.equal(hasBundle(store, 'ja'), false);
  assert.equal(getBundleEntry(store, 'ja'), null);
  assert.equal(getBundleEntry(store, null), null);
  assert.equal(getBundleEntry(null, 'en'), null);
});

test('language switch flow: ko bundle lookup returns Korean meta, en stays English', () => {
  // Simulate the route() lookup after a 903 confirm-toggle to Korean.
  const store = createBundleStore();
  const enText = makePageText(101).replace('Title for page 101', 'How to use').trimEnd();
  const koText = makePageText(101).replace('Title for page 101', '사용법').trimEnd();
  setBundle(store, 'en', parseBundle(enText, 'en'), false);
  setBundle(store, 'ko', parseBundle(koText, 'ko'), true);

  // Korean lookup uses the ko entry and comes back marked cached.
  const koEntry = getBundleEntry(store, 'ko');
  const koText2 = pageFromBundle(koEntry.map, 'ko', 101, 1);
  assert.ok(koText2 !== null);
  assert.ok(koText2.includes('사용법'), 'Korean page text expected');
  assert.equal(koEntry.fromCache, true);

  // The en entry still serves the English page (reuse after switching back).
  const enEntry = getBundleEntry(store, 'en');
  const enText2 = pageFromBundle(enEntry.map, 'en', 101, 1);
  assert.ok(enText2 !== null);
  assert.ok(enText2.includes('How to use'), 'English page text expected');
  assert.equal(enEntry.fromCache, false);
});

// P13: for any language sequence, hasBundle is true exactly for languages
// that were set at least once (task 7: reuse, never refetch).
test('P13 bundle store: hasBundle tracks exactly the languages that were set', () => {
  const langArb = fc.constantFrom('en', 'ko');
  const seqArb = fc.array(langArb, { minLength: 0, maxLength: 20 });
  fc.assert(
    fc.property(seqArb, (seq) => {
      const store = createBundleStore();
      const set = new Set();
      for (const lang of seq) {
        setBundle(store, lang, new Map(), false);
        set.add(lang);
      }
      assert.equal(hasBundle(store, 'en'), set.has('en'));
      assert.equal(hasBundle(store, 'ko'), set.has('ko'));
    }),
    { numRuns: 300 }
  );
});

// P14: after storing both languages, lookups never cross languages (an en/101
// key is absent from the ko map and vice versa).
test('P14 bundle store: language lookups stay isolated', () => {
  fc.assert(
    fc.property(fc.integer({ min: 100, max: 999 }), (n) => {
      const store = createBundleStore();
      setBundle(store, 'en', parseBundle(makePageText(n).trimEnd(), 'en'), false);
      setBundle(store, 'ko', parseBundle(makePageText(n).trimEnd(), 'ko'), true);
      const en = getBundleEntry(store, 'en').map;
      const ko = getBundleEntry(store, 'ko').map;
      assert.ok(en.has('en/' + n));
      assert.ok(ko.has('ko/' + n));
      assert.equal(en.has('ko/' + n), false);
      assert.equal(ko.has('en/' + n), false);
    }),
    { numRuns: 300 }
  );
});

// ---------------------------------------------------------------------------
// Task 10: saved-copy failure state
// updateStatusRow is the only pure helper touched; the in-memory Map and
// route() logic are tested via the E2E spec. These unit tests cover the
// status text emitted for the two offline branches.
// ---------------------------------------------------------------------------

test('Task 10: NO SIGNAL status text does not contain SAVED', () => {
  // updateStatusRow with fromCache=false must not append SAVED.
  const result = updateStatusRow('NO SIGNAL - showing saved copy', false);
  assert.ok(!result.includes('SAVED'), `expected no SAVED, got: ${result}`);
});

test('Task 10: NO SIGNAL status text is preserved as-is by updateStatusRow(_, false)', () => {
  const text = 'NO SIGNAL - showing saved copy';
  const result = updateStatusRow(text, false);
  assert.equal(result, text);
});

test('Task 10: parsePage still works on a valid cached page string', () => {
  const text = makePageText(101);
  const page = parsePage(text);
  assert.equal(page.number, 101);
  assert.equal(page.status, 'static');
});

test('Task 10: a page-cache key with sub=1 has no dot suffix', () => {
  // Mirror the pageCacheKey logic used in route().
  function pageCacheKey(lang, number, sub) {
    return lang + '/' + number + (sub > 1 ? '.' + sub : '');
  }
  assert.equal(pageCacheKey('en', 101, 1), 'en/101');
  assert.equal(pageCacheKey('ko', 110, 1), 'ko/110');
  assert.equal(pageCacheKey('en', 110, 2), 'en/110.2');
});
