# node-api-test-cjs

Generate viz using the local `@graphistry/node-api` workspace:

```bash
# From the repository root
npm ci
npm run build --workspace=@graphistry/node-api

# Install this isolated private harness and then overlay the local workspace package
cd projects/node-api-test-cjs
npm ci
npm install --no-save --package-lock=false ../node-api
DEBUG=* GRAPHISTRY_USER=*** GRAPHISTRY_PASSWORD=*** npm run start
```
