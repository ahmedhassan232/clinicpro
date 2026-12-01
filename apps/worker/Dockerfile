# ── ClinicPro Worker — Production Image (BullMQ background jobs) ─────────────
FROM node:20-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /app
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY packages/shared/package.json packages/shared/
COPY packages/types/package.json packages/types/
COPY packages/config/package.json packages/config/
COPY packages/validation/package.json packages/validation/
COPY apps/worker/package.json apps/worker/
RUN pnpm install --frozen-lockfile --ignore-scripts || pnpm install --ignore-scripts

FROM deps AS build
WORKDIR /app
COPY packages/ packages/
COPY apps/worker/ apps/worker/
COPY prisma/ prisma/
COPY tsconfig.base.json ./
RUN pnpm --filter @clinicpro/shared build && \
    pnpm --filter @clinicpro/config build
RUN pnpm --filter @clinicpro/worker exec prisma generate --schema=../../prisma/schema.prisma || true
RUN pnpm --filter @clinicpro/worker build

FROM node:20-alpine AS runner
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/worker/dist ./apps/worker/dist
COPY --from=build /app/apps/worker/node_modules ./apps/worker/node_modules
COPY --from=build /app/apps/worker/package.json ./apps/worker/package.json
COPY --from=build /app/apps/worker/scripts ./apps/worker/scripts
COPY --from=build /app/packages ./packages
COPY --from=build /app/prisma ./prisma
# The worker has no HTTP port; it is monitored through logs and queue metrics.
CMD ["node", "apps/worker/dist/main.js"]
