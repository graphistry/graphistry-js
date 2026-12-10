// Server-render the bundled consumer: the bundle must load in Node and render the Graphistry iframe,
// both directly and through the /hooks provider.
const assert = require('node:assert/strict');
const { renderToStaticMarkup } = require('react-dom/server');

const log = console.log;
console.debug = () => {}; // the component's debug tracing
console.log = () => {};
const consumer = require('./dist/bundle.cjs');
const iframe = /<iframe[^>]* src="https:\/\/hub\.graphistry\.com\/graph\/graph\.html\?[^"]*dataset=Miserables/;
assert.match(renderToStaticMarkup(consumer.app), iframe, 'bundled <Graphistry> renders its iframe');
const hooksHtml = renderToStaticMarkup(consumer.hooksApp);
assert.match(hooksHtml, iframe, 'bundled <GraphistryProvider> renders the Graphistry iframe');
assert.match(hooksHtml, /<output>waiting<\/output>/, 'bundled hook consumer renders its disconnected state');
log(`${require('./package.json').name}: bundle loads and server-renders <Graphistry> and the /hooks provider`);
