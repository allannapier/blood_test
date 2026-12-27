const SIZE = 720; // the picture is SIZE x SIZE on every device, so times are comparable
const MAX = 1000;
const STRIP = 8; // rows per job; small strips keep every core busy
const HOME = { cx: -0.75, cy: 0, span: 2.8 };
const MODES = { js: 'JavaScript', blood: 'Blood', simd: 'Blood SIMD' };
const ZOOM = 3;

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
canvas.width = canvas.height = SIZE;
const ctx = canvas.getContext('2d');
const cores = navigator.hardwareConcurrency || 4;

let place = { ...HOME };
let mode = 'simd';
let busy = true;
let workers = [];

function ask(worker, message) {
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => (data.error ? reject(new Error(data.error)) : resolve(data));
    worker.onerror = (e) => reject(new Error(e.message || 'a background worker failed'));
    worker.postMessage(message);
  });
}

async function start() {
  const res = await fetch('./fractal.wasm');
  if (!res.ok) throw new Error(`fractal.wasm: HTTP ${res.status}`);
  const wasm = await res.arrayBuffer();
  workers = await Promise.all(Array.from({ length: cores }, async () => {
    const worker = new Worker('./worker.js', { type: 'module' });
    await ask(worker, { wasm });
    return worker;
  }));
}

/** Computes the current view and returns the iteration counts and how long that took. */
async function compute(kind) {
  const step = place.span / SIZE;
  const view = {
    x0: place.cx - (step * SIZE) / 2, y0: place.cy - (step * SIZE) / 2, step, width: SIZE, max: MAX,
  };
  const counts = new Uint32Array(SIZE * SIZE);
  const active = $('allCores').checked ? workers : workers.slice(0, 1);
  let next = 0;
  const began = performance.now();
  await Promise.all(active.map(async (worker) => {
    while (next < SIZE) {
      const row0 = next;
      const rows = Math.min(STRIP, SIZE - row0);
      next += rows;
      const strip = await ask(worker, { mode: kind, view, row0, rows });
      counts.set(strip.counts, row0 * SIZE);
    }
  }));
  return { counts, ms: performance.now() - began, used: active.length };
}

// One colour per iteration count; points that never escape are black.
const palette = new Uint32Array(MAX + 1);
for (let n = 0; n < MAX; n++) {
  const t = Math.log(n + 1) / Math.log(MAX);
  const wave = (shift) => Math.round(127.5 - 127.5 * Math.cos(2 * Math.PI * (3 * t + shift)));
  palette[n] = (255 << 24) | (wave(0.2) << 16) | (wave(0.1) << 8) | wave(0);
}
palette[MAX] = 255 << 24;

function draw(counts) {
  const image = ctx.createImageData(SIZE, SIZE);
  const pixels = new Uint32Array(image.data.buffer);
  for (let i = 0; i < counts.length; i++) pixels[i] = palette[counts[i]];
  ctx.putImageData(image, 0, 0);
}

const describe = (used) => `${used} ${used === 1 ? 'core' : 'cores'}`;
const format = (ms) => (ms < 10 ? ms.toFixed(1) : Math.round(ms).toString());

function setBusy(value) {
  busy = value;
  for (const el of document.querySelectorAll('button, input')) el.disabled = value;
}

/** Runs one piece of work with the controls locked, showing any failure. */
async function run(work) {
  if (busy) return;
  setBusy(true);
  $('error').textContent = '';
  try {
    await work();
  } catch (err) {
    $('error').textContent = err.message;
  }
  setBusy(false);
}

async function render() {
  $('status').textContent = 'Drawing…';
  const { counts, ms, used } = await compute(mode);
  draw(counts);
  const zoom = HOME.span / place.span;
  $('status').textContent = `${MODES[mode]} · ${format(ms)} ms · ${describe(used)} · ${
    zoom < 10 ? zoom.toFixed(0) : Math.round(zoom).toLocaleString('en')}× zoom`;
  $('warning').hidden = !(mode === 'simd' && zoom > 40000);
}

async function benchmark() {
  $('bench').hidden = false;
  $('results').replaceChildren();
  const times = {};
  let used;
  for (const [kind, name] of Object.entries(MODES)) {
    $('status').textContent = `Timing ${name}…`;
    await compute(kind); // warm-up: lets the browser optimise the code first
    let best = Infinity;
    for (let i = 0; i < 3; i++) {
      const result = await compute(kind);
      best = Math.min(best, result.ms);
      used = result.used;
    }
    times[kind] = best;
  }
  const slowest = Math.max(...Object.values(times));
  for (const [kind, name] of Object.entries(MODES)) {
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = name;
    const value = document.createElement('span');
    value.textContent = `${format(times[kind])} ms · ${(times.js / times[kind]).toFixed(1)}× JS`;
    const bar = document.createElement('i');
    bar.style.width = `${(100 * times[kind]) / slowest}%`;
    li.append(label, value, bar);
    $('results').append(li);
  }
  $('benchNote').textContent = `Best of 3 frames of this view on ${describe(used)}. Shorter is faster.`;
  await render();
}

function zoomTo(cx, cy, span) {
  // Past these limits there is nothing more to see.
  place = { cx, cy, span: Math.min(Math.max(span, 1e-12), 8) };
  $('bench').hidden = true; // the timings belonged to the old view
  return render();
}

canvas.addEventListener('click', (e) => run(() => {
  const box = canvas.getBoundingClientRect();
  const cx = place.cx + ((e.clientX - box.left) / box.width - 0.5) * place.span;
  const cy = place.cy + ((e.clientY - box.top) / box.height - 0.5) * place.span;
  return zoomTo(cx, cy, place.span / ZOOM);
}));
$('out').addEventListener('click', () => run(() => zoomTo(place.cx, place.cy, place.span * ZOOM)));
$('reset').addEventListener('click', () => run(() => zoomTo(HOME.cx, HOME.cy, HOME.span)));
$('run').addEventListener('click', () => run(benchmark));
$('allCores').addEventListener('change', () => run(render));
for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => run(() => {
    mode = button.dataset.mode;
    for (const other of document.querySelectorAll('[data-mode]')) {
      other.setAttribute('aria-pressed', String(other === button));
    }
    return render();
  }));
}

$('cores').textContent = cores;
start()
  .then(() => {
    busy = false;
    return run(render);
  })
  .catch((err) => { $('error').textContent = `Could not start: ${err.message}`; });
