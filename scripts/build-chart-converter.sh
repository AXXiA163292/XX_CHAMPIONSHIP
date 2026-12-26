#!/usr/bin/env bash
set -euo pipefail
root="$(pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
git init -q "$tmp/rg"
git -C "$tmp/rg" fetch --depth=1 https://github.com/UntitledCharts/rg_converters.git 5296ff0255573d8684235a32af7d5338c75e2858
git -C "$tmp/rg" checkout -q FETCH_HEAD
cd "$tmp/rg"
mkdir -p "$root/public/chart-converter"
mapfile -t sources < <(find cpp/src -name '*.cpp' ! -path '*/bindings/*')
em++ -std=c++23 -O2 -fexceptions -DRG_STATIC -DRG_VERSION='"3.2.2"' -Icpp/include -Icapi/include "${sources[@]}" capi/src/rg_converters.cpp capi/src/score_json.cpp -sUSE_ZLIB=1 -sALLOW_MEMORY_GROWTH=1 -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web -sDISABLE_EXCEPTION_CATCHING=0 -sEXPORTED_FUNCTIONS='["_malloc","_free","_rg_load","_rg_export","_rg_detect","_rg_last_error","_rg_free","_rg_score_free","_rg_score_query","_rg_score_to_json"]' -sEXPORTED_RUNTIME_METHODS='["HEAPU8","UTF8ToString","stringToUTF8","lengthBytesUTF8","getValue"]' --no-entry -o "$root/public/chart-converter/rg.mjs"
cp LICENSE "$root/public/chart-converter/LICENSE"
