#!/bin/sh
# Builds web/*.wasm, fetching whatever the machine lacks. Cloudflare's build image has
# neither Blood nor Clang.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"

if ! command -v clang >/dev/null || ! command -v wasm-ld >/dev/null; then
  if [ "$(id -u)" = 0 ]; then
    apt-get update -qq
    apt-get install -y -qq clang lld
  else
    # Without root: unpack the Ubuntu/Debian packages into a temporary directory.
    llvm=$(mktemp -d)
    mkdir -p "$llvm/lists/partial" "$llvm/cache/archives/partial" "$llvm/root"
    apt="apt-get -qq -o Dir::State::Lists=$llvm/lists -o Dir::Cache=$llvm/cache -o Debug::NoLocking=1"
    $apt update
    $apt install -y --download-only clang lld
    for deb in "$llvm"/cache/archives/*.deb; do dpkg-deb -x "$deb" "$llvm/root"; done
    bin=$(echo "$llvm"/root/usr/lib/llvm-*/bin)
    export PATH="$bin:$PATH"
    export LD_LIBRARY_PATH="$llvm/root/usr/lib/x86_64-linux-gnu:${bin%/bin}/lib"
  fi
fi

command -v blood >/dev/null || sh scripts/setup.sh
for pkg in splitbill fractal; do
  blood build "$pkg" --target wasm32-unknown-unknown --emit cdylib -o "web/$pkg.wasm"
done
