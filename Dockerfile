# Build on the build machine's own architecture. better-sqlite3 ships compiled
# binaries for every platform in its package (glibc and musl, x64 and arm64),
# so the node_modules built here also run on the other architecture.
FROM --platform=$BUILDPLATFORM docker.io/library/node:26.15.1-alpine AS build
WORKDIR /app
RUN npm install -g pnpm@12.9.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && pnpm prune --prod

FROM docker.io/library/node:26.15.1-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080 \
    DATABASE_URL=file:/data/ha-screens.db
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-server ./dist-server
COPY --from=build /app/drizzle ./drizzle
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
CMD ["node", "dist-server/index.js"]
