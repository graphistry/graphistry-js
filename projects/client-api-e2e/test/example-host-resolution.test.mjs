import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { graphistryHostForLocation } from '../../client-api-react/src/stories/graphistryHost.mjs';

const repoRoot = resolve(fileURLToPath(new URL('../../../', import.meta.url)));

function makeLocation(href, { originOverride } = {}) {
  const url = new URL(href);
  return {
    href: url.href,
    protocol: url.protocol,
    host: url.host,
    hostname: url.hostname,
    pathname: url.pathname,
    origin: originOverride ?? url.origin,
  };
}

function evalGraphistryExampleUrl(source, location) {
  const match = source.match(/function graphistryExampleUrl\(\)\s*\{[\s\S]*?\n\}/);
  assert(match, 'default.js must define graphistryExampleUrl()');
  const context = vm.createContext({ window: { location } });
  return vm.runInContext(match[0] + '\ngraphistryExampleUrl();', context);
}

function evalInlineHost(source, location, label) {
  const match = source.match(/(?:const|var) docsPath = window\.location\.pathname\.match[\s\S]*?(?:const|var) graphistryHost =[\s\S]*?;/);
  assert(match, label + ' must define docsPath and graphistryHost');
  const context = vm.createContext({ window: { location } });
  return vm.runInContext(match[0] + '\ngraphistryHost;', context);
}

const cases = [
  {
    name: 'Hub static/js-docs index (with query)',
    href: 'https://hub.graphistry.com/static/js-docs/index.html?path=/docs/introduction--docs',
    expectedHost: 'https://hub.graphistry.com',
  },
  {
    name: 'Hub static/js-docs example',
    href: 'https://hub.graphistry.com/static/js-docs/examples/toggles.html',
    expectedHost: 'https://hub.graphistry.com',
  },
  {
    name: 'Enterprise prefixed static/js-docs with custom port',
    href: 'https://enterprise.example.com:8443/tenant/static/js-docs/examples/toggles.html',
    expectedHost: 'https://enterprise.example.com:8443/tenant',
  },
  {
    name: 'Enterprise root static/js-docs',
    href: 'https://enterprise.example.com/static/js-docs/examples/toggles.html',
    expectedHost: 'https://enterprise.example.com',
  },
  {
    name: 'GitHub Pages falls back to Hub',
    href: 'https://graphistry.github.io/graphistry-js/static/js-docs/examples/toggles.html',
    expectedHost: 'https://hub.graphistry.com',
  },
  {
    name: 'github.com falls back to Hub',
    href: 'https://github.com/graphistry/graphistry-js/static/js-docs/examples/toggles.html',
    expectedHost: 'https://hub.graphistry.com',
  },
  {
    name: 'file:// with null origin falls back to Hub',
    href: 'file:///tmp/static/js-docs/examples/toggles.html',
    originOverride: 'null',
    expectedHost: 'https://hub.graphistry.com',
  },
  {
    name: 'Non-docs local static server falls back to Hub',
    href: 'http://127.0.0.1:8080/examples/toggles.html',
    expectedHost: 'https://hub.graphistry.com',
  },
];

test('example files and Storybook host helper resolve Hub, enterprise prefixes, and fallbacks consistently', async () => {
  const [defaultJs, exampleHtml, togglesHtml, togglesDeprecatedHtml] = await Promise.all([
    readFile(resolve(repoRoot, 'projects/client-api/examples/default.js'), 'utf8'),
    readFile(resolve(repoRoot, 'projects/client-api/examples/example.html'), 'utf8'),
    readFile(resolve(repoRoot, 'projects/client-api/examples/toggles.html'), 'utf8'),
    readFile(resolve(repoRoot, 'projects/client-api/examples/toggles-deprecated.html'), 'utf8'),
  ]);

  for (const c of cases) {
    const location = makeLocation(c.href, { originOverride: c.originOverride });
    assert.equal(
      evalGraphistryExampleUrl(defaultJs, location),
      c.expectedHost + '/graph/graph.html?dataset=Miserables&splashAfter=true',
      'default.js: ' + c.name
    );
    assert.equal(evalInlineHost(exampleHtml, location, 'example.html'), c.expectedHost, 'example.html: ' + c.name);
    assert.equal(evalInlineHost(togglesHtml, location, 'toggles.html'), c.expectedHost, 'toggles.html: ' + c.name);
    assert.equal(evalInlineHost(togglesDeprecatedHtml, location, 'toggles-deprecated.html'), c.expectedHost, 'toggles-deprecated.html: ' + c.name);
    if (location.protocol !== 'file:') {
      assert.equal(
        graphistryHostForLocation(location, 'https://hub.graphistry.com'),
        c.expectedHost,
        'graphistryHostForLocation: ' + c.name
      );
    }
  }
});
