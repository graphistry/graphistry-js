#!/bin/bash
set -e

# Usage: ./tools/storybook.sh
# Emits projects/client-api-react storybook HTML to ./docs-build

rm -rf ./docs-build
mkdir -p docs-build
docker run --rm \
    --entrypoint=/bin/sh \
    -w=/opt/graphistry-js/projects/client-api-react \
    -v `pwd`/docs-build:/opt/graphistry-js/projects/client-api-react/docs-build \
    graphistry/graphistry-js:latest -c "npm run build-storybook"

# Docker creates the static files as root; return ownership so a later local build can clean them.
docker run --rm \
    --entrypoint=/bin/sh \
    -v "$(pwd)/docs-build:/out" \
    graphistry/graphistry-js:latest \
    -c "chown -R $(id -u):$(id -g) /out"

# GitHub Pages deploys this folder from the docs branch; without .nojekyll its Jekyll build drops
# every _-prefixed path. tools/check-docs-airgap-static.mjs checks this.
touch docs-build/.nojekyll
