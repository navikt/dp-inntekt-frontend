# syntax=docker/dockerfile:1
FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:24-dev AS node
USER root
WORKDIR /app
COPY ./package.json ./pnpm-lock.yaml ./pnpm-workspace.yaml ./
RUN npm install --global pnpm@12.27.0 && \
    pnpm config set @navikt:registry=https://npm.pkg.github.com

# install all dependencies and build app
FROM node AS app-build
RUN --mount=type=secret,id=NODE_AUTH_TOKEN \
    --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm config set //npm.pkg.github.com/:_authToken=$(cat /run/secrets/NODE_AUTH_TOKEN) && \
    pnpm install --frozen-lockfile --ignore-scripts && \
    pnpm config delete //npm.pkg.github.com/:_authToken

COPY ./react-router.config.ts ./vite.config.ts ./
COPY ./public ./public/
COPY ./app ./app
RUN pnpm run build

# install production dependencies
FROM node AS app-dependencies
RUN --mount=type=secret,id=NODE_AUTH_TOKEN \
    --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm config set //npm.pkg.github.com/:_authToken=$(cat /run/secrets/NODE_AUTH_TOKEN) && \
    pnpm install --frozen-lockfile --ignore-scripts --prod && \
    pnpm config delete //npm.pkg.github.com/:_authToken

# export build to filesystem (GitHub)
FROM scratch AS build-export
COPY --from=app-build /app/build ./

# runtime
FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:24@sha256:ee95625296aa53d5594bd04f67c09d8e08a0945802296eb042726ffd889ab474 AS runtime
WORKDIR /app

ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}
ENV TZ="Europe/Oslo"
EXPOSE 3000

COPY ./public ./public/
COPY ./package.json ./package.json
COPY ./server.js ./server.js
COPY --from=app-build /app/build/ ./build/
COPY --from=app-dependencies /app/node_modules ./node_modules

CMD ["server.js", "./build/server/index.js"]
