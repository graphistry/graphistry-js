# Private client-api browser tests

This workspace is private and is not part of a published package. Build the browser IIFE first,
then install this workspace and run Chromium with access to bind local loopback ports:

```sh
cd projects/client-api && npm run build:js:full
cd ../client-api-e2e && npm ci
npm run test:e2e:browser
```

The tests use two local HTTP origins and a real headless Chromium browser. Set `CHROME_BIN` to a
Chromium executable when it is not available at `/usr/bin/google-chrome`.
