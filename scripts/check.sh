#!/bin/sh
# Lint, types, unit tests, browsers, known vulnerabilities and the final image, all in Docker. This replaces a hosted CI.
# To run it on another machine: DOCKER_HOST=ssh://my-server npm run check:docker
#
# It runs the code of the branch, with your account and your Docker: never on a pull request you have not read whole.
set -eu
cd "$(dirname "$0")/.."

image=port-web:check # never the tag that is published

docker build --pull -f deploy/check.Dockerfile -t port-web-check . &
tests=$!
docker build --pull --no-cache-filter server --target server -t "$image" . || { wait "$tests" || true; exit 1; }
wait "$tests"
docker build --no-cache-filter scan --target scan .

name="port-web-check-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" --read-only --tmpfs /tmp --cap-drop ALL --network none "$image" >/dev/null

ask() { docker exec "$name" curl -sSi "http://127.0.0.1:8080$1"; }
fail() { echo "$1" >&2; docker logs "$name" >&2; exit 1; }

tries=0
until home=$(ask /); do
  tries=$((tries + 1))
  [ "$tries" -lt 10 ] || fail "The image does not answer"
  sleep 1
done
missing=$(ask /nothing-here)
echo "$missing" | grep -q "^HTTP/1.1 404" || fail "A wrong address does not answer with an error"
for answer in "$home" "$missing"; do
  echo "$answer" | grep -q "connect-src 'none'" || fail "The image lost its security headers"
done
echo "$missing" | grep -qi "cache-control: no-store" || fail "Errors could be kept by the browser"
echo "All checks passed"
