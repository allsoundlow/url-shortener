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

FROM nginx:1.31.11-alpine
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/client/dist /srv
