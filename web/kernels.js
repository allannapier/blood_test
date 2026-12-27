// The three ways of computing the picture. Each returns Uint32Array(width * rows).

// The same arithmetic as `scalar` in fractal/fractal.blood.
export function js({ x0, y0, step, width, max }, row0, rows) {
  const out = new Uint32Array(width * rows);
  for (let r = 0; r < rows; r++) {
    const ci = y0 + (row0 + r) * step;
    for (let px = 0; px < width; px++) {
      const cr = x0 + px * step;
      let x = 0, y = 0, n = 0;
      while (n < max && x * x + y * y <= 4) {
        const t = x * x - y * y + cr;
        y = 2 * x * y + ci;
        x = t;
        n++;
      }
      out[r * width + px] = n;
    }
  }
  return out;
}

export async function load(bytes) {
  const { instance } = await WebAssembly.instantiate(bytes);
  const e = instance.exports;
  e.__wasm_call_ctors();

  const blood = (kernel) => ({ x0, y0, step, width, max }, row0, rows) => {
    const length = width * rows;
    const ptr = e.blood_alloc(length * 4, 16) >>> 0;
    if (!ptr) throw new Error('out of memory');
    kernel(x0, y0, step, width, row0, rows, max, ptr, length);
    // Copy out after the call: memory may have grown.
    const out = new Uint32Array(e.memory.buffer, ptr, length).slice();
    e.blood_free(ptr, length * 4);
    return out;
  };

  return { js, blood: blood(e.fractal_scalar), simd: blood(e.fractal_simd) };
}
