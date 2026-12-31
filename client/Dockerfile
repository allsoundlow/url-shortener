# Build context: the repo root, because the lockfile lives there.
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY client/package.json client/
# The version comes from "packageManager" in package.json.
RUN npm install -g "$(node -p "require('./package.json').packageManager")"
RUN pnpm install --frozen-lockfile --filter bitly-client
COPY client client
RUN pnpm --filter bitly-client build

FROM caddy:2.11.9-alpine
COPY client/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/client/dist /srv
