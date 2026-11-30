// Unit tests for settings state module (Task 1 — accessibility-settings).
// Covers: readSettings, writeSettings, toggleSetting, settingKey,
// isSettingPage, settingLabel, and properties P7-P9.
// Requirements: 1.5, 1.6, 6.1-6.4.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import {
  readSettings,
  writeSettings,
  toggleSetting,
  settingKey,
  isSettingPage,
  settingLabel,
} from '../../src/viewer.js';

// ---------------------------------------------------------------------------
// Helpers: an in-memory localStorage stand-in for tests
// ---------------------------------------------------------------------------
function makeStore(initial) {
  const data = Object.assign({}, initial || {});
  return {
    getItem(k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem(k, v) { data[k] = String(v); },
    removeItem(k) { delete data[k]; },
    clear() { for (const k of Object.keys(data)) delete data[k]; },
    _data: data,
  };
}

// Inject a fake localStorage for the duration of a callback, then restore.
function withStore(store, fn) {
  const prev = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    value: store, writable: true, configurable: true,
  });
  try { return fn(); } finally {
    if (prev === undefined) {
      delete globalThis.localStorage;
    } else {
      Object.defineProperty(globalThis, 'localStorage', {
        value: prev, writable: true, configurable: true,
      });
    }
  }
}

// Default settings object for reference.
const DEFAULTS_NO_MOTION = {
  largeText: false, highContrast: false, language: 'en', reducedMotion: false,
};

// ---------------------------------------------------------------------------
// settingKey
// ---------------------------------------------------------------------------
test('settingKey: maps 901-904 to the correct localStorage keys', () => {
  assert.equal(settingKey(901), 'gt-large-text');
  assert.equal(settingKey(902), 'gt-high-contrast');
  assert.equal(settingKey(903), 'gt-language');
  assert.equal(settingKey(904), 'gt-reduced-motion');
});

test('settingKey: returns empty string for non-setting pages', () => {
  assert.equal(settingKey(100), '');
  assert.equal(settingKey(900), '');
  assert.equal(settingKey(905), '');
});

// ---------------------------------------------------------------------------
// isSettingPage
// ---------------------------------------------------------------------------
test('isSettingPage: returns true for 901-904', () => {
  for (const n of [901, 902, 903, 904]) {
    assert.equal(isSettingPage(n), true, `expected true for ${n}`);
  }
});

test('isSettingPage: returns false outside 901-904', () => {
  for (const n of [100, 200, 888, 900, 905, 999]) {
    assert.equal(isSettingPage(n), false, `expected false for ${n}`);
  }
});

// ---------------------------------------------------------------------------
// readSettings
// ---------------------------------------------------------------------------
test('readSettings: returns defaults when localStorage is empty', () => {
  const store = makeStore();
  const s = withStore(store, () => readSettings(false));
  assert.deepEqual(s, DEFAULTS_NO_MOTION);
});

test('readSettings: gt-reduced-motion defaults to true when prefersReducedMotion=true and nothing stored', () => {
  const store = makeStore();
  const s = withStore(store, () => readSettings(true));
  assert.equal(s.reducedMotion, true);
});

test('readSettings: stored "1" values set booleans to true', () => {
  const store = makeStore({
    'gt-large-text': '1',
    'gt-high-contrast': '1',
    'gt-language': 'ko',
    'gt-reduced-motion': '1',
  });
  const s = withStore(store, () => readSettings(false));
  assert.deepEqual(s, { largeText: true, highContrast: true, language: 'ko', reducedMotion: true });
});

test('readSettings: stored "0" overrides prefersReducedMotion=true', () => {
  const store = makeStore({ 'gt-reduced-motion': '0' });
  const s = withStore(store, () => readSettings(true));
  assert.equal(s.reducedMotion, false);
});

test('readSettings: stored "1" overrides prefersReducedMotion=false', () => {
  const store = makeStore({ 'gt-reduced-motion': '1' });
  const s = withStore(store, () => readSettings(false));
  assert.equal(s.reducedMotion, true);
});

test('readSettings: invalid language value falls back to en', () => {
  const store = makeStore({ 'gt-language': 'fr' });
  const s = withStore(store, () => readSettings(false));
  assert.equal(s.language, 'en');
});

test('readSettings: does not throw when localStorage is unavailable', () => {
  // Simulate a blocked localStorage by using undefined.
  const prev = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    get() { throw new DOMException('blocked', 'SecurityError'); },
    configurable: true,
  });
  try {
    assert.doesNotThrow(() => readSettings(false));
  } finally {
    if (prev === undefined) {
      delete globalThis.localStorage;
    } else {
      Object.defineProperty(globalThis, 'localStorage', {
        value: prev, writable: true, configurable: true,
      });
    }
  }
});

// ---------------------------------------------------------------------------
// writeSettings
// ---------------------------------------------------------------------------
test('writeSettings: persists all four values to localStorage', () => {
  const store = makeStore();
  withStore(store, () => writeSettings({ largeText: true, highContrast: false, language: 'ko', reducedMotion: true }));
  assert.equal(store._data['gt-large-text'], '1');
  assert.equal(store._data['gt-high-contrast'], '0');
  assert.equal(store._data['gt-language'], 'ko');
  assert.equal(store._data['gt-reduced-motion'], '1');
});

test('writeSettings: does not throw when localStorage is unavailable', () => {
  const prev = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    get() { throw new DOMException('blocked', 'SecurityError'); },
    configurable: true,
  });
  try {
    assert.doesNotThrow(() => writeSettings(DEFAULTS_NO_MOTION));
  } finally {
    if (prev === undefined) {
      delete globalThis.localStorage;
    } else {
      Object.defineProperty(globalThis, 'localStorage', {
        value: prev, writable: true, configurable: true,
      });
    }
  }
});

// ---------------------------------------------------------------------------
// writeSettings / readSettings round-trip
// ---------------------------------------------------------------------------
test('writeSettings+readSettings round-trip: written values are read back correctly', () => {
  const store = makeStore();
  const original = { largeText: true, highContrast: true, language: 'ko', reducedMotion: false };
  withStore(store, () => writeSettings(original));
  const read = withStore(store, () => readSettings(true)); // pfx=true is overridden by stored '0'
  assert.deepEqual(read, original);
});

// ---------------------------------------------------------------------------
// toggleSetting
// ---------------------------------------------------------------------------
test('toggleSetting 901: flips largeText', () => {
  const on  = toggleSetting({ largeText: false, highContrast: false, language: 'en', reducedMotion: false }, 901);
  assert.equal(on.largeText, true);
  const off = toggleSetting(on, 901);
  assert.equal(off.largeText, false);
});

test('toggleSetting 902: flips highContrast', () => {
  const on  = toggleSetting(DEFAULTS_NO_MOTION, 902);
  assert.equal(on.highContrast, true);
  const off = toggleSetting(on, 902);
  assert.equal(off.highContrast, false);
});

test('toggleSetting 903: toggles language en<->ko', () => {
  const ko = toggleSetting(DEFAULTS_NO_MOTION, 903);
  assert.equal(ko.language, 'ko');
  const en = toggleSetting(ko, 903);
  assert.equal(en.language, 'en');
});

test('toggleSetting 904: flips reducedMotion', () => {
  const on  = toggleSetting(DEFAULTS_NO_MOTION, 904);
  assert.equal(on.reducedMotion, true);
  const off = toggleSetting(on, 904);
  assert.equal(off.reducedMotion, false);
});

test('toggleSetting: does not mutate the original settings object', () => {
  const orig = { largeText: false, highContrast: false, language: 'en', reducedMotion: false };
  const next = toggleSetting(orig, 901);
  assert.equal(orig.largeText, false, 'original must not be mutated');
  assert.equal(next.largeText, true);
});

test('toggleSetting: returns unchanged object for non-setting page', () => {
  const result = toggleSetting(DEFAULTS_NO_MOTION, 100);
  assert.deepEqual(result, DEFAULTS_NO_MOTION);
});

// ---------------------------------------------------------------------------
// settingLabel
// ---------------------------------------------------------------------------
test('settingLabel 901: OFF and ON', () => {
  assert.equal(settingLabel({ ...DEFAULTS_NO_MOTION, largeText: false }, 901), 'OFF');
  assert.equal(settingLabel({ ...DEFAULTS_NO_MOTION, largeText: true },  901), 'ON');
});

test('settingLabel 902: OFF and ON', () => {
  assert.equal(settingLabel({ ...DEFAULTS_NO_MOTION, highContrast: false }, 902), 'OFF');
  assert.equal(settingLabel({ ...DEFAULTS_NO_MOTION, highContrast: true },  902), 'ON');
});

test('settingLabel 903: ENGLISH and KOREAN', () => {
  assert.equal(settingLabel({ ...DEFAULTS_NO_MOTION, language: 'en' }, 903), 'ENGLISH');
  assert.equal(settingLabel({ ...DEFAULTS_NO_MOTION, language: 'ko' }, 903), 'KOREAN');
});

test('settingLabel 904: OFF and ON', () => {
  assert.equal(settingLabel({ ...DEFAULTS_NO_MOTION, reducedMotion: false }, 904), 'OFF');
  assert.equal(settingLabel({ ...DEFAULTS_NO_MOTION, reducedMotion: true },  904), 'ON');
});

test('settingLabel: returns empty string for non-setting page', () => {
  assert.equal(settingLabel(DEFAULTS_NO_MOTION, 100), '');
});

// ---------------------------------------------------------------------------
// P7 — toggleSetting idempotent: double-toggle restores original
// Design.md: toggleSetting(toggleSetting(s, n), n) equals s for any valid
// settings and n in [901, 902, 903, 904].
// ---------------------------------------------------------------------------
test('P7 toggleSetting idempotent: double-toggle always restores original state', () => {
  const settingsArb = fc.record({
    largeText:    fc.boolean(),
    highContrast: fc.boolean(),
    language:     fc.constantFrom('en', 'ko'),
    reducedMotion: fc.boolean(),
  });
  const pageArb = fc.constantFrom(901, 902, 903, 904);
  fc.assert(
    fc.property(settingsArb, pageArb, (sRaw, n) => {
      // Normalise to plain-prototype object (fast-check produces null-prototype records).
      const s = JSON.parse(JSON.stringify(sRaw));
      const result = toggleSetting(toggleSetting(s, n), n);
      assert.deepEqual(result, s, `double-toggle of page ${n} did not restore original`);
    }),
    { numRuns: 500 }
  );
});

// ---------------------------------------------------------------------------
// P8 — readSettings defaults: empty localStorage produces the expected defaults
// Design.md: when localStorage is empty, readSettings() returns
// largeText: false, highContrast: false, language: 'en'.
// (reducedMotion depends on the prefersReducedMotion argument.)
// ---------------------------------------------------------------------------
test('P8 readSettings defaults: empty store always gives false/false/en; reducedMotion mirrors prefersReducedMotion', () => {
  fc.assert(
    fc.property(fc.boolean(), (pfx) => {
      const store = makeStore();
      const s = withStore(store, () => readSettings(pfx));
      assert.equal(s.largeText, false,    'largeText default must be false');
      assert.equal(s.highContrast, false, 'highContrast default must be false');
      assert.equal(s.language, 'en',      'language default must be en');
      assert.equal(s.reducedMotion, pfx,  'reducedMotion default must equal pfx');
    }),
    { numRuns: 100 }
  );
});

// ---------------------------------------------------------------------------
// P9 — settingLabel: for any settings and valid n, returns non-empty string
// starting with the setting name fragment.
// Design.md: "returns a non-empty string starting with the setting name".
// ---------------------------------------------------------------------------
test('P9 settingLabel: for any settings and valid n, non-empty and starts with known prefix', () => {
  const PREFIXES = { 901: ['ON', 'OFF'], 902: ['ON', 'OFF'], 903: ['ENGLISH', 'KOREAN'], 904: ['ON', 'OFF'] };
  const settingsArb = fc.record({
    largeText:    fc.boolean(),
    highContrast: fc.boolean(),
    language:     fc.constantFrom('en', 'ko'),
    reducedMotion: fc.boolean(),
  });
  const pageArb = fc.constantFrom(901, 902, 903, 904);
  fc.assert(
    fc.property(settingsArb, pageArb, (sRaw, n) => {
      const s = JSON.parse(JSON.stringify(sRaw));
      const label = settingLabel(s, n);
      assert.ok(label.length > 0, `settingLabel(${n}) must not be empty`);
      const valid = PREFIXES[n].some((p) => label === p);
      assert.ok(valid, `settingLabel(${n}) returned unexpected value: ${label}`);
    }),
    { numRuns: 500 }
  );
});
