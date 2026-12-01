// scripts/fetch-kr-alert.mjs
// Downloads the national disaster SMS dataset (행정안전부_재난문자) from the
// Korean public data portal (data.go.kr) using the anonymous fileDownload.do path
// — no API key, no login required.
//
// Protocol (documented in docs/source-check.md §kr-alert):
//   GET /cmm/cmm/fileDownload.do?atchFileId=FILE_000000007723720&fileDetailSn=1
//       &dataNm=행정안전부_재난문자_20261014
//   Returns a UTF-8 CSV (with BOM) of ~62 000 rows.
//
// Missing-person exclusion (product rule §3):
//   Rows where `메시지 내용` contains '실종' or '실종자', or where
//   `재해구분 명` is '실종', are stripped before saving.
//   The exported pure function filterMissingPerson(csvText) can be unit-tested.
//
// Saves filtered CSV to data/raw/kr-alert/mois-disaster-sms-<YYYYMMDD>.csv.
// Prints excluded_rows in the OK line.
//
// Error handling: on any HTTP error or empty response, prints
//   kr-alert FAIL <reason>
// and returns null so the coordinator preserves the previous SOURCES.json entry.

import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_ID = 'kr-alert';
const BASE = 'https://www.data.go.kr';
const DETAIL_URL = `${BASE}/data/15170392/fileData.do`;
const DOWNLOAD_URL =
  `${BASE}/cmm/cmm/fileDownload.do` +
  `?atchFileId=FILE_000000007723720&fileDetailSn=1` +
  `&dataNm=%ED%96%89%EC%A0%95%EC%95%88%EC%A0%84%EB%B6%80_%EC%9E%AC%EB%82%9C%EB%AC%B8%EC%9E%90_20261014`;
const LICENCE = 'CC BY 4.0 (data.go.kr / MOIS)';
const RAW_DIR = path.join(ROOT, 'data', 'raw', 'kr-alert');

export { SOURCE_ID };

// Date string YYYYMMDD in UTC.
function dateStamp(d = new Date()) {
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}

// ── Pure function: exported for unit testing ───────────────────────────────
//
// filterMissingPerson(csvText)
//   Removes rows where the '메시지 내용' column contains '실종' or '실종자',
//   or where the '재해구분 명' column is exactly '실종'.
//   Handles RFC-4180 quoting (double-quoted fields, escaped "" inside).
//
// Returns { csv: string, excluded: number }
//   csv       - UTF-8 CSV text (header preserved, filtered rows only)
//   excluded  - number of rows removed

export function filterMissingPerson(csvText) {
  // Strip UTF-8 BOM if present.
  const text = csvText.startsWith('\uFEFF') ? csvText.slice(1) : csvText;

  const lines = splitCsvLines(text);
  if (lines.length === 0) return { csv: '', excluded: 0 };

  const header = lines[0];
  const cols = parseCsvRow(header);

  const msgIdx = cols.indexOf('메시지 내용');
  const hazardIdx = cols.indexOf('재해구분 명');

  let excluded = 0;
  const kept = [header];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue; // skip blank lines

    const cells = parseCsvRow(line);
    const msg = cells[msgIdx] ?? '';
    const hazard = cells[hazardIdx] ?? '';

    if (msg.includes('실종') || hazard === '실종') {
      excluded++;
    } else {
      kept.push(line);
    }
  }

  return { csv: kept.join('\n') + '\n', excluded };
}

// ── CSV helpers ───────────────────────────────────────────────────────────

// Split raw CSV text into logical lines, respecting quoted fields that may
// contain embedded newlines.
function splitCsvLines(text) {
  const lines = [];
  let buf = '';
  let inQuote = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      // Check for escaped double-quote ("").
      if (inQuote && text[i + 1] === '"') {
        buf += '""';
        i++; // skip next
      } else {
        inQuote = !inQuote;
        buf += ch;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuote) {
      // Handle \r\n as one line ending.
      if (ch === '\r' && text[i + 1] === '\n') i++;
      if (buf.length > 0 || lines.length > 0) lines.push(buf);
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.length > 0) lines.push(buf);

  return lines;
}

// Parse a single CSV row into an array of field values, unescaping "" → ".
function parseCsvRow(line) {
  const fields = [];
  let i = 0;
  while (i <= line.length) {
    if (i === line.length) {
      fields.push('');
      break;
    }
    if (line[i] === '"') {
      // Quoted field.
      let val = '';
      i++; // skip opening quote
      while (i < line.length) {
        if (line[i] === '"') {
          if (line[i + 1] === '"') {
            val += '"';
            i += 2;
          } else {
            i++; // skip closing quote
            break;
          }
        } else {
          val += line[i++];
        }
      }
      fields.push(val);
      // Skip separator.
      if (line[i] === ',') i++;
    } else {
      // Unquoted field: read until comma or end.
      const start = i;
      while (i < line.length && line[i] !== ',') i++;
      fields.push(line.slice(start, i));
      if (i < line.length) i++; // skip comma
    }
  }
  return fields;
}

// ── Default export: fetch and save ───────────────────────────────────────

export default async function fetchKrAlert() {
  // Visit the detail page first to pick up a session cookie (optional).
  let sessionCookie = '';
  try {
    const seed = await fetch(DETAIL_URL, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,*/*',
      },
    });
    const all = seed.headers.getSetCookie ? seed.headers.getSetCookie() : [];
    sessionCookie = all.map((c) => c.split(';')[0]).join('; ') || '';
  } catch {
    // Not fatal; continue without a cookie.
  }

  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    Accept: 'text/csv,application/octet-stream,*/*',
    Referer: DETAIL_URL,
  };
  if (sessionCookie) headers.Cookie = sessionCookie;

  // Download the CSV.
  let rawText;
  try {
    const r = await fetch(DOWNLOAD_URL, { headers });
    if (!r.ok) {
      console.log(`${SOURCE_ID} FAIL HTTP ${r.status}`);
      return null;
    }
    rawText = await r.text();
    if (!rawText || rawText.trim().length === 0) {
      console.log(`${SOURCE_ID} FAIL empty response`);
      return null;
    }
  } catch (err) {
    console.log(`${SOURCE_ID} FAIL ${err.message}`);
    return null;
  }

  // Apply missing-person exclusion filter.
  const { csv: filteredCsv, excluded } = filterMissingPerson(rawText);

  // Save filtered CSV.
  const stamp = dateStamp();
  const filename = `mois-disaster-sms-${stamp}.csv`;
  const csvBuf = Buffer.from(filteredCsv, 'utf8');

  await mkdir(RAW_DIR, { recursive: true });
  const dest = path.join(RAW_DIR, filename);
  await writeFile(dest, csvBuf);

  // Compute SHA-256 of saved file.
  const sha256 = createHash('sha256').update(csvBuf).digest('hex');
  const retrieved_at = new Date().toISOString();

  console.log(
    `${SOURCE_ID} OK ${csvBuf.length} bytes sha256=${sha256} excluded_rows=${excluded} (${filename})`
  );

  return {
    url: DOWNLOAD_URL,
    retrieved_at,
    sha256,
    licence: LICENCE,
    excluded_rows: excluded,
  };
}
