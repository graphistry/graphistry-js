ARG NODE_IMAGE
ARG BROWSER_IMAGE
FROM ${NODE_IMAGE} AS node_runner
FROM ${BROWSER_IMAGE}
COPY --from=node_runner /usr/local/bin/node /usr/local/bin/node
COPY --from=node_runner /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm
RUN ln -sf /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && node --version \
    && npm --version
ENV PATH="/usr/local/bin:${PATH}"
