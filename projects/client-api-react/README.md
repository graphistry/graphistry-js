# `@graphistry/client-api-react`

React components and hooks for embedding and interacting with Graphistry visualizations in the browser. Upload data that requires credentials from a trusted server with `@graphistry/node-api`.

```sh
npm install @graphistry/client-api-react
```

## Dashboard with selection table

```jsx
// docs-example: react-dashboard
import React from 'react';
import { GraphistryProvider, useSelection } from '@graphistry/client-api-react/hooks';

function SelectionTable() {
  const { selection, error } = useSelection({ withColumns: true, pageSize: 100 });
  const selected = selection?.point ?? [];
  if (error) return <p>Selection is unavailable.</p>;

  return <table>
    <thead><tr><th>#</th><th>Selected node</th></tr></thead>
    <tbody>{selected.map((node, index) =>
      <tr key={index}><td>{index + 1}</td><td>{String(node)}</td></tr>
    )}</tbody>
  </table>;
}

export function Dashboard() {
  return <GraphistryProvider dataset="Miserables" graphistryHost="https://hub.graphistry.com">
    <SelectionTable />
  </GraphistryProvider>;
}
```

The hooks entry point is `@graphistry/client-api-react/hooks` and was added in the release recorded in [CHANGELOG.md](https://github.com/graphistry/graphistry-js/blob/master/CHANGELOG.md). `GraphistryProvider` owns the iframe setup; `useGraphistry`, `useSelection`, `useLabels`, `usePlayComplete`, and `useFilters` share that connection and clean up their subscriptions. `useSelection` accepts `withColumns` and `pageSize`; keep one live selection hook per frame and mount it with the option set you need. Selection updates require the server feature flag `flag_unsafe_jsapi_export_row`.

The root `onSelectionUpdate` callback receives a `SelectionUpdate` as its second argument. `onLabelsUpdate` receives a `{ change: LabelEvent }` or `{ exit: LabelEvent }` payload. `selectionUpdateOptions` accepts `withColumns` and `pageSize` (`number | null`).

The `showPointsOfInterestLabels` prop is deprecated and currently has no runtime effect; the component does not read it.

The root component remains available for simpler embeds:

```jsx
import { Graphistry } from '@graphistry/client-api-react';

export function App() {
  return <Graphistry dataset="Miserables" graphistryHost="https://hub.graphistry.com" />;
}
```


## Upload data

Graph and node arrays are compared shallowly: a new array with the same row objects does not trigger a re-upload; new row objects do. Keep edges, nodes, and bindings references stable across unrelated renders (module constants or useMemo). Changing a graph reference or connection prop cancels the in-flight upload and starts a replacement.


## Settings and compatibility

The package exports frozen `REACT_SETTING_NAMES` and `URL_PARAM_NAMES` arrays. React 16.8.6 and newer are supported. CI checks React 16.14, 17, 18 StrictMode, and 19 StrictMode. See the [compatibility fixtures](https://github.com/graphistry/graphistry-js/blob/master/projects/compat-tests/README.md) for the current matrix. The `/hooks` subpath has import/require type declarations; use a TypeScript resolver that honors package exports, such as `node16`, `nodenext`, or `bundler`.

Use the correctly spelled `neighborhoodHighlight` and `neighborhoodHighlightHops` props. Historical `neighbhorhoodHighlight` spellings remain supported with warnings. The `apiKey` prop is deprecated; do not put credentials in browser props or bundles.

See the [React reference](https://github.com/graphistry/graphistry-js/blob/master/projects/client-api-react/REFERENCE.md) for disconnect callback semantics, pre-connection hook values, icon alias precedence, option merging, standalone bundles, and legacy Less styles.

## Security and more information

Never put Graphistry credentials in browser code, HTML, public build variables, or bundles. React embeds an authorized visualization; it is not a credentialed upload client. See [Secure architecture](https://github.com/graphistry/graphistry-js/blob/master/docs/SECURE_ARCHITECTURE.md), the [Storybook examples](https://graphistry.github.io/graphistry-js/), and the [React story source](https://github.com/graphistry/graphistry-js/blob/master/projects/client-api-react/src/stories/Graphistry.stories.jsx).
