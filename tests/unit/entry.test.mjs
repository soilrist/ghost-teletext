// Entry state machine (Requirement 4.1-4.5). entryReducer is pure (no DOM), so
// it runs under node --test. State is {buf, page}; events are digit(d), back,
// timeout and goto(n). A three-digit entry emits navigate (the page number,
// with a leading 0 ignored so the result is always 100-999) and clears the
// buffer; every other event returns navigate null.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entryReducer } from '../../src/viewer.js';

const START = { buf: '', page: 100 };

// Apply a sequence of events from a starting state; returns the final
// {state, navigate} (navigate is from the last event only).
function run(events, start) {
  let st = start || START;
  let nav = null;
  for (const e of events) {
    const r = entryReducer(st, e);
    st = r.state;
    nav = r.navigate;
  }
  return { state: st, navigate: nav };
}

test('a leading 0 is ignored: the buffer stays empty with no navigate', () => {
  const r = entryReducer(START, { type: 'digit', d: '0' });
  assert.equal(r.state.buf, '');
  assert.equal(r.navigate, null);
});

test('three digits navigate to the page number and clear the buffer', () => {
  const r = run([{ type: 'digit', d: '8' }, { type: 'digit', d: '8' }, { type: 'digit', d: '8' }]);
  assert.equal(r.navigate, 888);
  assert.equal(r.state.buf, '');
});

test('back removes the last digit from the buffer', () => {
  const r = run([{ type: 'digit', d: '1' }, { type: 'digit', d: '2' }, { type: 'back' }]);
  assert.equal(r.state.buf, '1');
  assert.equal(r.navigate, null);
});

test('timeout clears the buffer', () => {
  const r = run([{ type: 'digit', d: '5' }, { type: 'timeout' }]);
  assert.equal(r.state.buf, '');
  assert.equal(r.navigate, null);
});

test('goto sets the page and does not navigate', () => {
  const r = entryReducer({ buf: '', page: 100 }, { type: 'goto', n: 200 });
  assert.equal(r.state.page, 200);
  assert.equal(r.state.buf, '');
  assert.equal(r.navigate, null);
});

test('a 0 after a non-zero digit is kept (only a leading 0 is ignored)', () => {
  const r = run([{ type: 'digit', d: '1' }, { type: 'digit', d: '0' }, { type: 'digit', d: '5' }]);
  assert.equal(r.navigate, 105);
  assert.equal(r.state.buf, '');
});
