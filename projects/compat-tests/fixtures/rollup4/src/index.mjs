import React from 'react';
import { Graphistry } from '@graphistry/client-api-react';
import { GraphistryProvider, useSelection } from '@graphistry/client-api-react/hooks';

function SelectionStatus() {
    const { selection } = useSelection();
    return React.createElement('output', null, selection ? 'selected' : 'waiting');
}
const graph = { graphistryHost: 'https://hub.graphistry.com', dataset: 'Miserables' };
export const app = React.createElement(Graphistry, graph);
export const hooksApp = React.createElement(GraphistryProvider, graph, React.createElement(SelectionStatus));
export { Graphistry, GraphistryProvider };
