---
name: js-lint-types
description: Run and repair JavaScript/TypeScript lint, formatting, and type checks in graphistry-js packages.
---

# JavaScript/TypeScript Lint and Type Checks

## Commands

This repository uses npm workspaces for its four publishable packages. Start from the repository root for the full package sweep:

```bash
npm run lint
npm run build
```

Follow `DEVELOP.md` for prerequisites (`npm ci` from the root for public workspaces); private test fixtures retain isolated lockfiles. For one package, inspect its `package.json` first and run the relevant package script from that package directory. Do not assume every package has TypeScript, Prettier, Jest, or a `test` script. ESLint versions are declared in each package manifest and resolved by the root lockfile; run the package's configured lint script.

For a focused check, state its exact package and scope. A focused package check does not prove the root monorepo passes. Keep build, lint, type-check, unit-test, browser-test, and runtime/consumer checks as separate gates.

## Protocol

1. Read root and package `package.json`, workspace scripts, and nearby source/tests before choosing commands.
2. Run the narrowest applicable lint/type check first, then broader root commands required by the task.
3. Fix underlying issues without broad formatting churn. Inspect `git diff --check` and the final diff.
4. Report exact command, working directory, exit status, and any missing tools, prerequisites, or skipped package scripts.

## Formatting Scope

Format only changed files and only with a formatter actually configured for that package. Do not run repository-wide formatting unless explicitly requested. Preserve established quotes, semicolons, import ordering, and module style in the touched package.

## JavaScript and TypeScript Practices

- Prefer explicit input/output contracts and narrow unions over `any` or unchecked casts.
- Validate data at network, iframe, URL, storage, and package boundaries; do not treat a type assertion as runtime validation.
- Keep errors informative and preserve the original cause where supported.
- Avoid broad catch blocks, swallowed promise rejections, floating promises, and implicit global state.
- Preserve CommonJS/ESM and browser/Node entrypoint compatibility where a package exports both.
- For React code, preserve hook ordering and effect cleanup, and test remount/unmount and StrictMode behavior when relevant.
- Add tests at the package's existing test layer; do not invent a new framework for a one-off check.

## Type Declarations

When a public API changes, inspect `types`, `typings`, declaration build scripts, `main`, `module`, and `exports` fields. Verify generated declarations and consumer imports for the affected package.
