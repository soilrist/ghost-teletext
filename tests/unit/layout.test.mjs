// Row layout (Requirement 3.2, 3.3). layoutRow is pure (no DOM), so it runs under
// node --test. It turns a GT1 row into {ch, colour, wide} cells padded to 40 cell
// units: a colour marker is one blank cell that sets the colour to the end of the
// row, the colour resets to white each row, and a wide character is one cell
// object with wide:true taking 2 units.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutRow } from '../../src/viewer.js';

// Total cell units of a laid-out row: 1 per cell, 2 per wide cell.
function units(cells) {
  let u = 0;
  for (const c of cells) u += c.wide ? 2 : 1;
  return u;
}

test('layoutRow pads every accepted row to exactly 40 cell units', () => {
  assert.equal(units(layoutRow('')), 40);
  assert.equal(units(layoutRow('INDEX')), 40);
  assert.equal(units(layoutRow('{r}RED {g}GREEN {y}YELLOW')), 40);
  assert.equal(units(layoutRow('한글 넓은 글자 wide chars')), 40);
});

test('an empty row is 40 white blank cells', () => {
  const cells = layoutRow('');
  assert.equal(cells.length, 40);
  for (const c of cells) {
    assert.equal(c.ch, ' ');
    assert.equal(c.colour, 'w');
    assert.equal(c.wide, false);
  }
});

test('cells before the first marker are white; the marker is one blank cell', () => {
  const cells = layoutRow('AB{r}CD');
  assert.deepEqual(cells[0], { ch: 'A', colour: 'w', wide: false });
  assert.deepEqual(cells[1], { ch: 'B', colour: 'w', wide: false });
  assert.deepEqual(cells[2], { ch: ' ', colour: 'r', wide: false }); // marker blank
  assert.deepEqual(cells[3], { ch: 'C', colour: 'r', wide: false });
  assert.deepEqual(cells[4], { ch: 'D', colour: 'r', wide: false });
});

test('a marker sets the colour for the rest of the row (to the end)', () => {
  const cells = layoutRow('{g}HI');
  assert.deepEqual(cells[0], { ch: ' ', colour: 'g', wide: false }); // marker blank
  assert.deepEqual(cells[1], { ch: 'H', colour: 'g', wide: false });
  assert.deepEqual(cells[2], { ch: 'I', colour: 'g', wide: false });
  // The colour persists into the trailing padding.
  assert.equal(units(cells), 40);
  for (let i = 3; i < cells.length; i++) assert.equal(cells[i].colour, 'g');
});

test('a later marker overrides the colour for the rest of the row', () => {
  const cells = layoutRow('{r}RED{w}BLUE');
  const red = cells.filter((c) => c.colour === 'r').map((c) => c.ch).join('');
  const white = cells.filter((c) => c.colour === 'w').map((c) => c.ch).join('');
  assert.ok(red.startsWith(' RED'), red); // marker blank + RED
  assert.ok(white.indexOf('BLUE') !== -1, white); // BLUE + padding, all white
});

test('each row resets to white; a previous row never leaks colour', () => {
  const redRow = layoutRow('{r}X');
  const nextRow = layoutRow('Y');
  assert.equal(redRow[0].colour, 'r'); // marker blank on the red row
  assert.deepEqual(nextRow[0], { ch: 'Y', colour: 'w', wide: false });
  assert.equal(nextRow[1].colour, 'w'); // padding is white, not red
});

test('a wide character is one cell object with wide:true taking 2 units', () => {
  const cells = layoutRow('한글');
  assert.deepEqual(cells[0], { ch: '한', colour: 'w', wide: true });
  assert.deepEqual(cells[1], { ch: '글', colour: 'w', wide: true });
  assert.equal(units(cells), 40); // 2 + 2 + 36 blanks
  assert.equal(cells.length, 38); // two wide cells + 36 single-unit blanks
});

test('a wide character keeps its colour like any other cell', () => {
  const cells = layoutRow('{y}한');
  assert.deepEqual(cells[0], { ch: ' ', colour: 'y', wide: false }); // marker blank
  assert.deepEqual(cells[1], { ch: '한', colour: 'y', wide: true });
  assert.equal(units(cells), 40); // 1 + 2 + 37 blanks
});

test('the 888 colour rows lay out RED, GREEN and YELLOW in their colours', () => {
  const cells = layoutRow('{r}RED {g}GREEN {y}YELLOW');
  const red = cells.filter((c) => c.colour === 'r').map((c) => c.ch).join('');
  const green = cells.filter((c) => c.colour === 'g').map((c) => c.ch).join('');
  const yellow = cells.filter((c) => c.colour === 'y').map((c) => c.ch).join('');
  assert.ok(red.indexOf('RED') !== -1, red);
  assert.ok(green.indexOf('GREEN') !== -1, green);
  assert.ok(yellow.indexOf('YELLOW') !== -1, yellow);
  assert.equal(units(cells), 40);
});
