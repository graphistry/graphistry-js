FROM mcr.microsoft.com/playwright:v1.65.1-noble
RUN npm install --global playwright@1.65.1
ENV PLAYWRIGHT_PACKAGE=/usr/local/lib/node_modules/playwright
COPY tools/storybook-airgap.mjs /opt/storybook-airgap.mjs
ENTRYPOINT ["node", "/opt/storybook-airgap.mjs"]
