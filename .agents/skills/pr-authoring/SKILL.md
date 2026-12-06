---
name: pr-authoring
description: Write clear GraphistryJS pull requests with behavior and verification evidence.
---

# Pull Request Authoring

Make the change easy to understand in one pass. Use short active sentences, name the affected
package or user flow, and follow the plain-language guidance in ASD-STE100 without claiming formal
compliance. Read the repository guidance, issue, package manifests, PR template, and exact diff
before drafting.

## Explain the change

Start with the user-visible result and why the change is needed. Link the issue when relevant. For
behavior changes, show what happens before and after:

| Case | Before | After |
| --- | --- | --- |
| `<user input or workflow>` | `<observed behavior>` | `<expected behavior>` |

For a multi-file change, give a short reading order. Point reviewers to the main behavior first,
then its tests, public docs/changelog, and build or package changes. Call out compatibility effects,
peer dependencies, supported browser/Node/React versions, and any migration steps.

## Report evidence

Keep source changes separate from validation. Use a small evidence table with exact commands and
results:

| Evidence | Command or source | Result |
| --- | --- | --- |
| Lint/build/tests | `<exact command>` | `PASS` / `FAIL` / `NOT RUN` |
| Packed consumers | `<CJS/ESM/TypeScript/Vite command>` | `<result and package versions>` |
| Browser/React | `<Storybook, browser, or React matrix command>` | `<result and matrix>` |
| Compatibility | `<published-package differential command>` | `<result and baseline>` |
| GitHub checks | `<check names or run link>` | `<state>` |

Do not describe mocked assertions as live behavior. Label service-gated or skipped tests as `NOT
RUN` with the reason. Identify live browser, Storybook, or published-package evidence separately, and
state the capture commit when evidence predates the current head.

Put detailed evidence and the author's check in one collapsed block after the summary and visible
validation:

```markdown
<details>
<summary>Evidence and Self-review</summary>

### Evidence

| Check | Result | Evidence |
| --- | --- | --- |
| ... | ... | ... |

### Self-review checklist

- [ ] I checked the final diff and the stated user behavior.
- [ ] I checked package compatibility and documented limits.
- [ ] I verified each result shown above at the named commit.

</details>
```

Label this section `Self-review`; it records the author's checks and is not an independent review
or approval. Keep local iteration notes under gitignored `plans/`, never in the source commit.

## Update GitHub safely

Only create or edit a PR when the user or assignment authorizes it. Never merge, publish, tag,
retarget, close, or force-push without explicit authorization.

Before an authorized body update, save and inspect the existing body. Write the intended Markdown to
a checked file and use `gh pr edit --body-file` or a structured REST request. Avoid shell expansion
of multiline content. If the GraphQL edit path fails, use the documented REST endpoint with a
file-backed JSON body. Check each command's exit status separately; do not let `&&`/`||` precedence
hide a failed write. Read the complete body back from GitHub and compare it with the draft before
discarding the backup. A successful write response does not prove that the body is correct.

For visual evidence, use the repository's screenshot and Storybook guidance when applicable. Link
the capture source, commit, route or fixture, and relevant state. Do not commit generated screenshots
unless the task explicitly requires them.
