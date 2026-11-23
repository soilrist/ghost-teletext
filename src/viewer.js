// Ghost Teletext viewer.
// Pure logic (cellWidth, rowWidth, parsePage, plainText, layoutRow) has no DOM
// access, so it runs under `node --test`. scripts/build.mjs inlines this file into
// dist/index.html as a classic <script>; the `typeof module` guard below is a
// no-op there (module is undefined in the browser) and only wires up the Node
// test imports. renderPage is the DOM entry point; layoutRow stays pure so it is
// unit-tested under Node.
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

  // --- Row layout (Requirement 3.2, 3.3) --------------------------------------
  // Pure: row -> array of {ch, colour, wide} cells padded to 40 cell units. A
  // colour marker is one blank cell that sets the colour for the rest of the row
  // (the colour persists to the end of the row, so trailing padding takes the
  // last colour). Each row starts white. A wide character is one cell object
  // with wide:true taking 2 cell units.
  function layoutRow(row) {
    const cells = [];
    let colour = 'w'; // default white; resets every row
    const src = String(row);
    let i = 0;
    while (i < src.length) {
      if (src[i] === '{' && src[i + 2] === '}' && MARKER_LETTERS.has(src[i + 1])) {
        colour = src[i + 1];
        cells.push({ ch: ' ', colour: colour, wide: false });
        i += 3;
        continue;
      }
      const ch = String.fromCodePoint(src.codePointAt(i));
      cells.push({ ch: ch, colour: colour, wide: cellWidth(ch) === 2 });
      i += ch.length;
    }
    let units = 0;
    for (let k = 0; k < cells.length; k++) units += cells[k].wide ? 2 : 1;
    while (units < 40) {
      cells.push({ ch: ' ', colour: colour, wide: false });
      units += 1;
    }
    return cells;
  }

  // --- Grid rendering (Requirement 3.1-3.6) -----------------------------------
  // renderPage writes 24 row <div>s into the grid element. Each run of
  // same-colour cells is one <span class="r|g|y|m|c|w">; wide characters get
  // display:inline-block;width:2ch via .wd. Row 0 (header) and row 22 (status)
  // are generated by the viewer, not stored in page files.
  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderCells(cells) {
    let html = '';
    let i = 0;
    while (i < cells.length) {
      const colour = cells[i].colour;
      let inner = '';
      while (i < cells.length && cells[i].colour === colour) {
        const c = cells[i];
        inner += c.wide
          ? '<span class="wd">' + escapeHtml(c.ch) + '</span>'
          : escapeHtml(c.ch);
        i += 1;
      }
      html += '<span class="' + colour + '">' + inner + '</span>';
    }
    return html;
  }

  function renderPage(page, el) {
    const rows = [];
    // Row 0: header "P<number> GHOST TELETEXT".
    rows.push(renderCells(layoutRow('P' + page.number + ' GHOST TELETEXT')));
    // Row 1: title.
    rows.push(renderCells(layoutRow(page.title)));
    // Rows 2-21: up to 20 body rows; missing rows are blank.
    for (let i = 0; i < 20; i++) {
      rows.push(renderCells(layoutRow(page.rows[i] || '')));
    }
    // Row 22: status. "ON HOLD" for hold; otherwise "<source> <retrieved> <status>".
    rows.push(
      renderCells(
        layoutRow(
          page.status === 'hold'
            ? 'ON HOLD'
            : page.source + ' ' + page.retrieved + ' ' + page.status
        )
      )
    );
    // Row 23: colour keys from page.keys, joined as "NNN Label|NNN Label|...".
    rows.push(
      renderCells(
        layoutRow(
          page.keys.map(function (k) { return k.number + ' ' + k.label; }).join('|')
        )
      )
    );
    el.innerHTML = rows
      .map(function (content) { return '<div class="row">' + content + '</div>'; })
      .join('');
  }

  // Node tests import the pure functions and layoutRow/renderPage. No-op in the
  // inlined browser classic script, where `module` is undefined.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { cellWidth, rowWidth, parsePage, plainText, layoutRow, renderPage };
  }

  // --- Browser first-screen render (Requirement 4.8, 3.1) --------------------
  // Show page 100 from the inline <script type="text/plain" id="page-100">
  // element with no extra request: parse it and render the 40x24 grid.
  if (typeof document !== 'undefined') {
    (function showPage100() {
      const src = document.getElementById('page-100');
      const grid = document.getElementById('grid');
      if (!src || !grid) return;
      const text = src.textContent || '';
      try {
        renderPage(parsePage(text), grid);
      } catch (e) {
        grid.textContent = text; // fallback: should not happen for page 100
      }
    })();
  }

  // Expose the viewer API on the page for E2E tests and later tasks.
  if (typeof window !== 'undefined') {
    window.GhostTeletext = { parsePage, renderPage, layoutRow, plainText };
  }
})();
