# blood_test

A trial of the Blood language: two packages (`fractal/`, `bill/`) compiled to WebAssembly for `web/`.
`web/kernels.js` has a JavaScript copy of the fractal loop; change it together with `fractal.blood`.

- Load the `blood` skill (`.claude/skills/blood/`) before touching `.blood` files. It was copied
  from Blood 0.0.25; refresh it and `scripts/setup.sh` together when upgrading.
- Set up: `sh scripts/setup.sh`, then `export PATH="$HOME/.blood/bin:$PATH"`.
- Test: `npm test`. Finish with `blood check && blood lint`.
