#!/bin/sh
# Installs the Blood version this repo is written for. Needs curl, Clang 16+ and wasm-ld
# (Debian/Ubuntu packages: curl clang lld).
set -eu
ver=0.0.25
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
curl -fsSL "https://raw.githubusercontent.com/anomalyco/blood/v$ver/tools/install/install.sh" -o "$dir/install.sh"
sh "$dir/install.sh" --version "$ver"
