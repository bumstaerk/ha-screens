# Build stage runs on the build machine's own architecture: the output is
# static files, so only the final nginx stage is per-platform.
FROM --platform=$BUILDPLATFORM docker.io/library/node:26.15.1-alpine AS build
WORKDIR /app
RUN npm install -g pnpm@12.9.1
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM docker.io/library/nginx:1.30.9-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 docker/40-ha-screens-config.sh /docker-entrypoint.d/
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
