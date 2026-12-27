#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
blood build splitbill --target wasm32-unknown-unknown --emit cdylib -o web/splitbill.wasm
