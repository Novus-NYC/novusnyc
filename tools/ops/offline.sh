#!/bin/sh
set -eu
export NEXT_TELEMETRY_DISABLED=1
export NOVUS_CACHE="$1"
export NEXT_FONT_GOOGLE_MOCKED_RESPONSES="$PWD/tools/ops/font-cache.cjs"
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:48321
export NEXT_PUBLIC_SUPABASE_ANON_KEY=fixture
export SUPABASE_SERVICE_ROLE_KEY=fixture
export NODE_OPTIONS="--require=$PWD/tools/ops/fixture.cjs"
npm run build
