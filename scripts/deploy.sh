#!/bin/sh
# Publishes what is in GitHub's main, and only if every check passes.
set -eu
cd "$(dirname "$0")/.."

git fetch -q origin main
[ -z "$(git status --porcelain)" ] || { echo "There are uncommitted changes" >&2; exit 1; }
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || { echo "This is not GitHub's main" >&2; exit 1; }

scripts/check.sh
docker compose up -d --wait
