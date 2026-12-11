import { graphistryHostForLocation } from './graphistryHost.mjs';
import React from 'react';
import { fn } from 'storybook/test';
import '../../assets/index.css';

import { Graphistry } from '../index';

export default {
  title: 'Graphistry: React upload',
  component: Graphistry,
  tags: ['autodocs'],
  args: {
    onClientAPIConnected: fn(),
    onUpdateObservableG: fn(),
    onSelectionUpdate: fn(),
    onLabelsUpdate: fn(),
    onPlayComplete: fn(),
  },
};

export const Empty = {};
const graphistryHost = graphistryHostForLocation(window.location, 'https://hub.graphistry.com');

export const PredefinedDataset = {
  render: (args) => <Graphistry graphistryHost={graphistryHost} {...args} dataset="Miserables" showSplashScreen={true} />,
};

const defaultSettings = {
  //dataset: 'Miserables',
  play: 1,
  showSplashScreen: true,
  graphistryHost,
};

// Keep upload inputs stable while Storybook Controls rerender the story. A color or callback
// arg change must not look like new graph data and start another ETL upload.
const uploadBindings = {
  sourceField: 's',
  destinationField: 'd',
  idField: 'n',
};
const uploadEdges = [
  { s: 'a', d: 'b', v: 2 },
  { s: 'b', d: 'c', v: 3 },
];
const uploadEdgesAndNodes = [
  { s: 'a', d: 'b', v1: 2 },
  { s: 'b', d: 'c', v1: 3 },
];
const uploadNodes = [
  { n: 'a', v2: 2 },
  { n: 'b', v2: 4 },
];

export const UploadEdges = {
  render: (args) => (
    <Graphistry
      {...defaultSettings}
      play={1}
      apiKey={'PUT_KEY_HERE'}
      bindings={uploadBindings}
      edges={uploadEdges}
      {...args}
    />
  ),
};

export const UploadEdgesAndNodes = {
  render: (args) => (
    <Graphistry
      {...defaultSettings}
      play={1}
      apiKey="PUT_KEY_HERE"
      bindings={uploadBindings}
      edges={uploadEdgesAndNodes}
      nodes={uploadNodes}
      {...args}
    />
  ),
};
