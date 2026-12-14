#!/bin/sh
# Run from a dedicated checkout. Never use the live project environment.
set -eu
cd "$(dirname "$0")/../.."
for file in .env .env.local .env.production .env.production.local .env.development .env.development.local; do
  if [ -e "$file" ]; then
    echo "Use a clean worktree without environment files." >&2
    exit 1
  fi
done
cache=$(cd "${1:?Supply a separate Next dev cache directory}" && pwd -P)
if [ "$cache" = "$(pwd -P)/.next" ] || [ ! -r "$cache/static/css/app/layout.css" ]; then
  echo "Expected a separate dev cache with app/layout.css." >&2
  exit 1
fi
isolated() {
  env -i PATH="$PATH" HOME="$HOME" NEXT_TELEMETRY_DISABLED=1 "$@"
}
isolated node tools/ops/test.cjs
isolated npm run lint
isolated sh tools/ops/offline.sh "$cache"
isolated ./node_modules/.bin/tsc --noEmit
isolated node tools/ops/screens.cjs
