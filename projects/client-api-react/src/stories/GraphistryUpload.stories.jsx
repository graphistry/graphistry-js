import { graphistryHostForLocation } from './graphistryHost.mjs';
import React from 'react';

import { fn } from 'storybook/test';
import '../../assets/index.css';

import { Graphistry } from '../index';

export default {
  title: 'Graphistry: React upload',
  component: Graphistry,
  tags: ['autodocs'],
  argTypes: {
    apiKey: { control: false, table: { disable: true } },
    edges: { control: false, table: { disable: true } },
    nodes: { control: false, table: { disable: true } },
    bindings: { control: false, table: { disable: true } },
  },
  args: {
    onClientAPIConnected: fn(),
    onUpdateObservableG: fn(),
    onSelectionUpdate: fn(),
    onLabelsUpdate: fn(),
    onPlayComplete: fn(),
  },
};

const graphistryHost = graphistryHostForLocation(window.location, 'https://hub.graphistry.com');

export const PredefinedDataset = {
  render: (args) => <Graphistry graphistryHost={graphistryHost} {...args} dataset="Miserables" showSplashScreen={true} />,
};

export const Empty = {};
const sampleBindings = {
  sourceField: 's',
  destinationField: 'd',
  idField: 'n',
};
const sampleEdges = [
  { s: 'a', d: 'b', v: 2 },
  { s: 'b', d: 'c', v: 3 },
];
const sampleEdgesAndNodes = [
  { s: 'a', d: 'b', v1: 2 },
  { s: 'b', d: 'c', v1: 3 },
];
const sampleNodes = [
  { n: 'a', v2: 2 },
  { n: 'b', v2: 4 },
];

function renderUploadExample(edges, nodes) {
  const input = { edges, bindings: sampleBindings, ...(nodes ? { nodes } : {}) };
  return (
    <section data-testid="graphistry-upload-example">
      <h3>Sample preview: a separate preloaded Les Misérables dataset</h3>
      <p>
        To use your own graph, send this example input to your server. Keep the Graphistry key on
        the server, upload there, and pass the returned dataset ID to the Graphistry component as
        its dataset. The preview below is separate from this a/b/c example input. This browser story accepts no key and performs no ETL request.
      </p>
      <Graphistry graphistryHost={graphistryHost} dataset="Miserables" showSplashScreen={true} />
      <h4>Example input for server-side upload</h4>
      <pre>{JSON.stringify(input, null, 2)}</pre>
    </section>
  );
}

export const UploadEdges = {
  render: () => renderUploadExample(sampleEdges),
};

export const UploadEdgesAndNodes = {
  render: () => renderUploadExample(sampleEdgesAndNodes, sampleNodes),
};
