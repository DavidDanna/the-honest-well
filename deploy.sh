#!/usr/bin/env bash
# Deploy thehonestwell.pages.dev: public website + private voice inbox (Pages Functions + KV).
# IMPORTANT: always deploy from here. Deploying only ../website (or /workspace/cf/site)
# without ./functions would remove the /record page and voice API.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SITE="$HERE/../website"
WR="${WRANGLER:-/workspace/cf/node_modules/.bin/wrangler}"
rm -rf "$HERE/public"
mkdir -p "$HERE/public"
cp -a "$SITE/." "$HERE/public/" && rm -f "$HERE/public/README.md"
mkdir -p "$HERE/public/assets/rec"
cp "$HERE/assets-extra/rec/"* "$HERE/public/assets/rec/"
cd "$HERE"
if [[ "${1:-}" == "--local" ]]; then
  exec "$WR" pages dev --port "${PORT:-8788}"
fi
"$WR" pages deploy --project-name thehonestwell --branch main --commit-dirty=true
