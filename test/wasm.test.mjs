// Checks the built module through the same loader the page uses. Run scripts/build.sh first.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { load } from '../web/splitbill.js';

const report = await load(await readFile(new URL('../web/splitbill.wasm', import.meta.url)));

test('splits an expense', () => {
  assert.deepEqual(report('Ann 30\nBob 10').ok.transfers, [{ from: 'Bob', to: 'Ann', cents: 1000 }]);
});

test('handles empty and non-ASCII input', () => {
  assert.equal(report('').ok.total, 0);
  assert.equal(report('Zoë 5 café for Bob').ok.people[0].name, 'Zoë');
});

test('grows the output buffer for a large result', () => {
  const text = Array.from({ length: 300 }, (_, i) => `p${i} ${i + 1}`).join('\n');
  assert.equal(report(text).ok.people.length, 300);
});

test('reports errors, including oversized input', () => {
  assert.equal(report('Ann').error.line, 1);
  assert.equal(report('x'.repeat(70_000)).error.reason, 'that is too much text');
});
