# ── ClinicPro API — Production Image ─────────────────────────────────────────
FROM node:20-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /app
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY packages/shared/package.json packages/shared/
COPY packages/types/package.json packages/types/
COPY packages/config/package.json packages/config/
COPY packages/validation/package.json packages/validation/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --ignore-scripts || pnpm install --ignore-scripts

FROM deps AS build
WORKDIR /app
COPY packages/ packages/
COPY apps/api/ apps/api/
COPY prisma/ prisma/
COPY tsconfig.base.json ./
RUN pnpm --filter @clinicpro/shared build && \
    pnpm --filter @clinicpro/types build && \
    pnpm --filter @clinicpro/config build && \
    pnpm --filter @clinicpro/validation build
RUN pnpm --filter @clinicpro/api exec prisma generate --schema=../../prisma/schema.prisma || true
RUN pnpm --filter @clinicpro/api build

FROM node:20-alpine AS runner
RUN apk add --no-cache wget
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:4000/api/v1/health || exit 1
CMD ["node", "apps/api/dist/main.js"]
