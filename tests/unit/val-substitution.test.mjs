// Unit tests for {VAL} placeholder substitution in renderPage (Task 6).
// renderPage is a DOM function, so we provide a minimal mock element that
// captures innerHTML. The tests assert:
//   - setting pages (901-904) replace {VAL} with the live label from settingLabel.
//   - no literal {VAL} string appears anywhere in the rendered HTML.
//   - non-setting pages are unaffected (and {VAL} is stripped if accidentally present).
// Requirements: 1.1, 1.4.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderPage, settingLabel } from '../../src/viewer.js';

// Minimal DOM mock: renderPage writes to el.innerHTML.
function makeMockEl() {
  return { innerHTML: '' };
}

// Build a minimal valid page object for testing.
function makePage(number, bodyRows) {
  return {
    number,
    sub: 1,
    total: 1,
    status: 'static',
    retrieved: '-',
    source: '-',
    title: '{y}SETTING PAGE',
    rows: bodyRows,
    keys: [
      { number: 100, label: 'Index' },
      { number: 101, label: 'Help' },
      { number: 190, label: 'Hold' },
      { number: 900, label: 'Settings' },
    ],
  };
}

// All four setting-page numbers.
const SETTING_PAGES = [901, 902, 903, 904];

const DEFAULT_SETTINGS = {
  largeText: false,
  highContrast: false,
  language: 'en',
  reducedMotion: false,
};

// ---------------------------------------------------------------------------
// Core: {VAL} is replaced, never literal
// ---------------------------------------------------------------------------
test('renderPage: {VAL} in body row is replaced with the live label (OFF when setting is off)', () => {
  for (const n of SETTING_PAGES) {
    const page = makePage(n, ['{w}State is now: {VAL}']);
    const el = makeMockEl();
    renderPage(page, el, DEFAULT_SETTINGS);
    assert.ok(!el.innerHTML.includes('{VAL}'), `{VAL} should not appear in rendered HTML for page ${n}`);
    const expected = settingLabel(DEFAULT_SETTINGS, n); // 'OFF' or 'ENGLISH'
    assert.ok(el.innerHTML.includes(expected),
      `rendered HTML for page ${n} should contain "${expected}" but got:\n${el.innerHTML}`);
  }
});

test('renderPage: {VAL} in body row is replaced with the live label (ON when setting is on)', () => {
  const onSettings = { largeText: true, highContrast: true, language: 'ko', reducedMotion: true };
  for (const n of SETTING_PAGES) {
    const page = makePage(n, ['{w}Currently: {VAL}']);
    const el = makeMockEl();
    renderPage(page, el, onSettings);
    assert.ok(!el.innerHTML.includes('{VAL}'), `{VAL} must not appear in rendered HTML for page ${n}`);
    const expected = settingLabel(onSettings, n); // 'ON' or 'KOREAN'
    assert.ok(el.innerHTML.includes(expected),
      `page ${n} rendered HTML should contain "${expected}"`);
  }
});

test('renderPage: multiple {VAL} tokens in one row are all replaced', () => {
  const page = makePage(901, ['{w}{VAL} is {VAL}']);
  const el = makeMockEl();
  renderPage(page, el, DEFAULT_SETTINGS);
  assert.ok(!el.innerHTML.includes('{VAL}'), 'no literal {VAL} remaining');
  // Both occurrences replaced with 'OFF'.
  const occurrences = (el.innerHTML.match(/OFF/g) || []).length;
  assert.ok(occurrences >= 2, `expected at least 2 "OFF" occurrences, got ${occurrences}`);
});

test('renderPage: {VAL} in the title row is replaced', () => {
  const page = makePage(901, []);
  page.title = '{y}Mode: {VAL}';
  const el = makeMockEl();
  renderPage(page, el, DEFAULT_SETTINGS);
  assert.ok(!el.innerHTML.includes('{VAL}'), 'no literal {VAL} in title');
  assert.ok(el.innerHTML.includes('OFF'), 'title should contain live label "OFF"');
});

// ---------------------------------------------------------------------------
// Without settings argument: {VAL} is stripped (not leaked as literal)
// ---------------------------------------------------------------------------
test('renderPage: without settingsArg, {VAL} is stripped (empty string)', () => {
  const page = makePage(901, ['{w}Value: {VAL}']);
  const el = makeMockEl();
  // Call without the third argument.
  renderPage(page, el);
  assert.ok(!el.innerHTML.includes('{VAL}'), '{VAL} must be stripped even without settings');
});

// ---------------------------------------------------------------------------
// Non-setting pages are unaffected (no spurious substitution)
// ---------------------------------------------------------------------------
test('renderPage: non-setting page does not have {VAL} substituted', () => {
  // A page that accidentally contains {VAL} in its body (should never happen in
  // production, but we guard against it).  With settingsArg present but the
  // page not being a setting page, {VAL} is stripped.
  const page = makePage(100, ['{w}Value: {VAL}']);
  const el = makeMockEl();
  renderPage(page, el, DEFAULT_SETTINGS);
  // {VAL} should be stripped for non-setting pages (liveVal is null -> replaced with '').
  assert.ok(!el.innerHTML.includes('{VAL}'), '{VAL} must not appear literally');
});

