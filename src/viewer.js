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

  // --- Entry state machine (Requirement 4.1-4.5) -----------------------------
  // Pure: three-digit entry. State {buf, page}; events digit(d) | back |
  // timeout | goto(n). Returns {state, navigate}: navigate is the page number
  // once three digits are entered (a leading 0 is ignored, so the buffer is
  // always 100-999 when it fires) and the buffer is then cleared; otherwise
  // navigate is null. goto(n) sets the current page without touching the buffer.
  function entryReducer(state, event) {
    const buf = String((state && state.buf != null) ? state.buf : '');
    const page = (state && state.page != null) ? state.page : 0;
    if (!event || typeof event !== 'object') return { state: { buf, page }, navigate: null };
    if (event.type === 'digit') {
      const d = String(event.d);
      // A leading 0 is ignored: the buffer never starts with 0.
      if (buf.length === 0 && d === '0') return { state: { buf, page }, navigate: null };
      const next = buf + d;
      if (next.length >= 3) return { state: { buf: '', page }, navigate: Number(next) };
      return { state: { buf: next, page }, navigate: null };
    }
    if (event.type === 'back') return { state: { buf: buf.slice(0, -1), page }, navigate: null };
    if (event.type === 'timeout') return { state: { buf: '', page }, navigate: null };
    if (event.type === 'goto') return { state: { buf, page: event.n }, navigate: null };
    return { state: { buf, page }, navigate: null };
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

  // --- Status row text (offline-cache task 6) ----------------
  function statusText(page) {
    if (page.status === 'hold') return 'ON HOLD';
    return page._fallbackNotice || (page.source + ' ' + page.retrieved + ' ' + page.status);
  }

  // updateStatusRow: pure (offline-cache task 6).
  function updateStatusRow(text, fromCache) {
    var base = String(text).replace(/(\s*SAVED)+\s*$/, '').trimEnd();
    return fromCache && base ? base + ' SAVED' : base;
  }

  // {VAL} token: used in setting pages (901-904) to show the live value.
  // The token is replaced just before writing cells; it never reaches rowWidth
  // checks (the build strips it before budget checks, per design.md).
  // settingsArg is optional; when present and the page is a setting page,
  // each body row has {VAL} replaced with settingLabel(settingsArg, page.number).
  function renderPage(page, el, settingsArg) {
    // Resolve the live label for {VAL} substitution if needed.
    const liveVal = (settingsArg && isSettingPage(page.number))
      ? settingLabel(settingsArg, page.number)
      : null;

    // Replace {VAL} in a row string with the live value (or empty string if
    // settingsArg not provided). This prevents the literal token from appearing
    // in the rendered grid.
    function applyVal(row) {
      if (liveVal === null) return row.replace(/\{VAL\}/g, '');
      return row.replace(/\{VAL\}/g, liveVal);
    }

    const rows = [];
    // Row 0: header "P<number> GHOST TELETEXT".
    rows.push(renderCells(layoutRow('P' + page.number + ' GHOST TELETEXT')));
    // Row 1: title.
    rows.push(renderCells(layoutRow(applyVal(page.title))));
    // Rows 2-21: up to 20 body rows; missing rows are blank.
    // {VAL} in any body row is replaced with the current setting label.
    for (let i = 0; i < 20; i++) {
      rows.push(renderCells(layoutRow(applyVal(page.rows[i] || ''))));
    }
    // Row 22: status. "ON HOLD" for hold; fallback notice if set; otherwise "<source> <retrieved> <status>".
    rows.push(renderCells(layoutRow(statusText(page))));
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

  // --- Settings state (Requirement 6, design.md §Modules) -------------------
  // All pure: no DOM access. localStorage is accessed only by read/writeSettings.
  var SETTING_KEYS=['gt-large-text','gt-high-contrast','gt-language','gt-reduced-motion'];
  function settingKey(n){return SETTING_KEYS[n-901]||'';}
  function isSettingPage(n){return n>=901&&n<=904;}
  function readSettings(pfx){
    var s=null;try{s=typeof localStorage!=='undefined'?localStorage:null;}catch(_){}
    function g(k){try{return s?s.getItem(k):null;}catch(_){return null;}}
    var lt=g('gt-large-text'),hc=g('gt-high-contrast'),la=g('gt-language'),rm=g('gt-reduced-motion');
    return{largeText:lt!==null?lt==='1':false,highContrast:hc!==null?hc==='1':false,language:la==='ko'?'ko':'en',reducedMotion:rm!==null?rm==='1':pfx===true};
  }
  function writeSettings(s){
    try{if(typeof localStorage==='undefined')return;
    localStorage.setItem('gt-large-text',s.largeText?'1':'0');
    localStorage.setItem('gt-high-contrast',s.highContrast?'1':'0');
    localStorage.setItem('gt-language',s.language==='ko'?'ko':'en');
    localStorage.setItem('gt-reduced-motion',s.reducedMotion?'1':'0');}catch(_){}
  }
  function toggleSetting(s,n){
    var nx={largeText:s.largeText,highContrast:s.highContrast,language:s.language,reducedMotion:s.reducedMotion};
    if(n===901)nx.largeText=!s.largeText;
    else if(n===902)nx.highContrast=!s.highContrast;
    else if(n===903)nx.language=s.language==='ko'?'en':'ko';
    else if(n===904)nx.reducedMotion=!s.reducedMotion;
    return nx;
  }
  function settingLabel(s,n){
    if(n===901)return s.largeText?'ON':'OFF';
    if(n===902)return s.highContrast?'ON':'OFF';
    if(n===903)return s.language==='ko'?'KOREAN':'ENGLISH';
    if(n===904)return s.reducedMotion?'ON':'OFF';
    return'';
  }

  // --- Bundle parser (task: offline-cache, Requirement 2.3, 4.5) -----------
  // parseMeta: parse a GT1 meta line, returning {number, sub} or null.
  // Pure helper used by parseBundle; no DOM, no globals.
  function parseMeta(line) {
    if (typeof line !== 'string') return null;
    const parts = line.trim().split(/\s+/);
    if (parts.length !== 6 || parts[0] !== 'GT1') return null;
    const numStr = parts[1];
    const subTotalStr = parts[2];
    if (!/^\d+$/.test(numStr)) return null;
    const number = Number(numStr);
    if (number < 100 || number > 999) return null;
    const subMatch = /^(\d+)\/(\d+)$/.exec(subTotalStr);
    if (!subMatch) return null;
    const sub = Number(subMatch[1]);
    const total = Number(subMatch[2]);
    if (sub < 1 || total < 1 || sub > total) return null;
    return { number, sub, total };
  }

  // parseBundle: pure function (no DOM, no globals).
  // Splits the bundle text on \x1e (ASCII Record Separator), parses each
  // entry's meta line, and returns a Map<string, string> keyed by
  // "<lang>/<number>[.<sub>]" (sub suffix omitted when sub === 1).
  function parseBundle(text, lang) {
    const map = new Map();
    if (typeof text !== 'string' || !text) return map;
    for (const entry of text.split('\x1e')) {
      const trimmed = entry.trim();
      if (!trimmed) continue;
      const meta = parseMeta(trimmed.split('\n')[0]);
      if (!meta) continue;
      const key = lang + '/' + meta.number + (meta.sub > 1 ? '.' + meta.sub : '');
      map.set(key, trimmed);
    }
    return map;
  }

  // pageFromBundle: looks up lang/number[.sub] in a bundle map returned by
  // parseBundle. Returns the page text string or null.
  function pageFromBundle(bundleMap, lang, number, sub) {
    if (!bundleMap) return null;
    const key = lang + '/' + number + ((sub != null && sub > 1) ? '.' + sub : '');
    return bundleMap.get(key) ?? null;
  }

  // --- Per-language bundle store (offline-cache task 7) ---------------------
  // Pure: holds one parsed bundle per language together with its from-cache
  // flag. Both languages are kept for the whole session, so a language switch
  // (page 903 confirm) reuses a bundle loaded earlier instead of refetching
  // it. Languages are limited to en/ko (product scope).
  function createBundleStore() {
    return { en: null, ko: null };
  }
  function getBundleEntry(store, lang) {
    if (!store || (lang !== 'en' && lang !== 'ko')) return null;
    return store[lang] || null;
  }
  function hasBundle(store, lang) {
    const e = getBundleEntry(store, lang);
    return !!e && e.map instanceof Map;
  }
  function setBundle(store, lang, map, fromCache) {
    if (!store || (lang !== 'en' && lang !== 'ko')) return store;
    store[lang] = { map: map, fromCache: !!fromCache };
    return store;
  }

  // Node tests import the pure functions and layoutRow/renderPage. No-op in the
  // inlined browser classic script, where `module` is undefined.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { cellWidth, rowWidth, parsePage, plainText, layoutRow, entryReducer, renderPage, readSettings, writeSettings, toggleSetting, settingKey, isSettingPage, settingLabel, parseMeta, parseBundle, pageFromBundle, statusText, updateStatusRow, createBundleStore, getBundleEntry, hasBundle, setBundle };
  }

  // --- Browser app: routing and three-digit entry (Requirement 4) -----------
  // The build inlines this file as a classic script; this block runs only in
  // the browser (document is defined). First load shows page 100 from the
  // inline #page-100 element with no request, or routes to a #NNN deep link.
  if (typeof document !== 'undefined') {
    const grid = document.getElementById('grid');
    const page100Src = document.getElementById('page-100');
    const BUFFER_TIMEOUT_MS = 10000; // Requirement 4.4: 10s clears the buffer

    let appState = { buf: '', page: 100 };
    let bufferTimer = null;
    // Setting location.hash ourselves fires hashchange; this holds the page we
    // just routed to so the handler can skip the redundant re-route (and its
    // second fetch).
    let pendingHashNav = null;
    // The last successfully-rendered page; used for colour-key and prev/next nav.
    let currentPage = null;

    // --- Task 3: settings on startup (Requirement 1.6, 6.1-6.4) ------------
    // Read from matchMedia so applySettings has the correct initial value.
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let settings = readSettings(prefersReducedMotion);

    // Apply the four CSS classes to `rootEl` based on the settings object.
    // Runs immediately on startup and after every writeSettings (Task 3).
    function applySettings(s, rootEl) {
      rootEl.classList.toggle('large-text',    !!s.largeText);
      rootEl.classList.toggle('high-contrast', !!s.highContrast);
      rootEl.classList.toggle('lang-ko',       s.language === 'ko');
      rootEl.classList.toggle('reduced-motion', !!s.reducedMotion);
    }

    // Requirement 4.6: not-found shows "PAGE <n> NOT FOUND", offers page 100,
    // and keeps the previous page number in the header and in history
    // (appState.page is not changed here).
    function renderNotFound(n) {
      showingNotFound = true;
      const body = ['No page at this number.', 'Type 100 for the index.'];
      const rows = [];
      rows.push(renderCells(layoutRow(headerText(appState.page, appState.buf))));
      rows.push(renderCells(layoutRow('PAGE ' + n + ' NOT FOUND')));
      for (let i = 0; i < 20; i++) rows.push(renderCells(layoutRow(body[i] || '')));
      rows.push(renderCells(layoutRow('NOT FOUND')));
      rows.push(renderCells(layoutRow('100 Index|101 Help|110 Alert|190 Hold')));
      grid.innerHTML = rows
        .map(function (c) { return '<div class="row">' + c + '</div>'; })
        .join('');
    }

    function clearBufferTimer() {
      if (bufferTimer !== null) { clearTimeout(bufferTimer); bufferTimer = null; }
    }
    // (Re)start the 10s timeout after entry activity; no timer when empty.
    function resetBufferTimer() {
      clearBufferTimer();
      if (appState.buf.length > 0) {
        bufferTimer = setTimeout(function () { dispatch({ type: 'timeout' }); }, BUFFER_TIMEOUT_MS);
      }
    }

    // Run an entry event through the pure reducer and apply its side effects:
    // header repaint, buffer timeout, and navigation when three digits land.
    function dispatch(event) {
      const result = entryReducer(appState, event);
      appState = result.state;
      if (event.type === 'digit' || event.type === 'back') resetBufferTimer();
      else if (event.type === 'timeout') clearBufferTimer();
      renderHeader();
      if (result.navigate !== null) {
        clearBufferTimer();
        route(result.navigate);
      }
    }

    // Requirement 6.2: #sr live region for screen readers.
    const srEl = document.getElementById('sr');

    // Task 4: write a short phrase to #sr when a setting is toggled.
    // Called before renderPage so the screen reader announces the change first.
    function announceSettingChange(s, n) {
      if (!srEl) return;
      var names = { 901: 'Large text', 902: 'High contrast', 903: 'Language', 904: 'Reduced motion' };
      var label = settingLabel(s, n);
      srEl.textContent = (names[n] || 'Setting') + ': ' + label;
    }

    // Task 7: resolve the URL for page n / subpage sub in the given language.
    // Falls back to the other language when the preferred file is not found.
    function pageUrl(n, sub, lang) {
      var s = sub > 1 ? '.' + sub : '';
      return 'p/' + lang + '/' + n + s + '.txt';
    }

    // Task 7: fetch a page trying preferred language first; if 404, try the
    // other language. Returns { text, lang, fallback } where fallback is true
    // when the other language was used.
    async function fetchPageWithFallback(n, sub, lang) {
      var preferred = pageUrl(n, sub, lang);
      var res = await fetch(preferred);
      if (res.ok) return { text: await res.text(), lang: lang, fallback: false };
      var other = lang === 'ko' ? 'en' : 'ko';
      var fallbackUrl = pageUrl(n, sub, other);
      var res2 = await fetch(fallbackUrl);
      if (res2.ok) return { text: await res2.text(), lang: other, fallback: true, preferred: lang };
      throw new Error('HTTP ' + res.status);
    }

    // --- Bundle cache (offline-cache tasks 5 and 7) --------------------------
    // One parsed bundle per language, kept in a store for the whole session.
    // A language switch (page 903 confirm) calls loadBundle(newLang) before
    // routing, and a language loaded earlier is reused, never refetched.
    var bundleStore = createBundleStore();
    var showingNotFound = false;

    // --- Task 10: in-memory page cache (Requirements 7.1, 7.2) ---------------
    // Raw page text keyed by "<lang>/<number>[.<sub>]", filled whenever a page
    // is fetched successfully via fetchPageWithFallback. Used to serve a saved
    // copy when the network request fails with a TypeError (network error, not
    // HTTP 404).
    var pageTextCache = new Map();
    function pageCacheKey(lang, number, sub) {
      return lang + '/' + number + (sub > 1 ? '.' + sub : '');
    }

    // loadBundle: reuse the in-memory map when this language was already
    // loaded (task 7); otherwise check the Cache API first, fall back to the
    // network, parse and store per language.
    async function loadBundle(lang) {
      if (hasBundle(bundleStore, lang)) return;
      try {
        var url = '/bundle.' + lang + '.txt';
        var response = null;
        var fromCache = false;
        try {
          if ('caches' in window) {
            var c = await caches.open('gt-v1');
            var hit = await c.match(url);
            if (hit) { response = hit; fromCache = true; }
          }
        } catch (_) {}
        if (!response) response = await fetch(url);
        setBundle(bundleStore, lang, parseBundle(await response.text(), lang), fromCache);
        window.__GT_BUNDLE__ = true;
        window.__GT_BUNDLE_LANGS__ = window.__GT_BUNDLE_LANGS__ || {};
        window.__GT_BUNDLE_LANGS__[lang] = true;
        // Refresh the status row only when the page on screen is in the
        // language that was just loaded (so the SAVED flag matches the page).
        if (currentPage && !showingNotFound && settings.language === lang) {
          writeStatusRow(updateStatusRow(statusText(currentPage), fromCache));
        }
      } catch (_) {
        // Task 10: when the bundle cannot be fetched (network error), leave
        // the store empty; route() falls back to per-page fetches and the
        // saved-copy / retry states.
      }
    }

    // Task 6: write text to row 22 (the status row) of the grid.
    function writeStatusRow(text) {
      if (!text) return;
      var row = grid.children[22];
      if (row) row.innerHTML = renderCells(layoutRow(text));
    }

    // Task 8: format the current time as HH:MM or HH:MM:SS.
    function formatClock(showSeconds) {
      var now = new Date();
      var hh = String(now.getHours()).padStart(2, '0');
      var mm = String(now.getMinutes()).padStart(2, '0');
      if (!showSeconds) return hh + ':' + mm;
      var ss = String(now.getSeconds()).padStart(2, '0');
      return hh + ':' + mm + ':' + ss;
    }

    // Task 8: build the row-0 header text with the page number on the left
    // and the clock on the right, padded to 40 cells.
    function headerText(page, buf) {
      var left = buf.length > 0
        ? 'P' + buf + '_'.repeat(3 - buf.length) + ' GHOST TELETEXT'
        : 'P' + page + ' GHOST TELETEXT';
      var time = formatClock(!settings.reducedMotion);
      // Pad between left and time to fill 40 cells.
      var pad = Math.max(1, 40 - left.length - time.length);
      return left + ' '.repeat(pad) + time;
    }

    // Repaint only row 0 from the current state (Requirement 4.1).
    function renderHeader() {
      const row0 = grid.children[0];
      if (row0) row0.innerHTML = renderCells(layoutRow(headerText(appState.page, appState.buf)));
    }

    // Task 8: recurring clock tick. Checks reducedMotion on every tick so a
    // setting change takes effect without any manual reset.
    function tickClock() {
      renderHeader();
      var delay = settings.reducedMotion ? 60000 : 1000;
      setTimeout(tickClock, delay);
    }

    // Requirement 4.2, 4.7: load p/<lang>/<n>.txt and render it. A missing page
    // shows the not-found screen and leaves the current page unchanged.
    // Task 4: when navigating to a setting page that is already displayed,
    // toggle the setting before rendering (confirm-toggle flow, design.md §Confirm-toggle).
    // Task 7: uses settings.language for page URL; falls back to other language on 404.
    async function route(n) {
      try {
        // Confirm-toggle: second navigation to the same setting page toggles it.
        const isConfirm = isSettingPage(n) && currentPage !== null && currentPage.number === n;
        if (isConfirm) {
          settings = toggleSetting(settings, n);
          writeSettings(settings);
          applySettings(settings, document.documentElement);
          announceSettingChange(settings, n);
          // Task 7: on language toggle (page 903), load the new language bundle
          // before routing so the page is served from the in-memory bundle
          // (and the SAVED indicator is correct on the first render).
          if (n === 903) {
            await loadBundle(settings.language);
            var reloadTarget = currentPage ? currentPage.number : 100;
            // Setting page 903 itself should also reload in the new language.
            // We continue below to fetch page 903 in the new language.
          }
        }
        // Task 5 / 7: serve from the in-memory bundle when present (0 requests).
        var sub = 1;
        var langEntry = getBundleEntry(bundleStore, settings.language);
        var bText = langEntry ? pageFromBundle(langEntry.map, settings.language, n, sub) : null;
        var fromCache = bText !== null && (langEntry ? langEntry.fromCache : false);
        var fetched;
        if (bText !== null) {
          fetched = { text: bText, lang: settings.language, fallback: false };
        } else {
          fetched = await fetchPageWithFallback(n, sub, settings.language);
        }
        var text = fetched.text;
        // Task 10: store raw text in page cache for offline fallback.
        pageTextCache.set(pageCacheKey(fetched.lang, n, sub), text);
        var page = parsePage(text);
        if (fetched.fallback) {
          page = Object.assign({}, page, { _fallbackNotice: fetched.preferred === 'ko' ? 'EN ONLY' : 'KO ONLY' });
        }
        renderPage(page, grid, settings);
        // Task 6: refresh row 22 with the cache indicator.
        showingNotFound = false;
        writeStatusRow(updateStatusRow(statusText(page), fromCache));
        if (!isConfirm && srEl) {
          if (isSettingPage(n)) {
            const v = settingLabel(settings, n);
            const p2 = Object.assign({}, page, {
              title: String(page.title).replace(/\{VAL\}/g, v),
              rows: page.rows.map(function (r) { return String(r).replace(/\{VAL\}/g, v); }),
            });
            srEl.textContent = plainText(p2);
          } else {
            srEl.textContent = plainText(page);
          }
        }
        appState = entryReducer(appState, { type: 'goto', n }).state;
        renderHeader();
        updateColourKeys(page.keys);
        currentPage = page;
        updateHash(n);
      } catch (e) {
        // Task 10: distinguish network errors (TypeError from fetch) from
        // HTTP 404s (the Error thrown by fetchPageWithFallback with 'HTTP').
        var isNetworkError = e instanceof TypeError;
        if (isNetworkError) {
          var sub2 = 1;
          var cacheKey = pageCacheKey(settings.language, n, sub2);
          // Also try the fallback language if preferred lang text isn't cached.
          var cachedText = pageTextCache.get(cacheKey);
          if (!cachedText) {
            var other2 = settings.language === 'ko' ? 'en' : 'ko';
            cachedText = pageTextCache.get(pageCacheKey(other2, n, sub2));
          }
          if (cachedText) {
            // Show the saved copy with a NO SIGNAL notice in row 22.
            try {
              var cachedPage = parsePage(cachedText);
              renderPage(cachedPage, grid, settings);
              showingNotFound = false;
              writeStatusRow('NO SIGNAL - showing saved copy');
              appState = entryReducer(appState, { type: 'goto', n }).state;
              renderHeader();
              updateColourKeys(cachedPage.keys);
              currentPage = cachedPage;
              updateHash(n);
              if (srEl) srEl.textContent = plainText(cachedPage);
            } catch (_) {
              renderNotFound(n);
            }
          } else {
            // No saved copy: show a retry message, keep appState.page unchanged.
            showingNotFound = true;
            var rows = [];
            rows.push(renderCells(layoutRow(headerText(appState.page, appState.buf))));
            rows.push(renderCells(layoutRow('NO SIGNAL')));
            var retryBody = 'Could not load page ' + n + '. Type the number again to retry.';
            for (var ri = 0; ri < 20; ri++) {
              rows.push(renderCells(layoutRow(ri === 0 ? retryBody : '')));
            }
            rows.push(renderCells(layoutRow('NO SIGNAL')));
            rows.push(renderCells(layoutRow('100 Index|101 Help|110 Alert|190 Hold')));
            grid.innerHTML = rows
              .map(function (c) { return '<div class="row">' + c + '</div>'; })
              .join('');
          }
        } else {
          renderNotFound(n);
        }
      }
    }

    // Update the hash for a navigation; guarded so our own change does not
    // trigger a second route (Requirement 4.7).
    function updateHash(n) {
      const target = '#' + n;
      if (location.hash !== target) {
        pendingHashNav = n;
        location.hash = target;
      }
    }

    function parseHash(hash) {
      const m = /^#(\d{3})$/.exec(hash || '');
      return m ? Number(m[1]) : null;
    }

    function onHashChange() {
      const n = parseHash(location.hash);
      if (n === null) return;
      if (pendingHashNav !== null && pendingHashNav === n) { pendingHashNav = null; return; }
      pendingHashNav = null;
      route(n);
    }

    // Requirement 5.3, 5.4: update on-screen colour key buttons with page number
    // and label from row 23 of the current page.
    // key order: red(0), green(1), yellow(2), cyan(3).
    function updateColourKeys(keys) {
      var colours = ['r', 'g', 'y', 'c'];
      for (var i = 0; i < colours.length; i++) {
        var btn = document.getElementById('kp-' + colours[i]);
        if (!btn) continue;
        var k = keys && keys[i];
        if (k) {
          btn.dataset.page = k.number;
          btn.setAttribute('aria-label', colours[i].toUpperCase() + ': ' + k.number + ' ' + k.label);
          // Show page number and label text inside the button.
          btn.innerHTML =
            '<span class="kp-colour-label">' +
            escapeHtml(String(k.number)) + '\n' + escapeHtml(k.label) +
            '</span>';
        }
      }
    }

    // Requirement 5.3: navigate to the page assigned to colour key index i.
    function navigateColourKey(i) {
      if (!currentPage || !currentPage.keys) return;
      var k = currentPage.keys[i];
      if (k) route(k.number);
    }

    // Requirement 5.1: next subpage or next page number.
    function navigateNext() {
      var n = appState.page;
      var total = currentPage ? currentPage.total : 1;
      var sub = currentPage ? currentPage.sub : 1;
      if (sub < total) {
        // Next subpage of the same page number.
        route(n);
      } else {
        // Next page number after current.
        route(n < 999 ? n + 1 : 100);
      }
    }

    // Requirement 5.2: previous subpage or previous page number.
    function navigatePrev() {
      var n = appState.page;
      var sub = currentPage ? currentPage.sub : 1;
      if (sub > 1) {
        // Previous subpage of the same page number.
        route(n);
      } else {
        // Previous page number before current.
        route(n > 100 ? n - 1 : 999);
      }
    }

    // Requirement 4.1, 4.5: digits append to the buffer; Backspace undoes one.
    // Requirement 5.3: R/G/Y/C navigate to their colour-key page.
    // Requirement 5.1, 5.2: ArrowRight = next, ArrowLeft = previous.
    function onKeyDown(e) {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        dispatch({ type: 'digit', d: e.key });
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        dispatch({ type: 'back' });
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        navigateColourKey(0);
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        navigateColourKey(1);
      } else if (e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        navigateColourKey(2);
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        navigateColourKey(3);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigatePrev();
      }
    }

    // Requirement 4.8: no hash -> page 100 from inline content, no request.
    // Requirement 4.7: #NNN on load -> route to that page.
    function init() {
      // Task 3: apply settings to <html> before anything is rendered.
      applySettings(settings, document.documentElement);

      window.addEventListener('hashchange', onHashChange);
      document.addEventListener('keydown', onKeyDown);

      // Task 8: start the clock loop; it re-reads settings.reducedMotion on
      // each tick, so toggling reduced-motion takes effect automatically.
      tickClock();

      // Wire up keypad digit buttons (Requirement 5.1-5.5).
      document.querySelectorAll('.kp-btn[data-digit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          dispatch({ type: 'digit', d: btn.dataset.digit });
        });
      });
      var prevBtn = document.getElementById('kp-prev');
      if (prevBtn) prevBtn.addEventListener('click', navigatePrev);
      var nextBtn = document.getElementById('kp-next');
      if (nextBtn) nextBtn.addEventListener('click', navigateNext);
      var clearBtn = document.getElementById('kp-clear');
      if (clearBtn) clearBtn.addEventListener('click', function () { dispatch({ type: 'back' }); });

      // Wire up colour key buttons; they will also be updated after each navigation.
      document.querySelectorAll('.kp-colour').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var colours = { r: 0, g: 1, y: 2, c: 3 };
          var idx = colours[btn.dataset.colour];
          if (idx !== undefined) navigateColourKey(idx);
        });
      });

      const n = parseHash(location.hash);
      if (n !== null) {
        route(n);
      } else if (page100Src) {
        try {
          var p = parsePage(page100Src.textContent || '');
          renderPage(p, grid, settings);
          if (srEl) srEl.textContent = plainText(p);
          currentPage = p;
          appState = entryReducer(appState, { type: 'goto', n: p.number }).state;
          updateColourKeys(p.keys);
        } catch (e) {
          grid.textContent = page100Src.textContent || '';
        }
        renderHeader();
      }

      // Task 5: load the bundle for the current language after the first
      // screen is rendered. Async and non-blocking; page 100 is already on
      // screen. Later navigations read pages from the in-memory bundle.
      loadBundle(settings.language);
    }

    if (grid) init();
  }

  // Expose the viewer API on the page for E2E tests and later tasks.
  if (typeof window !== 'undefined') {
    window.GhostTeletext = { parsePage, renderPage, layoutRow, plainText, entryReducer, readSettings, writeSettings, toggleSetting, settingKey, isSettingPage, settingLabel, parseMeta, parseBundle, pageFromBundle, statusText, updateStatusRow, createBundleStore, getBundleEntry, hasBundle, setBundle };
  }
})();
