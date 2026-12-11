/**
 * @jest-environment jsdom
 */
// Mount <Graphistry> and the hooks provider with react-dom/client in Jest 27's jsdom environment.
const React = require('react');
const { act } = React;
const { createRoot } = require('react-dom/client');
const { Graphistry } = require('@graphistry/client-api-react');
// Jest 27 ignores package.json "exports"; the `/hooks` subpath resolves through the package's
// hooks/package.json stub, whose "main" field points at the CommonJS hooks build.
const { GraphistryProvider, useGraphistry, useSelection } = require('@graphistry/client-api-react/hooks');

global.IS_REACT_ACT_ENVIRONMENT = true;
const graph = { graphistryHost: 'https://hub.graphistry.com', dataset: 'Miserables' };
const iframeSrc = /^https:\/\/hub\.graphistry\.com\/graph\/graph\.html\?.*dataset=Miserables/;
let root;
let container;
beforeEach(() => {
    // The component traces with console.debug/log/info/warn; keep the Jest output readable.
    for (const level of ['debug', 'log', 'info', 'warn']) jest.spyOn(console, level).mockImplementation(() => {});
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.restoreAllMocks();
});

test('<Graphistry> mounts its iframe in jsdom', () => {
    act(() => root.render(React.createElement(Graphistry, graph)));
    const frames = container.querySelectorAll('iframe');
    expect(frames).toHaveLength(1);
    expect(frames[0].getAttribute('src')).toMatch(iframeSrc);
});

test('/hooks resolves to the CommonJS hooks build through hooks/package.json', () => {
    expect(require.resolve('@graphistry/client-api-react/hooks')).toMatch(/[\\/]@graphistry[\\/]client-api-react[\\/]dist[\\/]hooks\.cjs$/);
});

test('/hooks provider mounts the iframe and hook consumers start disconnected', () => {
    const seen = [];
    function Probe() {
        seen.push({ graph: useGraphistry(), selection: useSelection().selection });
        return null;
    }
    act(() => root.render(React.createElement(GraphistryProvider, graph, React.createElement(Probe))));
    expect(container.querySelectorAll('iframe')).toHaveLength(1);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.at(-1)).toEqual({ graph: null, selection: null });
});
