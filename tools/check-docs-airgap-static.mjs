import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { extname, relative, resolve } from 'node:path';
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
  ['vite.dev', 'Outbound Vite documentation link embedded in Storybook Vite iframe inline script.'],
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
const exampleEntries = await readdir(resolve(docsRoot, 'examples'));
assert(exampleEntries.some(name => name.endsWith('.html')), 'docs-build/examples contains no HTML files');

const resourceHits = [];
const resourceTag = /<(?:script|link|img|iframe|source|video|audio|object)\b[^>]*>/gi;
const resourceAttr = /\b(?:src|href|poster|data|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const cssUrl = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s"')]+))\s*\)/gi;
const cssImport = /@import\s+(?:url\(\s*)?(?:"([^"]*)"|'([^']*)'|([^\s"');]+))/gi;
const inlineStyleBlock = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
const inlineStyleAttr = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const inlineScriptBlock = /<script\b(?![^>]*[\s/]src\s*=)[^>]*>([\s\S]*?)<\/script>/gi;
const absoluteUrl = /https?:\/\/[^\s'"\x60<>\\)\]]+/gi;
const unknownUrls = [];

function scanCssText(cssText, relPath) {
  for (const match of cssText.matchAll(cssUrl)) {
    const target = match[1] ?? match[2] ?? match[3] ?? '';
    if (/^(?:https?:)?\/\//i.test(target)) resourceHits.push(relPath + ': ' + target);
  }
  for (const match of cssText.matchAll(cssImport)) {
    const target = match[1] ?? match[2] ?? match[3] ?? '';
    if (/^(?:https?:)?\/\//i.test(target)) resourceHits.push(relPath + ': ' + target);
  }
}

function scanJsUrls(jsText, relPath) {
  for (const match of jsText.matchAll(absoluteUrl)) {
    let host;
    try { host = new URL(match[0]).hostname.toLowerCase(); } catch { host = match[0].slice(match[0].indexOf('//') + 2).split(/[/?#:]/, 1)[0].toLowerCase(); }
    if (!urlReasons.has(host)) unknownUrls.push(relPath + ': ' + match[0] + ' (host ' + host + ')');
  }
}

for (const path of allFiles) {
  const kind = extname(path).toLowerCase();
  if (kind !== '.html' && kind !== '.css' && kind !== '.js' && kind !== '.mjs') continue;
  const text = await readFile(path, 'utf8');
  const relPath = relative(docsRoot, path);
  if (kind === '.html') {
    for (const tag of text.matchAll(resourceTag)) {
      for (const attr of tag[0].matchAll(resourceAttr)) {
        const raw = attr[1] ?? attr[2] ?? attr[3] ?? '';
        for (const candidate of raw.split(',')) {
          const urlToken = candidate.trim().split(/\s+/)[0] || '';
          if (/^(?:https?:)?\/\//i.test(urlToken)) resourceHits.push(relPath + ': ' + urlToken);
        }
      }
    }
    for (const block of text.matchAll(inlineStyleBlock)) scanCssText(block[1], relPath);
    for (const attr of text.matchAll(inlineStyleAttr)) scanCssText(attr[1] ?? attr[2] ?? '', relPath);
    for (const block of text.matchAll(inlineScriptBlock)) scanJsUrls(block[1], relPath);
  } else if (kind === '.css') {
    scanCssText(text, relPath);
  }
  if (kind === '.js' || kind === '.mjs') {
    scanJsUrls(text, relPath);
  }
}
assert.deepEqual(resourceHits, [], 'built HTML/CSS contains external resource URLs:\n' + resourceHits.join('\n'));
assert.deepEqual(unknownUrls, [], 'built JavaScript contains unallowlisted absolute URLs:\n' + unknownUrls.join('\n'));
console.log('Docs static air-gap scan PASS: ' + allFiles.length + ' files; no external HTML/CSS resources; JS absolute URLs covered by ' + urlReasons.size + ' reasoned host allowlist entries.');
