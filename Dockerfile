FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# The official image gets its security fixes first: scripts/check.sh never takes this stage from the cache.
# It runs here without root and writes only in /tmp.
FROM nginx:1.30-alpine AS server
RUN apk upgrade --no-cache \
  && sed -i -e '/^user /d' -e 's|^pid .*|pid /tmp/nginx.pid;|' /etc/nginx/nginx.conf \
  && rm /usr/share/nginx/html/*
USER nginx
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO /dev/null http://127.0.0.1:8080/healthz || exit 1

# Fails if the server's programs, or what the page is made of, have a serious known hole that already has a fix.
FROM aquasec/trivy:0.77.0 AS scan
COPY --from=server / /image
COPY package.json package-lock.json /page/
RUN --mount=type=cache,target=/root/.cache/trivy \
  trivy rootfs --exit-code 1 --severity HIGH,CRITICAL --ignore-unfixed --scanners vuln /image \
  && trivy fs --exit-code 1 --severity HIGH,CRITICAL --ignore-unfixed --scanners vuln /page
