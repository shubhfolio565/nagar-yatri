#!/usr/bin/env bash
# Run from the repository root with committed source checked out.
set -eu
archive=${1:?Pass an absolute output .tar.gz path}
python3 scripts/check_timetable.py
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/dist/client" "$stage/dist/server" "$stage/.openai"
cp -R dist/. "$stage/dist/client/"
cp .openai/hosting.json "$stage/.openai/"
# The archive manifest lives at the root. Include its migration journal
# alongside it as well as in the packaged Worker build.
cp -R drizzle "$stage/"
cp -R .openai drizzle "$stage/dist/"
npm ci --prefix backend --ignore-scripts --no-audit --no-fund
npx --yes --package=esbuild@0.28.1 esbuild backend/site-worker.mjs --bundle --format=esm --platform=browser --outfile="$stage/dist/server/index.js"
tar -czf "$archive" -C "$stage" .openai drizzle dist
