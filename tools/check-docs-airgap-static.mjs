import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const docsRoot = resolve(repoRoot, 'docs-build');
const urlReasons = new Map([
  ['www.w3.org', 'SVG/XML namespace literals in generated icons and vendor bundles; not resource requests.'],
  ['github.com', 'Outbound source and project documentation links embedded in bundled dependencies.'],
  ['storybook.js.org', 'Outbound Storybook help links in the manager and docs renderer.'],
  ['mdn.io', 'Outbound browser API documentation links embedded by the Storybook renderer.'],
  ['testing-library.com', 'Outbound testing API help links in bundled Storybook code.'],
  ['www.gnu.org', 'Outbound shell syntax references in bundled documentation/highlighting libraries.'],
  ['hub.graphistry.com', 'Hub fallback host string for GitHub Pages stories; self-host tests must route to the local graph stub.'],
  ['developer.mozilla.org', 'Outbound JavaScript documentation links in Storybook dependencies.'],
  ['reactjs.org', 'Legacy React documentation links in bundled React compatibility code.'],
  ['tc39.es', 'Outbound ECMAScript specification links in bundled syntax highlighters.'],
  ['example.com', 'Placeholder URL strings in bundled Storybook runtime examples.'],
  ['vitest.dev', 'Outbound Vitest API links in the Storybook test mock runtime.'],
  ['html.spec.whatwg.org', 'Outbound HTML specification links in the bundled docs renderer.'],
  ['radix-ui.com', 'Outbound Radix UI docs template string in Storybook manager code.'],
  ['fb.me', 'React development error documentation link embedded in the React bundle.'],
  ['testing-playground.com', 'Outbound testing playground links in the bundled docs renderer.'],
  ['www.graphistry.com', 'Outbound Graphistry home-page anchors; not fetched as resources.'],
  ['graphistry.github.io', 'GitHub Pages destinations for the Storybook Vanilla example and generated API docs; outbound anchors, not fetched as resources.'],
  ['join.slack.com', 'Graphistry community Slack invitation link; an outbound anchor, not fetched as a resource.'],
  ['www.apache.org', 'Apache license URL embedded in the client bundle banner.'],
  ['prismjs.com', 'Outbound Prism documentation link in Storybook manager code.'],
  ['yaml.org', 'Outbound YAML specification links in bundled syntax highlighters.'],
  ['rxjs.dev', 'Outbound RxJS documentation link in a Storybook example.'],
  ['drafts.csswg.org', 'Outbound CSS specification link in Storybook manager code.'],
  ['stackoverflow.com', 'Outbound Stack Overflow example link embedded in Storybook runtime.'],
  ['en.wikipedia.org', 'Outbound documentation link embedded in Storybook runtime examples.'],
  ['jsperf.com', 'Outbound performance example link embedded in Storybook runtime.'],
  ['gist.github.com', 'Outbound code example link embedded in Storybook runtime.'],
  ['testin', 'Truncated invalid URL string in bundled Storybook example code; it cannot be requested as written.'],
  ['bugs.webkit.org', 'Outbound WebKit issue reference in Storybook manager code.'],
  ['chromatic.com', 'Outbound Chromatic product links in bundled Storybook manager code.'],
  ['www.chromatic.com', 'Outbound Chromatic product links in bundled Storybook manager code.'],
  ['fusejs.io', 'Outbound Fuse.js documentation link in the JSDoc search bundle.'],
  ['kiro.me', 'Outbound Fuse.js author documentation link in the JSDoc search bundle.'],
  ['highlightjs.org', 'Outbound Highlight.js documentation link in JSDoc syntax-highlighting code.'],
  ['docs.oracle.com', 'Outbound Java language documentation link in JSDoc syntax-highlighting code.'],
  ['www.json.org', 'Outbound JSON documentation link in JSDoc syntax-highlighting code.'],
  ['daringfireball.net', 'Outbound Markdown documentation link in JSDoc syntax-highlighting code.'],
  ['sass-lang.com', 'Outbound Sass documentation link in JSDoc syntax-highlighting code.'],
  ['www.typescriptlang.org', 'Outbound TypeScript documentation link in JSDoc syntax-highlighting code.'],
  ['wcoder.github.io', 'Outbound syntax-highlighting project reference in JSDoc assets.'],
  ['remysharp.com', 'Outbound implementation reference in the JSDoc table-of-contents bundle.'],
  ['tartarus.org', 'Outbound search-library reference embedded in TypeDoc assets.'],
  ['lunrjs.com', 'Outbound Lunr.js documentation link embedded in TypeDoc assets.'],
]);

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

const allFiles = await walk(docsRoot);
for (const required of ['index.html', 'index.json', 'jsdocs/index.html', 'node-tsdocs/index.html', 'dist/index.full.iife.js']) {
  await readFile(resolve(docsRoot, required));
}
await readdir(resolve(docsRoot, 'examples'));

// GitHub Pages runs Jekyll on branch deploys unless .nojekyll exists, and Jekyll drops every path with
// a segment starting with '_' (Vite and Storybook chunk names can). tools/storybook.sh writes it.
const underscored = allFiles.map((path) => relative(docsRoot, path)).filter((path) => path.split(sep).some((part) => part.startsWith('_')));
const hasNoJekyll = allFiles.some((path) => relative(docsRoot, path) === '.nojekyll');
assert(hasNoJekyll || underscored.length === 0,
  'docs-build has _-prefixed paths that GitHub Pages (Jekyll) would drop, and no .nojekyll:\n' + underscored.join('\n'));

const resourceHits = [];
const resourceTag = /<(?:script|link|img|iframe|source|video|audio|object)\b[^>]*>/gi;
const resourceAttr = /\b(?:src|href|poster|data)\s*=\s*['"]([^'"]+)['"]/i;
const resourceUrl = /(?:url\(\s*|@import\s*['"]?)(['"]?)([^\s'"\)]+)\1/gi;
const absoluteUrl = /https?:\/\/[^\s'"\x60<>\\)\]]+/g;
const unknownUrls = [];

for (const path of allFiles) {
  const kind = extname(path).toLowerCase();
  if (kind !== '.html' && kind !== '.css' && kind !== '.js' && kind !== '.mjs') continue;
  const text = await readFile(path, 'utf8');
  if (kind === '.html') {
    for (const tag of text.matchAll(resourceTag)) {
      const attr = tag[0].match(resourceAttr);
      if (attr && /^(?:https?:)?\/\//i.test(attr[1])) resourceHits.push(relative(docsRoot, path) + ': ' + attr[1]);
    }
  } else if (kind === '.css') {
    for (const match of text.matchAll(resourceUrl)) {
      if (/^(?:https?:)?\/\//i.test(match[2])) resourceHits.push(relative(docsRoot, path) + ': ' + match[2]);
    }
  }
  if (kind === '.js' || kind === '.mjs') {
    for (const match of text.matchAll(absoluteUrl)) {
      let host;
      try { host = new URL(match[0]).hostname.toLowerCase(); } catch { host = match[0].slice(match[0].indexOf('//') + 2).split(/[/?#:]/, 1)[0].toLowerCase(); }
      if (!urlReasons.has(host)) unknownUrls.push(relative(docsRoot, path) + ': ' + match[0] + ' (host ' + host + ')');
    }
  }
}
assert.deepEqual(resourceHits, [], 'built HTML/CSS contains external resource URLs:\n' + resourceHits.join('\n'));
assert.deepEqual(unknownUrls, [], 'built JavaScript contains unallowlisted absolute URLs:\n' + unknownUrls.join('\n'));
console.log('Docs static air-gap scan PASS: ' + allFiles.length + ' files; no external HTML/CSS resources; JS absolute URLs covered by ' + urlReasons.size + ' reasoned host allowlist entries; .nojekyll ' + (hasNoJekyll ? 'present' : 'absent') + ', ' + underscored.length + ' _-prefixed paths.');
