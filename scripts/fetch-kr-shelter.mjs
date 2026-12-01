// scripts/fetch-kr-shelter.mjs
// Downloads the national civil-defence shelter list (전국민방위대피시설) from the
// Korean public data portal (data.go.kr) using the anonymous portal-internal
// path: columList.json → standard.json (no API key, no login required).
//
// Protocol (documented in docs/source-check.md §kr-shelter):
//   1. GET /download/columList.json?pk=15021098&ext=CSV
//      Returns { columList, tableVO: { colNmList, svcTableNm }, totalCount }.
//   2. GET /download/standard.json?publicDataPk=15021098&totalCount=<n>
//               &svcTableNm=<name>&perPage=10000&page=1
//               &colNmList=COL1&colNmList=COL2&…  (repeated per column)
//      Returns a JSON array of row objects keyed by English column codes.
//      page=0 returns []; page=1 is the first data page.
//   3. Convert to UTF-8 CSV using the Korean column names (columNm) as the
//      header row, in the same order as columList.
//   4. Save to data/raw/kr-shelter/civil-defense-shelter-YYYYMMDD.csv.
//   5. Compute SHA-256 of the saved file and return provenance metadata.
//
// Error handling: on any HTTP error or empty response, prints
//   kr-shelter FAIL <reason>
// and returns null so the coordinator preserves the previous SOURCES.json entry.

import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_ID = 'kr-shelter';
const BASE = 'https://www.data.go.kr';
const DETAIL_URL = `${BASE}/data/15021098/standard.do`;
const COL_LIST_URL = `${BASE}/download/columList.json?pk=15021098&ext=CSV`;
const DATA_BASE_URL = `${BASE}/download/standard.json`;
const LICENCE = 'KOGL / no restriction (data.go.kr)';
const RAW_DIR = path.join(ROOT, 'data', 'raw', 'kr-shelter');

export { SOURCE_ID };

// Date string YYYYMMDD in UTC.
function dateStamp(d = new Date()) {
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}

// Shared browser-like headers for all requests to this portal.
const COMMON_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  Referer: DETAIL_URL,
};

// Extract the Set-Cookie session header from a Response so we can relay it.
function extractSessionCookie(res) {
  const all = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  return all.map((c) => c.split(';')[0]).join('; ') || '';
}

// Encode a CSV cell: wrap in double-quotes when the value contains a comma,
// newline, or double-quote. Double-quotes inside are escaped as "".
function csvCell(v) {
  const s = v == null ? '' : String(v);
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

// Convert an array of row objects + header metadata into UTF-8 CSV text.
// headerKr: Korean column names (file header row)
// headerEn: English column codes (object keys in each row)
function toCsv(headerKr, headerEn, rows) {
  const lines = [headerKr.map(csvCell).join(',')];
  for (const row of rows) {
    lines.push(headerEn.map((k) => csvCell(row[k])).join(','));
  }
  return lines.join('\n') + '\n';
}

export default async function fetchKrShelter() {
  // ── Step 1: visit the detail page to obtain a session cookie ──────────────
  let sessionCookie = '';
  try {
    const seed = await fetch(DETAIL_URL, { headers: COMMON_HEADERS });
    sessionCookie = extractSessionCookie(seed);
  } catch (err) {
    // Not fatal; we continue without a cookie.
  }

  const headers = { ...COMMON_HEADERS };
  if (sessionCookie) headers.Cookie = sessionCookie;

  // ── Step 2: fetch columList.json ──────────────────────────────────────────
  let colInfo;
  try {
    const r = await fetch(COL_LIST_URL, { headers });
    if (!r.ok) {
      console.log(`${SOURCE_ID} FAIL columList HTTP ${r.status}`);
      return null;
    }
    colInfo = await r.json();
  } catch (err) {
    console.log(`${SOURCE_ID} FAIL columList ${err.message}`);
    return null;
  }

  const { columList, tableVO, totalCount } = colInfo;
  if (!columList || !Array.isArray(columList) || !totalCount) {
    console.log(`${SOURCE_ID} FAIL columList unexpected shape`);
    return null;
  }

  const colNmList = tableVO?.colNmList ?? columList.map((c) => c.columCode);
  const svcTableNm = tableVO?.svcTableNm ?? '';
  const headerKr = columList.map((c) => c.columNm);
  const headerEn = columList.map((c) => c.columCode);

  // ── Step 3: build standard.json URL with repeated colNmList params ────────
  // jQuery's $.ajax({ traditional: true }) repeats array entries, e.g.
  // &colNmList=A&colNmList=B&… — we replicate that here via URLSearchParams.
  const params = new URLSearchParams();
  params.set('publicDataPk', '15021098');
  params.set('totalCount', String(totalCount));
  params.set('svcTableNm', svcTableNm);
  params.set('perPage', '10000');
  params.set('page', '1');
  for (const col of colNmList) params.append('colNmList', col);

  const dataUrl = `${DATA_BASE_URL}?${params.toString()}`;

  // ── Step 4: download the JSON data ───────────────────────────────────────
  let rows;
  try {
    const r = await fetch(dataUrl, { headers });
    if (!r.ok) {
      console.log(`${SOURCE_ID} FAIL data HTTP ${r.status}`);
      return null;
    }
    const text = await r.text();
    if (!text || text.trim().length === 0) {
      console.log(`${SOURCE_ID} FAIL data empty response`);
      return null;
    }
    rows = JSON.parse(text);
  } catch (err) {
    console.log(`${SOURCE_ID} FAIL data ${err.message}`);
    return null;
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    console.log(`${SOURCE_ID} FAIL data returned empty array`);
    return null;
  }

  // ── Step 5: convert to CSV and save ──────────────────────────────────────
  const csv = toCsv(headerKr, headerEn, rows);
  const csvBuf = Buffer.from(csv, 'utf8');
  const stamp = dateStamp();
  const filename = `civil-defense-shelter-${stamp}.csv`;

  await mkdir(RAW_DIR, { recursive: true });
  const dest = path.join(RAW_DIR, filename);
  await writeFile(dest, csvBuf);

  // ── Step 6: compute SHA-256 of saved file ────────────────────────────────
  const sha256 = createHash('sha256').update(csvBuf).digest('hex');
  const retrieved_at = new Date().toISOString();

  console.log(
    `${SOURCE_ID} OK ${csvBuf.length} bytes sha256=${sha256} (${rows.length} rows, ${filename})`
  );

  return {
    url: dataUrl,
    retrieved_at,
    sha256,
    licence: LICENCE,
  };
}
