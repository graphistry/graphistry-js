// Run the Rollup output: it must load as native ESM and server-render the Graphistry iframe,
// both directly and through the /hooks provider.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { app, hooksApp, Graphistry } from './dist/bundle.mjs';

const log = console.log;
console.debug = () => {}; // the component's debug tracing
console.log = () => {};

const bundle = readFileSync(new URL('./dist/bundle.mjs', import.meta.url), 'utf8');
assert.ok(!/\brequire\(/.test(bundle), 'Rollup resolved the ESM builds (no CommonJS require left in the bundle)');
assert.equal(typeof Graphistry, 'object', 'Graphistry is the forwardRef component');
const iframe = /<iframe[^>]* src="https:\/\/hub\.graphistry\.com\/graph\/graph\.html\?[^"]*dataset=Miserables/;
assert.match(renderToStaticMarkup(app), iframe, 'bundled <Graphistry> renders its iframe');
const hooksHtml = renderToStaticMarkup(hooksApp);
assert.match(hooksHtml, iframe, 'bundled <GraphistryProvider> renders the Graphistry iframe');
assert.match(hooksHtml, /<output>waiting<\/output>/, 'bundled hook consumer renders its disconnected state');
log('@graphistry/compat-rollup4: ESM bundle loads and server-renders <Graphistry> and the /hooks provider');
