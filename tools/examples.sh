#!/bin/bash
set -euo pipefail

# Usage: ./tools/examples.sh
# Emits client-api examples and their browser bundle to ./docs-build.

rm -rf ./docs-build/examples ./docs-build/dist
mkdir -p docs-build
cp -r projects/client-api/examples docs-build/examples
mkdir -p docs-build/dist
docker run --rm \
    --entrypoint=/bin/sh \
    -v "$(pwd)/docs-build/dist:/out" \
    graphistry/graphistry-js:${APP_BUILD_TAG:-latest} \
    -c "cp /opt/graphistry-js/projects/client-api/dist/index.full.iife.js /out/index.full.iife.js"

ls -alh docs-build/examples/toggles.html docs-build/dist/index.full.iife.js
