FROM node:24.23.0-trixie-slim@sha256:83079001d4ca6bf276035aa1c7b819b9542fc87a858a4fdc52ccc014bbf92143 AS build
ARG PNPM_VERSION=12.14.0
WORKDIR /repo
RUN npm install --global --no-fund --no-audit "pnpm@${PNPM_VERSION}"
COPY . .
RUN pnpm install --frozen-lockfile --prod --ignore-scripts --filter '@kronaut/docs...' \
 && pnpm --filter @kronaut/docs build

FROM scratch
COPY --from=build /repo/apps/docs/dist/site /
