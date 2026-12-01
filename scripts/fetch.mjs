// scripts/fetch.mjs
// Coordinator for the fetch pipeline (data-snapshot task 1).
// Imports the default export of every scripts/fetch-*.mjs, runs them in
// parallel, prints one status line per source, and merges the results into
// data/SOURCES.json. A source that returns null (failure) leaves any
// existing SOURCES.json entry for that source unchanged (Requirement 2.5).
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES_JSON = path.join(ROOT, 'data', 'SOURCES.json');

// Discover scripts/fetch-*.mjs (excluding this coordinator itself).
async function findFetchScripts() {
  const dir = path.join(ROOT, 'scripts');
  const entries = await readdir(dir);
  return entries
    .filter((f) => /^fetch-.*\.mjs$/.test(f))
    .sort()
    .map((f) => path.join(dir, f));
}

// A fetch script prints its own status line. The coordinator only inspects
// the return value: null means "failed, keep the old entry".
async function main() {
  const scripts = await findFetchScripts();

  // Load existing sources so partial failures preserve previous entries.
  let existing = {};
  try {
    existing = JSON.parse(await readFile(SOURCES_JSON, 'utf8'));
  } catch {
    existing = {};
  }

  // Import and run every fetch script in parallel. Import failures count as
  // a failed source (Promise.allSettled), not a crash of the coordinator.
  const imports = await Promise.allSettled(
    scripts.map(async (file) => {
      const mod = await import(pathToFileURL(file).href);
      return { file, fn: mod.default, id: mod.SOURCE_ID ?? path.basename(file, '.mjs').replace(/^fetch-/, '') };
    })
  );

  const jobs = [];
  for (const r of imports) {
    if (r.status === 'rejected') {
      process.stderr.write(`FAIL import: ${r.reason?.message ?? r.reason}\n`);
      continue;
    }
    const { fn, id } = r.value;
    if (typeof fn !== 'function') continue;
    jobs.push(
      Promise.resolve()
        .then(fn)
        .then((meta) => ({ id, meta }))
        .catch((err) => {
          console.log(`${id} FAIL ${err?.message ?? err}`);
          return { id, meta: null };
        })
    );
  }

  const results = await Promise.allSettled(jobs);

  const sources = { ...existing };
  for (const r of results) {
    if (r.status === 'rejected') continue;
    const { id, meta } = r.value;
    if (meta) sources[id] = { ...meta, source_id: id };
  }

  await writeFile(SOURCES_JSON, JSON.stringify(sources, null, 2) + '\n', 'utf8');
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
