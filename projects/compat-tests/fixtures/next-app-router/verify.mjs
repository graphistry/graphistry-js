// After `next build`: the statically prerendered App Router page must contain the server component
// output with both client-rendered Graphistry iframes and the hook consumer's initial state.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const at = (path) => new URL(path, import.meta.url);
assert.ok(existsSync(at('./.next/BUILD_ID')), 'next build produced a production build');
const html = readFileSync(at('./.next/server/app/index.html'), 'utf8');
assert.match(html, /<main data-page="server">/, 'server component rendered');
const iframes = html.match(/<iframe[^>]* src="https:\/\/hub\.graphistry\.com\/graph\/graph\.html\?[^"]*dataset=Miserables/g) || [];
assert.equal(iframes.length, 2, 'prerendered <Graphistry> and <GraphistryProvider> iframes');
assert.match(html, /<section data-graph="component">/, 'client wrapper rendered <Graphistry>');
assert.match(html, /<output data-hook="selection">waiting<\/output>/, 'hook consumer prerendered its disconnected state');
console.log('@graphistry/compat-next-app-router: next build prerendered the server page with <Graphistry> and the /hooks provider');
