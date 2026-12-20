#!/bin/sh
# Lint, types, unit tests, browsers and the final image, all in Docker. This replaces a hosted CI.
# To run it on another machine: DOCKER_HOST=ssh://my-server npm run check:docker
set -eu
cd "$(dirname "$0")/.."

docker build --progress=plain -f deploy/check.Dockerfile -t port-web-check .
docker build -t port-web .

name="port-web-check-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" --read-only --tmpfs /tmp --cap-drop ALL port-web >/dev/null

tries=0
until headers=$(docker exec "$name" wget -qSO /dev/null http://127.0.0.1:8080/ 2>&1); do
  tries=$((tries + 1))
  [ "$tries" -lt 10 ] || { echo "The image does not answer" >&2; docker logs "$name" >&2; exit 1; }
  sleep 1
done
echo "$headers" | grep -q "connect-src 'none'" || { echo "The image lost its security headers" >&2; exit 1; }
echo "All checks passed"
