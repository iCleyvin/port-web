# Every check of the project, in containers: scripts/check.sh runs it on the machine DOCKER_HOST points to.
FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS quality
RUN apt-get update && apt-get install -y --no-install-recommends unzip && rm -rf /var/lib/apt/lists/*
COPY . .
RUN npm run lint && npm test && npm run build

FROM deps AS browsers
RUN npx playwright install --with-deps chromium firefox && rm -rf /var/lib/apt/lists/*
COPY . .
RUN npm run e2e

# Nothing to run: it only exists if both passed.
FROM scratch
COPY --from=quality /app/dist/index.html /quality
COPY --from=browsers /app/dist/index.html /browsers
