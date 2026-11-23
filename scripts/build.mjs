// scripts/build.mjs
// Ghost Teletext build — the only build entry point.
// Offline and deterministic: reads src/ + pages/ and writes dist/. Node standard library only.
import { rm, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const PAGES = path.join(ROOT, 'pages');
const DIST = path.join(ROOT, 'dist');

// Tokens the build replaces in src/index.html. Using a function replacement so
// inlined content is taken literally (no `$` interpolation).
const CSS_TOKEN = '/*__VIEWER_CSS__*/';
const JS_TOKEN = '/*__VIEWER_JS__*/';
const PAGE_TOKEN = '__PAGE_100__';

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

// Build dist/. Returns { pages, shellGz, maxPage }. Pure I/O, no network.
export async function build() {
  // 1. Clean and recreate dist.
  await rm(DIST, { recursive: true, force: true });
  await mkdir(path.join(DIST, 'p'), { recursive: true });

  // 2. Copy every page to dist/p/<lang>/ and measure UTF-8 byte sizes.
  const pages = await collectPages();
  let maxPage = 0;
  for (const p of pages) {
    const buf = await readFile(p.src);
    maxPage = Math.max(maxPage, buf.length);
    const destDir = path.join(DIST, 'p', p.lang);
    await mkdir(destDir, { recursive: true });
    await writeFile(path.join(destDir, p.name), buf);
  }

  // 3. Build the shell: inline CSS, JS and page 100 (default language en).
  let html = await readFile(path.join(SRC, 'index.html'), 'utf8');
  const css = await readFile(path.join(SRC, 'viewer.css'), 'utf8');
  const js = await readFile(path.join(SRC, 'viewer.js'), 'utf8');
  const page100 = await readFile(path.join(PAGES, 'en', '100.txt'), 'utf8');
  html = html
    .replace(CSS_TOKEN, () => css)
    .replace(JS_TOKEN, () => js)
    .replace(PAGE_TOKEN, () => page100);
  await writeFile(path.join(DIST, 'index.html'), html);

  // 4. Measure the gzipped shell.
  const shellGz = zlib.gzipSync(Buffer.from(html, 'utf8')).length;

  return { pages: pages.length, shellGz, maxPage };
}

// Format the contract success line (Requirement 2.5).
export function formatBuildOk({ pages, shellGz, maxPage }) {
  return `BUILD OK pages=${pages} shell_gz=${shellGz} max_page=${maxPage}`;
}

async function main() {
  const result = await build();
  process.stdout.write(formatBuildOk(result) + '\n');
}

const invokedDirectly = path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main().catch((err) => {
    console.error(err && err.stack ? err.stack : err);
    process.exit(1);
  });
}
