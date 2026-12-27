# blood_test

Split the bill: a small web app for trying out the [Blood](https://github.com/anomalyco/blood)
language (pre-alpha, 0.0.25). Type one expense per line and see who pays whom.

```
Ann 60 dinner
Bob 24.50 taxi
Cat 12 coffee for Ann, Cat
```

The logic is Blood ([`splitbill.blood`](splitbill.blood)) compiled to WebAssembly. The page is
plain HTML and JavaScript in [`web/`](web/).

```sh
sh scripts/setup.sh                 # installs Blood; needs curl, Clang 16+ and wasm-ld
export PATH="$HOME/.blood/bin:$PATH"
npm test                            # Blood tests, WebAssembly build, module tests
npm run serve                       # http://localhost:8000
```

What it tries out: typed errors, derived JSON, a property test with random expenses
([`splitbill_tests.blood`](splitbill_tests.blood)) and `@export` to WebAssembly.

Cloudflare Workers Builds deploys `web/` using [`wrangler.toml`](wrangler.toml); `scripts/build.sh`
installs Blood and Clang there first.
