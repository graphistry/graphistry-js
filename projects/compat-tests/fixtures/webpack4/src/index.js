import React from 'react';
import { Graphistry } from '@graphistry/client-api-react';
// webpack 4 ignores package.json "exports", so the `/hooks` subpath does not resolve (the package has
// no root-level `hooks` file or directory), and webpack 4 cannot import named exports of CommonJS
// react from dist/hooks.mjs. Legacy bundlers use the CommonJS hooks build directly.
import { GraphistryProvider, useSelection } from '@graphistry/client-api-react/dist/hooks.cjs';

function SelectionStatus() {
    const { selection } = useSelection();
    return React.createElement('output', null, selection ? 'selected' : 'waiting');
}
const graph = { graphistryHost: 'https://hub.graphistry.com', dataset: 'Miserables' };
export const app = React.createElement(Graphistry, graph);
export const hooksApp = React.createElement(GraphistryProvider, graph, React.createElement(SelectionStatus));
export { Graphistry, GraphistryProvider };
