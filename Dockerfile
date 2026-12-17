# syntax=docker/dockerfile:1
# AgentOffice image: the API/WebSocket server plus the built UI, run as a non-root user.
# Build: docker build -t agentoffice:local .    Run: docker compose up

# ---- 1. build: all dependencies, then the production UI bundle (web/dist) ----
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---- 2. deps: production dependencies only (no Vite, Vitest or TypeScript) ----
FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# ---- 3. runtime ----
FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    SERVER_PORT=8787 \
    BRAIN=simulated \
    AGENTOFFICE_STATE_DIR=/state \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
# Debian security updates, then Chromium and its system libraries for the agents' page camera
# (check_page / look_at_page). npm and corepack are removed afterwards: the app never needs them
# at run time, and the image scan flagged a vulnerable tar inside npm.
# /state holds runs, team memory and the agents' workspace; it is the only writable folder.
RUN apt-get update \
 && apt-get upgrade -y --no-install-recommends \
 && npx playwright install --with-deps --only-shell chromium \
 && rm -rf /var/lib/apt/lists/* /root/.npm /root/.cache \
    /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx \
    /usr/local/lib/node_modules/corepack /usr/local/bin/corepack \
 && mkdir -p /state && chown node:node /state
COPY package.json ./
COPY server ./server
COPY shared ./shared
COPY --from=build /app/web/dist ./web/dist
USER node
EXPOSE 8787
VOLUME ["/state"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8787/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]
CMD ["node", "--import", "tsx", "server/index.ts"]
