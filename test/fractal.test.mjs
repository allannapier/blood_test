// Checks the built module against the JavaScript version. Run scripts/build.sh first.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { load } from '../web/kernels.js';

const { js, blood, simd } = await load(await readFile(new URL('../web/fractal.wasm', import.meta.url)));
const view = { x0: -2.15, y0: -1.4, step: 2.8 / 202, width: 202, max: 200 };

test('Blood gives exactly the same picture as JavaScript', () => {
  assert.deepEqual(blood(view, 0, 202), js(view, 0, 202));
});

test('SIMD gives nearly the same picture', () => {
  const exact = js(view, 0, 202);
  const fast = simd(view, 0, 202);
  const close = fast.filter((n, i) => Math.abs(n - exact[i]) <= 2).length;
  assert.ok(close / exact.length > 0.98, `${close} of ${exact.length} pixels agree`);
});

test('strips join into the whole picture', () => {
  for (const kernel of [js, blood, simd]) {
    const whole = kernel(view, 0, 24);
    const joined = [...kernel(view, 0, 8), ...kernel(view, 8, 16)];
    assert.deepEqual(joined, [...whole]);
  }
});
