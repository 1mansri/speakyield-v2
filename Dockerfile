# syntax=docker/dockerfile:1
# Production image: Next.js standalone output, non-root, no secrets baked in (docs/02, D19).
# Environment variables are injected at run time (compose.yaml locally, Dokploy on the standby).

# Pinned by version and digest (docs/06: pinned base image). Update both together.
ARG NODE_IMAGE=node:24.22.3-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54

# --- dependencies ---------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS dependencies
WORKDIR /app
# The Inngest dev-server binary (a dev tool) is not needed to build or run the app.
ENV SKIP_POSTINSTALL=1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    corepack enable pnpm && pnpm install --frozen-lockfile

# --- build ----------------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
# Same as `pnpm build`; calling next directly avoids a second pnpm download in this stage.
RUN ./node_modules/.bin/next build

# --- runtime --------------------------------------------------------------------------------
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app/public ./public
RUN mkdir .next && chown node:node .next
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000
# Liveness of this process only: any HTTP answer counts, including 503 from /api/health when the
# database is unreachable. Restarting the app cannot fix the database, and the app already answers
# farmers with a Hindi "try again" message in that case; restart loops would only add errors.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(()=>process.exit(0)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
