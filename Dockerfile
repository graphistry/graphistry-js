ARG NODE_IMAGE=node:22-bookworm-slim
FROM ${NODE_IMAGE} as base
WORKDIR /opt/graphistry-js

# Keep the npm CLI identical in the image, CI, and generated lockfiles.
RUN npm install --global npm@11.6.2 \
    && test "$(npm --version)" = "11.6.2"

RUN --mount=target=/var/lib/apt/lists,type=cache,sharing=locked \
    --mount=target=/var/cache/apt,type=cache,sharing=locked \
    rm -f /etc/apt/apt.conf.d/docker-clean \
    && apt-get update \
    && apt-get install -y jq \
    && jq --version

COPY package.json package-lock.json ./
COPY projects/js-upload-api/package.json /opt/graphistry-js/projects/js-upload-api/package.json
COPY projects/client-api/package.json /opt/graphistry-js/projects/client-api/package.json
COPY projects/client-api-react/package.json /opt/graphistry-js/projects/client-api-react/package.json
COPY projects/node-api/package.json /opt/graphistry-js/projects/node-api/package.json
RUN --mount=type=cache,target=/usr/src/app/.npm \
    npm set cache /usr/src/app/.npm \
    && echo "=== Installing root workspace dependencies ===" \
    && npm ci

# Shared src
COPY \
    projects/js-upload-api/package.template.json \
    projects/js-upload-api/tsconfig.json \
    projects/js-upload-api/tsconfig.cjs.json \
    /opt/graphistry-js/projects/js-upload-api/
COPY \
    projects/js-upload-api/src \
    /opt/graphistry-js/projects/js-upload-api/src
RUN \
    echo "=== Building shared dep @graphistry/js-upload-api ===" \
    && cd /opt/graphistry-js/projects/js-upload-api \
    && npm run build

# #############################################################################

FROM base as base_js
WORKDIR /opt/graphistry-js
COPY projects/client-api /opt/graphistry-js/projects/client-api
RUN echo "=== Building client-api ===" \
    && npm --prefix projects/client-api run build

# #############################################################################

FROM base_js as base_react
WORKDIR /opt/graphistry-js
COPY projects/client-api-react /opt/graphistry-js/projects/client-api-react
RUN echo "=== Building client-api-react ===" \
    && npm --prefix projects/client-api-react run lint \
    && npm --prefix projects/client-api-react run build

# #############################################################################

FROM base as base_node
WORKDIR /opt/graphistry-js
COPY projects/node-api/src /opt/graphistry-js/projects/node-api/src
COPY \
    projects/node-api/.eslintignore \
    projects/node-api/.eslintrc.cjs \
    projects/node-api/package.template.json \
    projects/node-api/tsconfig.json \
    projects/node-api/tsconfig.cjs.json \
    /opt/graphistry-js/projects/node-api/
COPY projects/node-api/scripts/postbuild-cjs.mjs /opt/graphistry-js/projects/node-api/scripts/postbuild-cjs.mjs
RUN echo "=== Building node-api ===" \
    && npm --prefix projects/node-api run build

# #############################################################################

FROM base
WORKDIR /opt/graphistry-js

COPY \
    projects/js-upload-api/.eslintignore \
    projects/js-upload-api/.eslintrc.cjs \
    /opt/graphistry-js/projects/js-upload-api/
COPY \
    projects/js-upload-api/test \
    /opt/graphistry-js/projects/js-upload-api/test

COPY --from=base_js \
    /opt/graphistry-js/projects/client-api \
    /opt/graphistry-js/projects/client-api
RUN  echo "== Final js client" \
    && find /opt/graphistry-js/projects/client-api

COPY --from=base_react \
    /opt/graphistry-js/projects/client-api-react \
    /opt/graphistry-js/projects/client-api-react
RUN  echo "== Final react client" \
    && find /opt/graphistry-js/projects/client-api-react

COPY --from=base_node \
    /opt/graphistry-js/projects/node-api \
    /opt/graphistry-js/projects/node-api
RUN  echo "== Final node client" \
    && find /opt/graphistry-js/projects/node-api
