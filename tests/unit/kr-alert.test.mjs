// tests/unit/kr-alert.test.mjs
// Unit tests for the missing-person exclusion filter in scripts/fetch-kr-alert.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterMissingPerson } from '../../scripts/fetch-kr-alert.mjs';

// ── Helpers ──────────────────────────────────────────────────────────────

// Build a minimal CSV with BOM from an array of row-arrays.
function makeCsv(rows, { bom = false } = {}) {
  const lines = rows.map((row) =>
    row
      .map((cell) => {
        const s = String(cell);
        // Quote cells that contain comma, newline, or double-quote.
        if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
          return '"' + s.replace(/"/g, '""') + '"';
        }
        return s;
      })
      .join(',')
  );
  return (bom ? '\uFEFF' : '') + lines.join('\n') + '\n';
}

const HEADER = [
  '일련번호',
  '재난문자생성일시',
  '메시지 내용',
  '메시지 구분 코드',
  '수신지역코드',
  '수신지역명',
  '긴급단계코드',
  '긴급단계 명',
  '재해구분코드',
  '재해구분 명',
];

// ── Tests ─────────────────────────────────────────────────────────────────

test('missing-person alerts are excluded', () => {
  // This inline CSV exercises every exclusion path:
  //   row A: 메시지 내용 contains 실종 → excluded
  //   row B: 메시지 내용 contains 실종자 → excluded
  //   row C: 재해구분 명 is exactly 실종 → excluded
  //   row D: quoted multi-line message with 실종 → excluded
  //   row E: quoted message with comma but no 실종 keywords → kept
  //   row F: normal flood alert → kept
  const csv = makeCsv([
    HEADER,
    // row A — 메시지 내용 contains 실종
    ['1', '2026-01-01 10:00:00', '실종 아동 수색 중입니다', 'WEA', '110000', '서울', '1', '긴급', '01', '실종'],
    // row B — 메시지 내용 contains 실종자
    ['2', '2026-01-01 10:01:00', '실종자를 찾고 있습니다', 'WEA', '110000', '서울', '2', '경계', '02', '기타'],
    // row C — 재해구분 명 is 실종 (message is unrelated)
    ['3', '2026-01-01 10:02:00', '안전 주의', 'WEA', '110000', '서울', '1', '긴급', '01', '실종'],
    // row D — quoted multi-line message containing 실종
    ['4', '2026-01-01 10:03:00', '어제\n실종된 아이를\n찾습니다', 'WEA', '110000', '서울', '2', '경계', '02', '기타'],
    // row E — quoted message with comma, NOT a missing-person alert → kept
    ['5', '2026-01-01 10:04:00', '호우 주의보: 서울, 경기 지역 주의', 'WEA', '110000', '서울', '2', '경계', '05', '호우'],
    // row F — normal alert, plain text → kept
    ['6', '2026-01-01 10:05:00', '산불 경보', 'WEA', '110000', '서울', '1', '긴급', '03', '산불'],
  ]);

  const { csv: filtered, excluded } = filterMissingPerson(csv);

  // Four rows must be excluded (A, B, C, D).
  assert.strictEqual(excluded, 4, `expected 4 excluded rows, got ${excluded}`);

  // Parse the returned CSV to check kept rows.
  const lines = filtered.split('\n').filter((l) => l.trim() !== '');
  // Header + 2 kept data rows = 3 lines.
  assert.strictEqual(lines.length, 3, `expected 3 lines (header + 2 kept), got ${lines.length}`);

  // The kept rows should be row E (serial 5) and row F (serial 6).
  assert.ok(lines[1].startsWith('5,'), `expected row E (serial 5), got: ${lines[1]}`);
  assert.ok(lines[2].startsWith('6,'), `expected row F (serial 6), got: ${lines[2]}`);
});

test('filterMissingPerson handles UTF-8 BOM', () => {
  const csv = makeCsv(
    [
      HEADER,
      ['1', '2026-01-01 10:00:00', '폭염 주의', 'WEA', '110000', '서울', '2', '경계', '04', '폭염'],
    ],
    { bom: true }
  );

  const { csv: filtered, excluded } = filterMissingPerson(csv);
  assert.strictEqual(excluded, 0);

  const lines = filtered.split('\n').filter((l) => l.trim() !== '');
  assert.strictEqual(lines.length, 2); // header + 1 data row

  // BOM must not appear in the output header.
  assert.ok(!lines[0].startsWith('\uFEFF'), 'BOM should be stripped from output');
});

test('filterMissingPerson keeps rows where 실종 appears in an unrelated column', () => {
  // '수신지역명' containing '실종' in its text should NOT trigger exclusion —
  // only '메시지 내용' and '재해구분 명' are checked.
  const csv = makeCsv([
    HEADER,
    // 수신지역명 = '실종동' (fictional place) — not a missing-person row
    ['1', '2026-01-01 10:00:00', '산불 경보', 'WEA', '110000', '실종동', '1', '긴급', '03', '산불'],
  ]);

  const { csv: filtered, excluded } = filterMissingPerson(csv);
  assert.strictEqual(excluded, 0, 'row with 실종 only in 수신지역명 should be kept');

  const lines = filtered.split('\n').filter((l) => l.trim() !== '');
  assert.strictEqual(lines.length, 2); // header + 1 kept row
});

test('filterMissingPerson returns empty csv with zero excluded on empty input', () => {
  const { csv, excluded } = filterMissingPerson('');
  assert.strictEqual(excluded, 0);
  assert.strictEqual(csv, '');
});

test('filterMissingPerson preserves quoted fields containing commas', () => {
  // A kept row whose 메시지 내용 is a quoted field with an embedded comma.
  const csv = makeCsv([
    HEADER,
    ['7', '2026-01-01 11:00:00', '서울, 경기 지역에 호우 주의보', 'WEA', '110000', '서울', '2', '경계', '05', '호우'],
  ]);

  const { csv: filtered, excluded } = filterMissingPerson(csv);
  assert.strictEqual(excluded, 0);

  const lines = filtered.split('\n').filter((l) => l.trim() !== '');
  assert.strictEqual(lines.length, 2);
  // The quoted field must be present in the output line unchanged.
  assert.ok(
    lines[1].includes('"서울, 경기 지역에 호우 주의보"'),
    `expected quoted field in output, got: ${lines[1]}`
  );
});
