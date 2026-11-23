// GT1 parser and width functions (Requirement 1.1-1.6, 6.2).
// The pure functions live in src/viewer.js, which the build inlines as a classic
// browser script; here it is loaded as CommonJS (see src/package.json) so the
// `typeof module` guard exposes the named exports.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellWidth, rowWidth, parsePage, plainText } from '../../src/viewer.js';

// The valid example from design.md, built from its parts so the expectations
// below stay in lockstep with the input.
const ROWS_888 = [
  '{r}RED {g}GREEN {y}YELLOW',
  '{m}MAGENTA {c}CYAN {w}WHITE',
  '█▀▄▌▐░ blocks',
  '한글 넓은 글자 wide chars',
];
const KEYS_888 = [
  { number: 100, label: 'Index' },
  { number: 101, label: 'Help' },
  { number: 199, label: 'Sources' },
  { number: 900, label: 'Settings' },
];
const PAGE_888 = [
  'GT1 888 1/1 static - -',
  '{y}TEST PAGE',
  ...ROWS_888,
  KEYS_888.map((k) => k.number + ' ' + k.label).join('|'),
].join('\n') + '\n';

test('parses the 888 design example into its fields', () => {
  const p = parsePage(PAGE_888);
  assert.equal(p.number, 888);
  assert.equal(p.sub, 1);
  assert.equal(p.total, 1);
  assert.equal(p.status, 'static');
  assert.equal(p.retrieved, '-');
  assert.equal(p.source, '-');
  assert.equal(p.title, '{y}TEST PAGE');
  assert.deepEqual(p.rows, ROWS_888);
  assert.deepEqual(p.keys, KEYS_888);
  // Pure function: same input -> same output (Requirement 1.6).
  assert.deepEqual(p, parsePage(PAGE_888));
});

test('parses ok status with a retrieved time and source id', () => {
  const text =
    'GT1 110 1/1 ok 20261125T0900Z kr-alert\n' +
    'Flood alert\n' +
    'Evacuate now.\n' +
    '100 Index|101 Help|110 Alert|190 Hold\n';
  const p = parsePage(text);
  assert.equal(p.status, 'ok');
  assert.equal(p.retrieved, '20261125T0900Z');
  assert.equal(p.source, 'kr-alert');
  assert.equal(p.title, 'Flood alert');
  assert.deepEqual(p.rows, ['Evacuate now.']);
});

test('rejects bad status', () => {
  const text = 'GT1 110 1/1 live - -\nTitle\n100 Index|101 Help|110 Alert|190 Hold\n';
  assert.throws(() => parsePage(text), /bad status/);
});

test('rejects page number out of range', () => {
  const keys = '100 Index|101 Help|110 Alert|190 Hold\n';
  assert.throws(() => parsePage('GT1 99 1/1 static - -\nTitle\n' + keys), /page number out of range/);
  assert.throws(() => parsePage('GT1 1000 1/1 static - -\nTitle\n' + keys), /page number out of range/);
});

test('rejects more than 20 body rows', () => {
  const rows = Array.from({ length: 21 }, (_, i) => 'body row ' + i);
  const text =
    'GT1 200 1/1 static - -\nTitle\n' +
    rows.join('\n') +
    '\n100 Index|101 Help|110 Alert|190 Hold\n';
  assert.throws(() => parsePage(text), /more than 20 body rows/);
});

test('rejects colour-key row not four entries', () => {
  const meta = 'GT1 110 1/1 static - -\nTitle\n';
  assert.throws(
    () => parsePage(meta + '100 Index|101 Help|110 Alert\n'),
    /colour-key row not four entries/
  );
  assert.throws(
    () => parsePage(meta + '100 A|101 B|110 C|190 D|900 E\n'),
    /colour-key row not four entries/
  );
});

test('cellWidth: Hangul counts 2', () => {
  assert.equal(cellWidth('한'), 2); // U+D55C, Hangul Syllables
  assert.equal(cellWidth('글'), 2); // U+AE00, Hangul Syllables
  assert.equal(cellWidth('가'), 2); // U+AC00, first Hangul Syllable
  assert.equal(cellWidth('힣'), 2); // U+D7A3, last Hangul Syllable
});

test('cellWidth: block characters count 1', () => {
  for (const ch of '█▀▄▌▐░') {
    assert.equal(cellWidth(ch), 1, 'U+' + ch.codePointAt(0).toString(16) + ' should be 1');
  }
});

test('cellWidth: ASCII and the marker brace count 1', () => {
  assert.equal(cellWidth('A'), 1);
  assert.equal(cellWidth(' '), 1);
  assert.equal(cellWidth('{'), 1); // the brace itself is one cell
  assert.equal(cellWidth('}'), 1);
});

test('rowWidth: colour marker counts 1', () => {
  assert.equal(rowWidth('{r}'), 1);
  assert.equal(rowWidth('{r}RED'), 4); // marker(1) + R E D(3)
  assert.equal(rowWidth('{r}RED {g}GREEN'), 11); // 1+3+1+1+5
  assert.equal(rowWidth('{y}{g}{c}'), 3); // three markers in a row
  assert.equal(rowWidth('RED'), 3);
});

test('rowWidth: Hangul counts 2', () => {
  assert.equal(rowWidth('한'), 2);
  assert.equal(rowWidth('한글'), 4); // 2 + 2
});

test('rowWidth: block characters count 1', () => {
  assert.equal(rowWidth('█▀▄▌▐░'), 6);
});

test('rowWidth: markers and wide chars mix', () => {
  // {y}(1) + 한(2) + 글(2) + space(1) + {g}(1) + A(1) = 8
  assert.equal(rowWidth('{y}한글 {g}A'), 8);
});

test('plainText starts with "Page <number>. " and has no colour markers', () => {
  const txt = plainText(parsePage(PAGE_888));
  assert.ok(txt.startsWith('Page 888. '), txt);
  assert.ok(txt.startsWith('Page 888. TEST PAGE'), txt);
  assert.equal(txt.indexOf('{'), -1, txt);
});
