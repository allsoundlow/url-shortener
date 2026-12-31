# Build context: the repo root, because the lockfile lives there.
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json server/
# The version comes from "packageManager" in package.json.
RUN npm install -g "$(node -p "require('./package.json').packageManager")"
RUN pnpm install --frozen-lockfile --prod --filter bitly-server

FROM node:26-alpine
WORKDIR /app/server
COPY --from=deps /app /app
COPY server/migrations migrations
COPY server/src src
USER node
# No pnpm here: it would sit between Docker and Node.js, and SIGTERM must reach Node.js.
CMD ["node", "src/server.ts"]
