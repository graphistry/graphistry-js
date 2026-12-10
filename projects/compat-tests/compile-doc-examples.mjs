import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const [repoArg, consumerArg] = process.argv.slice(2);
assert.ok(repoArg && consumerArg, 'Usage: compile-doc-examples.mjs <repo-root> <packed-consumer>');
const repo = resolve(repoArg);
const consumer = resolve(consumerArg);
const output = join(consumer, 'doc-examples');
await mkdir(output, { recursive: true });
const expected = new Map([
  ['client-api-browser', ['projects/client-api/README.md', '.ts']],
  ['react-dashboard', ['projects/client-api-react/README.md', '.tsx']],
  ['node-upload', ['projects/node-api/README.md', '.ts']],
  ['gfql-cypher', ['projects/js-upload-api/README.md', '.ts']],
]);
const files = [];
for (const [marker, [relative, extension]] of expected) {
  const markdown = await readFile(join(repo, relative), 'utf8');
  const matches = [...markdown.matchAll(/```(?:ts|tsx|jsx|js)\s*\n([\s\S]*?)```/g)]
    .map((match) => match[1])
    .filter((block) => block.split('\n', 1)[0].trim() === `// docs-example: ${marker}`);
  assert.equal(matches.length, 1, `${relative} must contain exactly one marked ${marker} example`);
  const path = join(output, `${marker}${extension}`);
  await writeFile(path, matches[0]);
  files.push(path);
}
const tsc = join(consumer, 'node_modules/.bin/tsc');
const result = spawnSync(tsc, [
  '--noEmit', '--strict', '--esModuleInterop', '--jsx', 'react-jsx',
  '--moduleResolution', 'node16', '--module', 'node16', '--target', 'es2020',
  '--skipLibCheck', 'true', ...files,
], { cwd: consumer, stdio: 'inherit', encoding: 'utf8' });
if (result.status !== 0) throw new Error(`Packed README examples failed typecheck (${result.status})`);
console.log('Packed README examples TypeScript check PASS (vanilla, React hooks, Node upload, server-side Cypher)');
