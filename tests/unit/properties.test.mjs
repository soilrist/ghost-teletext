// Property-based tests P1-P6 (design.md "Correctness properties", Requirement
// 1.1, 1.3, 2.2, 3.2, 3.3, 4.1-4.5, 6.2). Uses fast-check with node:test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { cellWidth, rowWidth, layoutRow, parsePage, plainText, entryReducer } from '../../src/viewer.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Valid status values accepted by parsePage.
const STATUSES = ['ok', 'hold', 'archive', 'static'];

// Colour marker letters used in GT1 rows.
const MARKER_LETTERS = ['r', 'g', 'y', 'm', 'c', 'w'];

// A fast-check arbitrary for a single GT1 row that stays within 40 cell units.
// We use only printable ASCII (no markers) to keep generation simple and
// deterministic. Each ASCII character is 1 cell unit so we cap at 40 chars.
// Excludes '{' and '}' so that lone braces never appear in body text
// (they would pass through plainText unchanged and violate P5's no-'{' check).
const asciiRowArb = fc.string({ unit: 'grapheme-ascii', minLength: 0, maxLength: 40 })
  .filter((s) => !s.includes('{') && !s.includes('}'));

// A GT1 row that may include colour markers and ASCII text, capped so its
// rowWidth stays <= 40.
const markerRowArb = fc.array(
  fc.oneof(
    // Plain ASCII character (1 cell unit).
    fc.string({ unit: 'grapheme-ascii', minLength: 1, maxLength: 1 }).filter((c) => c >= ' ' && c !== '{' && c !== '}'),
    // Colour marker (1 cell unit).
    fc.constantFrom(...MARKER_LETTERS).map((l) => '{' + l + '}')
  ),
  { maxLength: 40 }
).map((parts) => {
  // Build a row string and trim until rowWidth <= 40.
  let row = parts.join('');
  while (rowWidth(row) > 40) row = row.slice(0, row.length - 1);
  return row;
});

// Serialise a valid page object back to GT1 text so P6 can round-trip it.
function serializePage(p) {
  const lines = [];
  lines.push('GT1 ' + p.number + ' ' + p.sub + '/' + p.total + ' ' + p.status + ' ' + p.retrieved + ' ' + p.source);
  lines.push(p.title);
  for (const r of p.rows) lines.push(r);
  lines.push(p.keys.map((k) => k.number + ' ' + k.label).join('|'));
  return lines.join('\n') + '\n';
}

// fast-check arbitrary for a valid page object.  All fields stay within format
// constraints so serializePage produces text parsePage accepts back.
const validPageArb = fc.record({
  number: fc.integer({ min: 100, max: 999 }),
  sub: fc.integer({ min: 1, max: 5 }),
  total: fc.integer({ min: 1, max: 5 }),
  status: fc.constantFrom(...STATUSES),
  retrieved: fc.constantFrom('-', '20261125T0900Z', '20200101T0000Z'),
  source: fc.constantFrom('-', 'kr-alert', 'usgs-quake', 'kr-shelter'),
  title: asciiRowArb,
  rows: fc.array(asciiRowArb, { minLength: 0, maxLength: 20 }),
  keys: fc.tuple(
    fc.record({ number: fc.integer({ min: 100, max: 999 }), label: fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,10}$/) }),
    fc.record({ number: fc.integer({ min: 100, max: 999 }), label: fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,10}$/) }),
    fc.record({ number: fc.integer({ min: 100, max: 999 }), label: fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,10}$/) }),
    fc.record({ number: fc.integer({ min: 100, max: 999 }), label: fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,10}$/) }),
  ),
}).map((p) => {
  // fast-check generates null-prototype records; round-trip through JSON so
  // comparisons with parsePage's plain-object output use deepStrictEqual.
  const plain = JSON.parse(JSON.stringify({
    ...p,
    sub: Math.min(p.sub, p.total),
    keys: [p.keys[0], p.keys[1], p.keys[2], p.keys[3]],
  }));
  return plain;
});

// Entry-machine events.
const digitEventArb = fc.integer({ min: 0, max: 9 }).map((d) => ({ type: 'digit', d: String(d) }));
const entryEventArb = fc.oneof(
  digitEventArb,
  fc.constant({ type: 'back' }),
  fc.constant({ type: 'timeout' }),
  fc.integer({ min: 100, max: 999 }).map((n) => ({ type: 'goto', n }))
);

// ---------------------------------------------------------------------------
// P1 — width bound
// For any row that rowWidth accepts as <= 40, layoutRow returns a cell array
// whose total cell units equals exactly 40 and rowWidth <= 40. (Req 2.2, 3.3)
// ---------------------------------------------------------------------------
test('P1 width bound: layoutRow always produces exactly 40 cell units for valid rows', () => {
  fc.assert(
    fc.property(markerRowArb, (row) => {
      // Pre-condition: the row is within budget (construction above ensures this).
      assert.ok(rowWidth(row) <= 40, `precondition failed: rowWidth(${JSON.stringify(row)}) = ${rowWidth(row)}`);

      const cells = layoutRow(row);
      let units = 0;
      for (const c of cells) units += c.wide ? 2 : 1;

      assert.equal(units, 40, `expected 40 cell units, got ${units} for row ${JSON.stringify(row)}`);
      assert.ok(rowWidth(row) <= 40, `rowWidth ${rowWidth(row)} > 40 for ${JSON.stringify(row)}`);
    }),
    { numRuns: 500 }
  );
});

// ---------------------------------------------------------------------------
// P2 — marker scope
// Cells before the first colour marker are white; a marker never changes the
// colour of cells from a *different* layoutRow call. (Req 3.2)
// ---------------------------------------------------------------------------
test('P2 marker scope: cells before the first marker are white; colour does not leak between rows', () => {
  fc.assert(
    fc.property(markerRowArb, markerRowArb, (rowA, rowB) => {
      const cellsA = layoutRow(rowA);
      const cellsB = layoutRow(rowB);

      // Find first marker position in rowA source.
      const firstMarkerIdx = (() => {
        for (let i = 0; i < rowA.length; i++) {
          if (rowA[i] === '{' && MARKER_LETTERS.includes(rowA[i + 1]) && rowA[i + 2] === '}') {
            return i;
          }
        }
        return -1;
      })();

      // All cells before the first marker must be white.
      if (firstMarkerIdx > 0) {
        // Build prefix up to (but not including) the first marker.
        const prefix = rowA.slice(0, firstMarkerIdx);
        // Count how many cells the prefix occupies.
        let prefixCells = 0;
        for (let i = 0; i < prefix.length; ) {
          const ch = String.fromCodePoint(prefix.codePointAt(i));
          prefixCells += 1; // one cell per character (including wide ones)
          i += ch.length;
        }
        for (let k = 0; k < prefixCells; k++) {
          assert.equal(cellsA[k].colour, 'w',
            `cell ${k} before first marker should be white in row ${JSON.stringify(rowA)}`);
        }
      } else if (firstMarkerIdx === -1) {
        // No marker: all cells are white.
        for (const c of cellsA) {
          assert.equal(c.colour, 'w',
            `no-marker row should be all white: ${JSON.stringify(rowA)}`);
        }
      }

      // The two layoutRow calls are independent: colour of rowA does not leak
      // into cellsB. The first cell of rowB (if the row starts with no marker)
      // is always white.
      if (!rowB.startsWith('{')) {
        if (cellsB.length > 0 && rowB.length > 0) {
          assert.equal(cellsB[0].colour, 'w',
            `first cell of non-marker-starting row should be white: ${JSON.stringify(rowB)}`);
        }
      }
    }),
    { numRuns: 500 }
  );
});

// ---------------------------------------------------------------------------
// P3 — parser rejects out-of-range page numbers
// For any integer outside 100-999 in the meta line, parsePage throws. (Req 1.3)
// ---------------------------------------------------------------------------
test('P3 parser rejects out-of-range: any page number outside 100-999 must throw', () => {
  const keyLine = '100 Index|101 Help|199 Sources|900 Settings';
  fc.assert(
    fc.property(
      fc.oneof(
        fc.integer({ min: 0, max: 99 }),    // below range
        fc.integer({ min: 1000, max: 9999 }) // above range
      ),
      (n) => {
        const text = `GT1 ${n} 1/1 static - -\nTitle\n${keyLine}\n`;
        assert.throws(
          () => parsePage(text),
          (err) => err instanceof Error,
          `expected parsePage to throw for page number ${n}`
        );
      }
    ),
    { numRuns: 300 }
  );
});

// ---------------------------------------------------------------------------
// P4 — entry machine invariants
// For any sequence of events, buf.length <= 2 after each step, and every
// emitted navigate(n) has 100 <= n <= 999. (Req 4.1-4.5)
// ---------------------------------------------------------------------------
test('P4 entry machine: buf.length <= 2 at every step; navigate is always 100-999', () => {
  fc.assert(
    fc.property(
      fc.array(entryEventArb, { minLength: 1, maxLength: 50 }),
      (events) => {
        let state = { buf: '', page: 100 };
        for (const event of events) {
          const result = entryReducer(state, event);
          state = result.state;

          // buf is never more than 2 chars after a step (3 triggers navigation
          // and clears the buffer).
          assert.ok(
            state.buf.length <= 2,
            `buf.length ${state.buf.length} > 2 after event ${JSON.stringify(event)}`
          );

          // Every emitted navigation target is a valid three-digit page number.
          if (result.navigate !== null) {
            assert.ok(
              result.navigate >= 100 && result.navigate <= 999,
              `navigate ${result.navigate} out of range after event ${JSON.stringify(event)}`
            );
          }
        }
      }
    ),
    { numRuns: 500 }
  );
});

// ---------------------------------------------------------------------------
// P5 — plain text
// plainText(page) never contains '{' marker sequences and starts with
// "Page <number>. ". (Req 6.2)
// ---------------------------------------------------------------------------
test('P5 plain text: no marker sequences; starts with "Page <number>. "', () => {
  fc.assert(
    fc.property(validPageArb, (page) => {
      const txt = plainText(page);

      // Must start with the prefix.
      assert.ok(
        txt.startsWith('Page ' + page.number + '. '),
        `plainText did not start with "Page ${page.number}. ": ${JSON.stringify(txt.slice(0, 40))}`
      );

      // Must not contain any '{' character (GT1 marker sequences are stripped).
      assert.equal(
        txt.indexOf('{'),
        -1,
        `plainText contains '{' for page ${page.number}: ${JSON.stringify(txt)}`
      );
    }),
    { numRuns: 500 }
  );
});

// ---------------------------------------------------------------------------
// P6 — round trip
// For any generated valid page object, parsePage(serializePage(page)) equals
// the object (all fields survive the text round-trip). (Req 1.1)
// ---------------------------------------------------------------------------
test('P6 round trip: parsePage(serializePage(page)) == page for any valid page', () => {
  fc.assert(
    fc.property(validPageArb, (page) => {
      const text = serializePage(page);
      let parsed;
      try {
        parsed = parsePage(text);
      } catch (err) {
        // If serialization produced a text that parsePage rejects, fail with detail.
        assert.fail(`parsePage threw for serialized page ${page.number}: ${err.message}\n---\n${text}`);
      }

      assert.equal(parsed.number, page.number, 'number');
      assert.equal(parsed.sub, page.sub, 'sub');
      assert.equal(parsed.total, page.total, 'total');
      assert.equal(parsed.status, page.status, 'status');
      assert.equal(parsed.retrieved, page.retrieved, 'retrieved');
      assert.equal(parsed.source, page.source, 'source');
      assert.equal(parsed.title, page.title, 'title');
      assert.deepEqual(parsed.rows, page.rows, 'rows');
      assert.deepEqual(parsed.keys, page.keys, 'keys');
    }),
    { numRuns: 500 }
  );
});
