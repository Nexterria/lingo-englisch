# syntax=docker/dockerfile:1
# Lingo – Docker image for the Raspberry Pi (arm64) and any x86 PC.
#   app   : the web app (small, Next.js standalone output)
#   tools : database setup and content import (pnpm content:import, pnpm db:setup)

ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable

# ---- dependencies ------------------------------------------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack install && pnpm install --frozen-lockfile

# ---- tools: create tables, import and load content ---------------------------
FROM deps AS tools
COPY . .
CMD ["sh", "-c", "pnpm content:import || echo 'Import skipped'; pnpm db:setup"]

# ---- build -------------------------------------------------------------------
FROM deps AS build
# UI language is baked into the client code at build time: de or fa.
ARG NEXT_PUBLIC_UI_LANG=de
ENV NEXT_PUBLIC_UI_LANG=${NEXT_PUBLIC_UI_LANG}
COPY . .
# Fixed key = same Server Action IDs in every build. Without it, tabs that
# are still open after an update fail ("Failed to find Server Action").
ARG NEXT_SERVER_ACTIONS_ENCRYPTION_KEY=
RUN if [ -z "$NEXT_SERVER_ACTIONS_ENCRYPTION_KEY" ]; then unset NEXT_SERVER_ACTIONS_ENCRYPTION_KEY; fi; \
    pnpm build

# ---- app ---------------------------------------------------------------------
FROM node:${NODE_VERSION} AS app
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
