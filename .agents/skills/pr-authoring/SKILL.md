---
name: pr-authoring
description: Prepare clear GraphistryJS pull requests with evidence matched to the change.
---

# Pull Request Authoring

## Before opening or updating a PR

- Read `AGENTS.md`, `DEVELOP.md`, and the relevant package `package.json` files.
- Confirm the base/head branches and exact diff; avoid unrelated lockfile or generated bundle changes unless required by the task.
- Link a relevant GraphistryJS issue when one exists. Describe the user-visible behavior and compatibility impact.
- Summarize source changes separately from validation. Include exact commands, packages covered, and PASS/FAIL/NOT RUN results.
- Mention generated artifacts, package version/dependency updates, browser/Node support, and release notes when applicable.
- Include screenshots or a short recording for user-visible browser/Storybook changes when useful and available.

## Draft PRs

Use a draft when work is incomplete or needs maintainer review. State remaining gates and avoid implying release readiness before required CI, compatibility, and maintainer checks pass.

## Updating GitHub

Only create, edit, label, assign, or submit a PR when the user or assignment explicitly authorizes that action. Never merge, publish, or change a release branch without explicit authorization. Do not post review findings as PR comments when the assignment requires findings-only evidence.
