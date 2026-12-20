#!/bin/sh
# Publishes what is in GitHub's main, and only if every check passes: exactly the image that was checked.
# To go back: docker tag port-web:previous port-web && docker compose up -d --no-build --wait
set -eu
cd "$(dirname "$0")/.."

git fetch -q origin main
[ -z "$(git status --porcelain)" ] || { echo "There are uncommitted changes" >&2; exit 1; }
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || { echo "This is not GitHub's main" >&2; exit 1; }

npm run -s check:apps
scripts/check.sh
docker tag port-web:latest port-web:previous 2>/dev/null || true # the first time there is none
docker tag port-web:check port-web:latest
docker compose up -d --no-build --wait
