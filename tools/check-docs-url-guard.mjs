// Published docs URL guard: every Storybook entry ID in tools/docs-storybook-ids.json must still be in
// the built docs (docs-build/index.json) with the same type, and the routes Graphistry Nexus links to
// must exist. New IDs are fine. The browser half (each Nexus route loads and resolves to an entry) runs
// in projects/client-api-e2e/test/docs-usage.mjs.
//
// Updating the snapshot is a deliberate, reviewed change to tools/docs-storybook-ids.json:
// - Renaming or removing a story or docs page breaks published `?path=` links. Prefer keeping the ID:
//   Storybook derives it from the story `title` and export name, so change the story's `name` to
//   relabel it. If the ID must go, move it from "entries" to "retired" as { "<id>": "<reason and
//   replacement>" } in the same PR.
// - A type change (story <-> docs) removes the old route: retire it the same way.
// - New IDs need no update. To protect them once deployed, add them to "entries" and add a "sources"
//   record naming the docs-branch commit whose docs/index.json they were copied from.
// Run: node tools/check-docs-url-guard.mjs [docs-build directory]
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const docsRoot = resolve(process.argv[2] || resolve(repoRoot, 'docs-build'));
const baseline = JSON.parse(await readFile(resolve(repoRoot, 'tools/docs-storybook-ids.json'), 'utf8'));
const index = JSON.parse(await readFile(resolve(docsRoot, 'index.json'), 'utf8'));
const built = new Map(Object.values(index.entries).map((entry) => [entry.id, entry.type]));

assert(Array.isArray(baseline.sources) && baseline.sources.length > 0, 'the snapshot needs provenance in "sources"');
const retired = baseline.retired || {};
for (const [id, reason] of Object.entries(retired)) {
  assert(typeof reason === 'string' && reason.trim().length > 0, 'retired ID ' + id + ' needs a reason');
  assert(!(id in baseline.entries), 'ID ' + id + ' is both protected and retired');
}
const problems = [];
for (const [id, type] of Object.entries(baseline.entries)) {
  if (!built.has(id)) problems.push('missing published ' + type + ' ID: ' + id);
  else if (built.get(id) !== type) problems.push('published ID ' + id + ' changed type: ' + type + ' -> ' + built.get(id));
}

// Routes linked from Graphistry Nexus.
const nexusEntries = [
  ['graphistry-react-style--docs', 'docs'],
  ['graphistry-react-style--empty', 'story'],
  ['graphistry-vanilla-js--instantiate-graphistry-js', 'story'],
];
for (const [id, type] of nexusEntries) {
  if (built.get(id) !== type) problems.push('Nexus-linked ' + type + ' entry is missing: ' + id);
  if (baseline.entries[id] !== type) problems.push('Nexus-linked ID ' + id + ' must be protected in tools/docs-storybook-ids.json');
}
for (const file of ['index.html', 'iframe.html', 'jsdocs/index.html', 'node-tsdocs/index.html', 'examples/toggles.html']) {
  const info = await stat(resolve(docsRoot, file)).catch(() => null);
  if (!info || !info.isFile() || info.size === 0) problems.push('Nexus-linked file is missing or empty: ' + file);
}

assert.deepEqual(problems, [], 'published docs URLs changed (tools/check-docs-url-guard.mjs explains how to update the snapshot deliberately):\n' + problems.join('\n'));
const added = [...built.keys()].filter((id) => !(id in baseline.entries) && !(id in retired));
console.log('Docs URL guard PASS: ' + Object.keys(baseline.entries).length + ' published IDs present with the same type (snapshot of docs commits '
  + baseline.sources.map((source) => source.docsBranchCommit.slice(0, 8)).join(', ') + '); ' + Object.keys(retired).length + ' retired; '
  + added.length + ' new' + (added.length ? ': ' + added.join(', ') : '') + '; Nexus-linked entries and files present.');
