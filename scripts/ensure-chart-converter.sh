#!/usr/bin/env bash
set -euo pipefail
if ! command -v em++ >/dev/null 2>&1; then
 sdk="${HOME}/.cache/xx-emsdk"
 mkdir -p "$(dirname "$sdk")"
 if [ ! -d "$sdk/.git" ]; then
  git clone --depth 1 --branch 4.0.23 https://github.com/emscripten-core/emsdk.git "$sdk"
 fi
 "$sdk/emsdk" install 4.0.23
 "$sdk/emsdk" activate 4.0.23
 source "$sdk/emsdk_env.sh"
fi
bash scripts/build-chart-converter.sh
