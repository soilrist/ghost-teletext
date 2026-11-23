// Ghost Teletext viewer.
// Pure logic (cellWidth, rowWidth, parsePage, plainText) has no DOM access, so it
// runs under `node --test`. scripts/build.mjs inlines this file into dist/index.html
// as a classic <script>; the `typeof module` guard below is a no-op there (module
// is undefined in the browser) and only wires up the Node test imports.
'use strict';

(function () {
  // --- East Asian width (design.md: a small table of ranges) -----------------
  // 2 cells for Hangul/CJK/Fullwidth code points; block characters are 1.
  const WIDE_RANGES = [
    [0x1100, 0x115f], // Hangul Jamo
    [0x2e80, 0xa4cf], // CJK radicals .. Yi
    [0xac00, 0xd7a3], // Hangul Syllables
    [0xf900, 0xfaff], // CJK Compatibility Ideographs
    [0xff00, 0xff60], // Fullwidth ASCII variants
    [0xffe0, 0xffe6], // Fullwidth signs
  ];
  const BLOCK_CHARS = new Set(['\u2580', '\u2584', '\u2588', '\u258c', '\u2590', '\u2591']);

  function cellWidth(ch) {
    if (typeof ch !== 'string' || ch.length === 0) return 0;
    const cp = ch.codePointAt(0);
    if (BLOCK_CHARS.has(ch)) return 1;
    for (let i = 0; i < WIDE_RANGES.length; i++) {
      if (cp >= WIDE_RANGES[i][0] && cp <= WIDE_RANGES[i][1]) return 2;
    }
    return 1;
  }

  // Colour markers {r}{g}{y}{m}{c}{w} occupy one blank cell (GT1 format).
  const MARKER_LETTERS = new Set(['r', 'g', 'y', 'm', 'c', 'w']);
  const MARKER_RE = /\{[rgymcw]\}/g;

  function rowWidth(row) {
    if (typeof row !== 'string') return 0;
    let width = 0;
    let i = 0;
    while (i < row.length) {
      if (row[i] === '{' && row[i + 2] === '}' && MARKER_LETTERS.has(row[i + 1])) {
        width += 1; // a colour marker is one blank cell
        i += 3;
        continue;
      }
      const ch = String.fromCodePoint(row.codePointAt(i));
      width += cellWidth(ch);
      i += ch.length;
    }
    return width;
  }

  // --- GT1 page parser (Requirement 1) --------------------------------------
  const STATUS_VALUES = new Set(['ok', 'hold', 'archive', 'static']);
  const KEY_ENTRY_RE = /^\s*(\d{1,3})\s+(.+?)\s*$/;

  function parsePage(text) {
    if (typeof text !== 'string') throw new Error('parsePage: input must be a string');

    // Normalise line endings, then drop a trailing empty row from a final '\n'.
    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();

    if (lines.length < 3) {
      throw new Error('page too short: expected meta, title and colour-key rows');
    }

    // Meta line: GT1 <number> <sub>/<total> <status> <retrieved> <source-id>
    const metaParts = lines[0].trim().split(/\s+/);
    if (metaParts.length !== 6 || metaParts[0] !== 'GT1') {
      throw new Error('invalid meta line: ' + lines[0]);
    }
    const numStr = metaParts[1];
    const subTotalStr = metaParts[2];
    const status = metaParts[3];
    const retrieved = metaParts[4];
    const source = metaParts[5];

    if (!/^\d+$/.test(numStr)) throw new Error('invalid page number: ' + numStr);
    const number = Number(numStr);
    if (number < 100 || number > 999) {
      throw new Error('page number out of range: ' + number);
    }

    const subMatch = /^(\d+)\/(\d+)$/.exec(subTotalStr);
    if (!subMatch) throw new Error('invalid subpage: ' + subTotalStr);
    const sub = Number(subMatch[1]);
    const total = Number(subMatch[2]);
    if (sub < 1 || total < 1 || sub > total) {
      throw new Error('invalid subpage: ' + subTotalStr);
    }

    if (!STATUS_VALUES.has(status)) throw new Error('bad status: ' + status);

    const title = lines[1];
    const keyLine = lines[lines.length - 1];
    const rows = lines.slice(2, lines.length - 1);
    if (rows.length > 20) {
      throw new Error('more than 20 body rows: ' + rows.length);
    }

    // Last row: four "NNN Label" entries separated by '|'.
    const keyParts = keyLine.split('|');
    if (keyParts.length !== 4) {
      throw new Error('colour-key row not four entries: ' + keyParts.length);
    }
    const keys = keyParts.map(function (part) {
      const m = KEY_ENTRY_RE.exec(part);
      if (!m) throw new Error('invalid colour-key entry: ' + part);
      return { number: Number(m[1]), label: m[2] };
    });

    return { number, sub, total, status, retrieved, source, title, rows, keys };
  }

  // Screen-reader mirror (Requirement 6.2): title + body with colour markers
  // removed, prefixed with "Page <number>. <title>".
  function plainText(page) {
    const title = String(page.title).replace(MARKER_RE, '');
    const body = page.rows.map(function (row) { return String(row).replace(MARKER_RE, ''); });
    return 'Page ' + page.number + '. ' + title + (body.length ? '\n' + body.join('\n') : '');
  }

  // Node tests import the pure functions. No-op in the inlined browser classic
  // script, where `module` is undefined.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { cellWidth, rowWidth, parsePage, plainText };
  }

  // --- Browser first-screen render (Requirement 4.8) ------------------------
  // Show page 100 from the inline <script type="text/plain" id="page-100">
  // element with no extra request. The full 40x24 layout and navigation replace
  // this in later tasks.
  if (typeof document !== 'undefined') {
    (function showPage100() {
      const src = document.getElementById('page-100');
      const grid = document.getElementById('grid');
      if (!src || !grid) return;
      const lines = src.textContent.replace(/\s+$/, '').split('\n');
      // Drop the GT1 meta line; show the title, body and colour-key rows only.
      if (lines[0] && lines[0].indexOf('GT1 ') === 0) lines.shift();
      grid.textContent = lines.join('\n') + '\n';
    })();
  }
})();
