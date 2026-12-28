#!/usr/bin/env bash
set -euo pipefail

test -n "$RANKING_ADMIN_KEY"

response_file=$(mktemp)
trap 'rm -f "$response_file"' EXIT

FAILED=0
FAILED_PARTS=()

call_refresh() {
  local part="$1"
  local tier="${2:-}"
  local url="$WORKER_URL/refresh?part=$part"
  local label="$part${tier:+ $tier}"
  local response=""

  if [ -n "$tier" ]; then
    url="$url&tier=$tier"
  fi

  echo ""
  echo "========================================"
  echo "Refreshing $label"
  echo "========================================"

  if ! curl \
    --output "$response_file" \
    --fail-with-body \
    --silent \
    --show-error \
    --retry 3 \
    --retry-delay 10 \
    --max-time 120 \
    -H "Authorization: Bearer $RANKING_ADMIN_KEY" \
    "$url"; then

    cat "$response_file"
    echo "FAILED: $label"

    FAILED=1
    FAILED_PARTS+=("$label")
    return 0
  fi

  response=$(cat "$response_file")
  echo "$response"

  if ! printf '%s' "$response" | jq -e '.ok == true' >/dev/null; then
    echo "FAILED: $label"

    FAILED=1
    FAILED_PARTS+=("$label")
    return 0
  fi

  echo "SUCCESS: $label"
}

call_refresh custom

# Prepare includes Project SEKAI and Hololive Dreams metadata in R2.
if ! node scripts/prepare-ranked-metadata.mjs; then
  FAILED=1
  FAILED_PARTS+=("prepare")
else
  echo "SUCCESS: prepare"
fi
# Do not rebuild official tiers from a stale or missing snapshot.
if [[ ! " ${FAILED_PARTS[*]} " =~ " prepare " ]]; then
# Each official tier refresh includes both native game pools.
call_refresh official master
call_refresh official diamond
call_refresh official platinum
call_refresh official gold
call_refresh official silver
call_refresh official bronze
call_refresh official beginner
fi

call_refresh lobby

echo ""
echo "========================================"

if [ "$FAILED" -ne 0 ]; then
  echo "RANKED POOL REFRESH COMPLETED WITH ERRORS"
  echo ""

  for item in "${FAILED_PARTS[@]}"; do
    echo "- $item"
  done

  exit 1
fi

echo "ALL RANKED ASSETS REFRESHED SUCCESSFULLY"

