#!/usr/bin/env node
// Makes publint warnings fatal unless an exact warning is justified below for that package.
// Justified warnings must still be observed, so a fixed warning forces its entry to be removed.
// Usage: node tools/publint-policy.mjs <package-name> <publint-output-file>
import { readFileSync } from 'node:fs';

const [packageName, logFile] = process.argv.slice(2);
if (!packageName || !logFile) throw new Error('usage: publint-policy.mjs <package-name> <publint-output-file>');

const compatSrc = 'Kept for 5.x compatibility: 5.x shipped src/*.js ESM sources without "type": "module" and consumers deep-import them through bundlers; renaming them to .mjs would remove published paths (R4).';
const docsPending = 'docs/* is a documented subpath filled by the docs build; package builds that skip docs ship no files under it, matching the published 5.x tarballs.';
const cjsInterop = 'The published 5.x dist bundles (and their restored extensionless aliases) keep the __esModule + default interop shape, so require() and default-import consumers of those deep paths see the same exports as before (R4 export-name parity). Native ESM consumers use the root "import" entry instead.';
const esmMin = 'The *.esm.min.js file is the 5.x "module" entry read as ESM by bundlers; deep paths to it are kept for 5.x compatibility (R4), while Node ESM consumers use the root "import" entry.';
const esmDefault = (key) => `pkg.exports["${key}"] sets both exports.__esModule = true and exports.default. This pattern breaks default imports when importing from an ESM-interpreted file in some bundlers. Consider using ESM syntax instead of CommonJS with __esModule or avoid the default export.`;
const esmAsCjs = (key, file) => `pkg.exports["${key}"] matches ./dist/${file}.js and is written in ESM, but is interpreted as CJS. Consider using the .mjs extension, e.g. ./dist/${file}.mjs`;
const justified = {
  '@graphistry/client-api': {
    'pkg.exports["./jsdocs/*"] is ./jsdocs/* but does not match any files.': docsPending.replace('docs/*', 'jsdocs/*'),
    'pkg.exports["./src/*.js"] matches ./src/frame-policy.js and is written in ESM, but is interpreted as CJS. Consider using the .mjs extension, e.g. ./src/frame-policy.mjs': compatSrc,
    'pkg.exports["./src/*.js"] matches ./src/index.default.js and is written in ESM, but is interpreted as CJS. Consider using the .mjs extension, e.g. ./src/index.default.mjs': compatSrc,
    'pkg.exports["./src/*.js"] matches ./src/index.js and is written in ESM, but is interpreted as CJS. Consider using the .mjs extension, e.g. ./src/index.mjs': compatSrc,
    'pkg.exports["./src/*.js"] matches ./src/rxjs.js and is written in ESM, but is interpreted as CJS. Consider using the .mjs extension, e.g. ./src/rxjs.mjs': compatSrc,
    'pkg.exports["./src/*"] matches ./src/frame-policy.js and is written in ESM, but is interpreted as CJS. Consider using the .mjs extension, e.g. ./src/frame-policy.mjs': compatSrc,
    'pkg.exports["./src/*"] matches ./src/index.default.js and is written in ESM, but is interpreted as CJS. Consider using the .mjs extension, e.g. ./src/index.default.mjs': compatSrc,
    'pkg.exports["./src/*"] matches ./src/index.js and is written in ESM, but is interpreted as CJS. Consider using the .mjs extension, e.g. ./src/index.mjs': compatSrc,
    'pkg.exports["./src/*"] matches ./src/rxjs.js and is written in ESM, but is interpreted as CJS. Consider using the .mjs extension, e.g. ./src/rxjs.mjs': compatSrc,
    [esmDefault('./dist/*.js')]: cjsInterop,
    [esmDefault('./dist/*')]: cjsInterop,
    [esmAsCjs('./dist/*.js', 'index.full.esm.min')]: esmMin,
    [esmAsCjs('./dist/*', 'index.full.esm.min')]: esmMin,
  },
  '@graphistry/client-api-react': {
    'pkg.exports["./docs/*"] is ./docs/* but does not match any files.': docsPending,
    ...Object.fromEntries(['./dist/*', './dist/*.esm', './dist/*.iife', './dist/*.umd', './dist/index.cjs', './dist/index.full.cjs'].map((key) => [esmDefault(key), cjsInterop])),
    [esmAsCjs('./dist/*', 'index.esm.min')]: esmMin,
    [esmAsCjs('./dist/*.min', 'index.esm.min')]: esmMin,
  },
  '@graphistry/js-upload-api': {},
  '@graphistry/node-api': {},
};

const policy = justified[packageName];
if (!policy) throw new Error(`No publint policy for ${packageName}`);
const text = readFileSync(logFile, 'utf8').replace(/\u001b\[[0-9;]*m/g, '');
const sections = { Errors: [], Warnings: [], Suggestions: [] };
let current = null;
for (const line of text.split('\n')) {
  const header = line.match(/^(Errors|Warnings|Suggestions):\s*$/);
  if (header) { current = header[1]; continue; }
  const item = line.match(/^\d+\.\s+(.*\S)\s*$/);
  if (item && current) sections[current].push(item[1]);
  else if (line.trim() && !/^\s/.test(line)) current = null;
}
const warnings = [...new Set(sections.Warnings)];
const unjustified = warnings.filter((message) => !policy[message]);
const stale = Object.keys(policy).filter((message) => !warnings.includes(message));
for (const message of warnings.filter((item) => policy[item])) console.log(`publint warning justified for ${packageName}: ${message}\n  reason: ${policy[message]}`);
const failures = [
  ...sections.Errors.map((message) => `error: ${message}`),
  ...unjustified.map((message) => `unjustified warning: ${message}`),
  ...stale.map((message) => `justified warning no longer reported (remove it from tools/publint-policy.mjs): ${message}`),
];
if (failures.length) {
  console.error(`publint policy failed for ${packageName}:\n${failures.map((line) => `  - ${line}`).join('\n')}`);
  process.exit(1);
}
console.log(`publint policy passed for ${packageName}: ${warnings.length} justified warning(s), ${sections.Suggestions.length} suggestion(s).`);
