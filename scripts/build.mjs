// scripts/build.mjs
// Ghost Teletext build — the only build entry point.
// Offline and deterministic: reads src/ + pages/ and writes dist/. Node standard library only.
import { rm, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
// Pure logic from the viewer, reused at build time so the parser and the build
// agree on what a valid page is (Requirement 1.6, 6.2). Loaded as CommonJS via
// src/package.json; Node's interop exposes the named exports.
import { parsePage, rowWidth } from '../src/viewer.js';

const ROOT = process.cwd();
// Env overrides exist for the unit tests, so they can run the build against
// fixture trees without touching the real pages/src/dist.
const SRC = process.env.GHOST_SRC_DIR || path.join(ROOT, 'src');
const PAGES = process.env.GHOST_PAGES_DIR || path.join(ROOT, 'pages');
const DIST = process.env.GHOST_DIST_DIR || path.join(ROOT, 'dist');

// Hard budgets (design.md §6.1). The build or tests fail when these are exceeded.
const MAX_PAGE_BYTES = 1024;
const MAX_ROW_CELLS = 40;
const MAX_SHELL_GZ = 8192;
const MAX_BUNDLE_BYTES = 102_400;
const FORBIDDEN_MARKER = '{b}'; // blue text: ~2.4:1 on black, forbidden as text

// Tokens the build replaces in src/index.html. Using a function replacement so
// inlined content is taken literally (no `$` interpolation).
const CSS_TOKEN = '/*__VIEWER_CSS__*/';
const JS_TOKEN = '/*__VIEWER_JS__*/';
const PAGE_TOKEN = '__PAGE_100__';
const BOOTSTRAP_TOKEN = '/*__BOOTSTRAP_JS__*/';

async function readDir(dir) {
  try {
    return await readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

// Collect pages/<lang>/NNN[.S].txt in a stable, language-then-name order.
async function collectPages() {
  const out = [];
  for (const entry of await readDir(PAGES)) {
    if (!entry.isDirectory()) continue;
    const lang = entry.name;
    for (const f of await readDir(path.join(PAGES, lang))) {
      if (f.isFile() && f.name.endsWith('.txt')) {
        out.push({ lang, name: f.name, src: path.join(PAGES, lang, f.name) });
      }
    }
  }
  out.sort((a, b) =>
    a.lang === b.lang ? a.name.localeCompare(b.name) : a.lang.localeCompare(b.lang)
  );
  return out;
}

// A stable, human-readable id for a page file in ERROR lines.
function pageId(p) {
  const rel = path.relative(ROOT, p);
  return rel || p;
}

// Split a page file into raw lines exactly as parsePage does, so the build's
// row checks stay in lockstep with the parser (same line ending handling and
// trailing-newline drop). Returns the surviving lines.
function pageLines(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

// Requirements 2.2 (row width) and 2.3 (forbidden {b} marker).
// Checks the displayed content rows — title, body and the colour-key row — and
// returns the first violation as an ERROR line, or null. Row numbers are 1-based
// line numbers in the file (meta = 1, title = 2, body = 3.., key = last).
// {VAL} is a 3-cell placeholder for setting pages; strip it and add 3 cells
// before the width check so it does not cause false budget failures (design.md).
function checkContentRows(text, file) {
  const lines = pageLines(text);
  if (lines.length < 3) return null; // parsePage already reported the structural error
  const rows = [];
  rows.push({ row: 2, line: lines[1] }); // title
  for (let i = 2; i < lines.length - 1; i++) rows.push({ row: i + 1, line: lines[i] }); // body
  rows.push({ row: lines.length, line: lines[lines.length - 1] }); // colour-key row
  for (const { row, line } of rows) {
    // Strip {VAL} and add its rendered width (3 cells) for budget purposes.
    const valCount = (line.match(/\{VAL\}/g) || []).length;
    const lineForWidth = line.replace(/\{VAL\}/g, '');
    const w = rowWidth(lineForWidth) + valCount * 3;
    if (w > MAX_ROW_CELLS) {
      return `ERROR ${file}:${row} row too wide: ${w} cells (max ${MAX_ROW_CELLS})`;
    }
    if (line.indexOf(FORBIDDEN_MARKER) !== -1) {
      return `ERROR ${file}:${row} blue marker ${FORBIDDEN_MARKER} forbidden`;
    }
  }
  return null;
}

// Validate every page (Requirement 2.1-2.3 plus structural Requirement 1).
// Returns { valid: [...], errors: [...] }.
async function validatePages(pages) {
  const valid = [];
  const errors = [];
  let maxPage = 0;
  for (const p of pages) {
    const buf = await readFile(p.src);
    const size = buf.length;
    maxPage = Math.max(maxPage, size);
    const file = pageId(p.src);

    // Requirement 2.1: whole file <= 1024 bytes UTF-8 (meta line included).
    if (size > MAX_PAGE_BYTES) {
      errors.push(`ERROR ${file}:0 page too large: ${size} bytes (max ${MAX_PAGE_BYTES})`);
      continue;
    }

    // Requirement 1: structural validation via the shared parser.
    const text = buf.toString('utf8');
    let parsed;
    try {
      parsed = parsePage(text);
    } catch (err) {
      errors.push(`ERROR ${file}:0 ${err.message}`);
      continue;
    }
    void parsed; // structural validity confirmed; row checks read the raw lines

    // Requirements 2.2 and 2.3: per-row width and the forbidden {b} marker.
    const rowErr = checkContentRows(text, file);
    if (rowErr) {
      errors.push(rowErr);
      continue;
    }

    valid.push({ lang: p.lang, name: p.name, buf });
  }
  return { valid, errors, maxPage };
}

// Strip `//` line comments from viewer.js before inlining (viewer.js contains
// no `//` inside string literals), then remove per-line indentation, to keep
// the gzip shell within budget. Both steps are pure text transforms, so the
// build stays deterministic.
function stripJsComments(js) {
  return js
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\n\s*\n/g, '\n')
    .replace(/^[ \t]+/gm, '');
}

// Minify the CSS before inlining: drop /* */ comments, collapse whitespace
// and remove spaces around punctuation. A pure text transform (deterministic).
function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

// Sort page files by page number then subpage number (deterministic order).
// File names are NNN.txt or NNN.S.txt.
function byPageOrder(a, b) {
  const parse = (name) => {
    const m = /^(\d+)(?:\.(\d+))?\.txt$/.exec(name);
    return m ? { num: Number(m[1]), sub: Number(m[2] || 1) } : { num: 0, sub: 0 };
  };
  const pa = parse(a.name);
  const pb = parse(b.name);
  return pa.num !== pb.num ? pa.num - pb.num : pa.sub - pb.sub;
}

// Requirement 2.6: bundle <= 102400 bytes UTF-8.
export function checkBundleBudget(bundle, label) {
  const bytes = Buffer.byteLength(bundle, 'utf8');
  if (bytes > MAX_BUNDLE_BYTES) {
    const name = label || 'bundle';
    console.error(`ERROR ${name}:0 bundle too large: ${bytes} bytes (max ${MAX_BUNDLE_BYTES})`);
    process.exit(1);
  }
  return bytes;
}

// Assemble dist/bundle.<lang>.txt from validated page files for one language.
// Returns the byte size of the written bundle.
async function buildBundle(lang, validPages) {
  const langPages = validPages.filter((p) => p.lang === lang).slice();
  langPages.sort(byPageOrder);
  const entries = [];
  for (const p of langPages) {
    entries.push(p.buf.toString('utf8').trimEnd());
  }
  const bundle = entries.join('\x1e');
  const bytes = checkBundleBudget(bundle, `dist/bundle.${lang}.txt`);
  await writeFile(path.join(DIST, `bundle.${lang}.txt`), bundle, 'utf8');
  return bytes;
}

async function buildShell() {
  let html = await readFile(path.join(SRC, 'index.html'), 'utf8');
  const css = minifyCss(await readFile(path.join(SRC, 'viewer.css'), 'utf8'));
  const js = stripJsComments(await readFile(path.join(SRC, 'viewer.js'), 'utf8'));
  const page100 = await readFile(path.join(PAGES, 'en', '100.txt'), 'utf8');

  // Requirement 1.1–1.5: strip the meta line and JSON-encode the body so the
  // viewer can render page 100 without any network request (window.__P100__).
  // The meta line is the first line; the body is everything after it.
  const page100Lines = page100.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const page100Body = page100Lines.slice(1).join('\n').replace(/\n+$/, '');

  // Build the bootstrap script: expose page-100 body and register the SW.
  // registerSW() is non-fatal (try/catch swallows failure) per Requirement 7.3.
  const bootstrapJs = [
    `window.__P100__=${JSON.stringify(page100Body)};`,
    `function registerSW(){`,
    `if('serviceWorker' in navigator)`,
    `try{navigator.serviceWorker.register('/sw.js',{scope:'/'});}catch(_){}`,
    `}`,
    `document.readyState==='loading'?`,
    `document.addEventListener('DOMContentLoaded',registerSW):registerSW();`,
  ].join('');

  return html
    .replace(CSS_TOKEN, () => css)
    .replace(BOOTSTRAP_TOKEN, () => bootstrapJs)
    .replace(JS_TOKEN, () => js)
    .replace(PAGE_TOKEN, () => page100);
}

// Build dist/. Returns { ok: true, pages, shellGz, maxPage } on success or
// { ok: false, errors: [...] } on any budget violation. Pure I/O, no network.
export async function build() {
  const pages = await collectPages();

  // 1. Validate every page before writing anything, so a failed build leaves
  //    the previous dist/ intact.
  const { valid, errors, maxPage } = await validatePages(pages);
  if (errors.length) return { ok: false, errors };

  // 2. Clean and recreate dist, then copy the validated pages.
  await rm(DIST, { recursive: true, force: true });
  await mkdir(path.join(DIST, 'p'), { recursive: true });
  for (const v of valid) {
    const destDir = path.join(DIST, 'p', v.lang);
    await mkdir(destDir, { recursive: true });
    await writeFile(path.join(destDir, v.name), v.buf);
  }

  // 3. Assemble language bundles (task 1). buildBundle enforces the 102400 byte
  //    budget and exits with code 1 if exceeded.
  const langs = [...new Set(valid.map((v) => v.lang))];
  const bundleSizes = {};
  for (const lang of langs) {
    bundleSizes[lang] = await buildBundle(lang, valid);
  }

  // 4. Copy src/sw.js to dist/sw.js unchanged (task 3).
  const swSrc = await readFile(path.join(SRC, 'sw.js'));
  await writeFile(path.join(DIST, 'sw.js'), swSrc);

  // 5. Build the shell: inline CSS, JS and page 100 (default language en).
  const html = await buildShell();

  // 6. Requirement 2.4: shell <= 8192 bytes gzip. Measure before writing so a
  //    too-large shell is never emitted.
  const shellGz = zlib.gzipSync(Buffer.from(html, 'utf8')).length;
  if (shellGz > MAX_SHELL_GZ) {
    return {
      ok: false,
      errors: [
        `ERROR dist/index.html:0 shell too large: ${shellGz} bytes gzip (max ${MAX_SHELL_GZ})`,
      ],
    };
  }
  await writeFile(path.join(DIST, 'index.html'), html);

  return { ok: true, pages: pages.length, shellGz, maxPage, bundleSizes };
}

// Format the contract success line (Requirement 2.5).
export function formatBuildOk({ pages, shellGz, maxPage, bundleSizes }) {
  let line = `BUILD OK pages=${pages} shell_gz=${shellGz} max_page=${maxPage}`;
  if (bundleSizes) {
    for (const [lang, bytes] of Object.entries(bundleSizes).sort()) {
      line += ` bundle_${lang}=${bytes}`;
    }
  }
  return line;
}

async function main() {
  const result = await build();
  if (result.ok) {
    process.stdout.write(formatBuildOk(result) + '\n');
  } else {
    for (const line of result.errors) process.stderr.write(line + '\n');
    process.exitCode = 1;
  }
}

const invokedDirectly = path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main().catch((err) => {
    console.error(err && err.stack ? err.stack : err);
    process.exit(1);
  });
}
