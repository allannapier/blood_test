# blood_test

A trial of the [Blood](https://github.com/anomalyco/blood) language (pre-alpha, 0.0.25), compiled
to WebAssembly. Two pages:

- **Fractal** (`/`): the Mandelbrot set, drawn by JavaScript, Blood or Blood with SIMD, with the time
  for each frame and a benchmark button. Kernels: [`fractal/fractal.blood`](fractal/fractal.blood).
- **Split the bill** (`/bill`): type one expense per line and see who pays whom.
  Logic: [`bill/splitbill.blood`](bill/splitbill.blood).

The pages are plain HTML and JavaScript in [`web/`](web/).

```sh
sh scripts/setup.sh                 # installs Blood; needs curl, Clang 16+ and wasm-ld
export PATH="$HOME/.blood/bin:$PATH"
npm test                            # Blood tests, WebAssembly builds, module tests
npm run serve                       # http://localhost:8000
```

On the fractal, plain Blood runs about as fast as JavaScript; the gain comes from SIMD, which works
on 4 pixels at once in 32-bit floats. That costs precision: edge pixels differ slightly and the
picture turns blocky when zoomed far in.

Cloudflare Workers Builds deploys `web/` using [`wrangler.toml`](wrangler.toml); `scripts/build.sh`
installs Blood and Clang there first.
