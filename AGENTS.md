# GraphistryJS repository guidance

## Repository shape

This repository is a Lerna monorepo. Publishable and test/example packages live under `projects/*`; inspect each package manifest for its entrypoints, scripts, dependencies, and supported module formats. Root configuration and lockfile apply to workspace setup. Read `DEVELOP.md` before changing build, release, Storybook, or package workflows.

## Development commands

Use the Node/npm version required by CI and package metadata. From the root, the documented native workflow is:

```bash
npm install
npm run bootstrap
npm run build
npm run lint
```

For a focused change, inspect the relevant `projects/<package>/package.json` and run its actual scripts in that directory. Script coverage differs across packages. Root `npm run build` and `npm run lint` invoke Lerna; they do not imply every package has unit or browser tests. Report exact commands and scope. `DEVELOP.md` documents Docker and Storybook workflows.

The repository uses `package-lock.json` for reproducibility. Regenerate only through the documented `npm run lock:fix` workflow and include lockfile changes only when they are part of the task.

## Package and API changes

- Preserve browser and Node entrypoint behavior, including CJS/ESM support where declared.
- Check public declarations/types, package `main`/`module`/`exports`, dependency and peer dependency ranges, and consumer test packages when changing public APIs.
- For iframe/message code, validate origin, source, message schema, lifecycle ordering, and cleanup.
- For React integrations, cover effect cleanup, remounts, and StrictMode when relevant.
- Keep tests with their owning package and follow its existing framework and scripts.
- Update package docs and changelog/release notes for public or compatibility changes.

## Releases and authority

`DEVELOP.md` documents maintainer-only versioning and publishing (`lerna version`, `lerna publish from-package`). These commands can publish packages and are not ordinary validation. Never merge, publish, tag a release, or push to protected/review branches unless the task explicitly authorizes it. A successful local build is not release authorization.

## Agent guidance

See `.agents/skills/` for planning, review, test amplification, PR authoring, and JS lint/type workflows. Plans and task evidence belong in task-specific locations; do not commit local `plans/` artifacts unless requested.
