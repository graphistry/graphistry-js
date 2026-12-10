# Graphistry's Client API React Component

## Automatically upload and visualize datasets using React, powered by Graphistry's GPU graph visualization infrastructure.

### Install

`npm install @graphistry/client-api-react`

### Usage

```javascript
import React from 'react';
import ReactDOM from 'react-dom';

import { Graphistry } from '@graphistry/client-api-react';
//... Specify bundle format when default is incompatible: @graphistry/client-api-react/dist/index.{esm,cjs,iife}.js

import '@graphistry/client-api-react/assets/index.less';

ReactDOM.render(
    <Graphistry dataset='Miserables'
                graphistryHost='https://hub.graphistry.com'/>,
    document.getElementById('react-root')
);

```
### Selection updates

The `onSelectionUpdate` callback (backed by `selectionUpdates`) requires the server feature flag `flag_unsafe_jsapi_export_row`; without it, the server rejects the subscription and no updates arrive. The root callback and `useSelection` share one upstream selection subscription per iframe path. Live options merge (`withColumns` is true if any subscriber requests it; upstream `pageSize` is the maximum requested), then each subscriber receives its own page-size slice and requested columns. Changing the merged options re-subscribes the path. Late label subscribers receive the current labels snapshot. `usePlayComplete` shares the labels protocol stream and only reports completions that occur after it subscribes, including after frame reloads.

`onSelectionUpdate` receives a `SelectionUpdate` as its second argument. `onLabelsUpdate` receives a `{ change: LabelEvent }` or `{ exit: LabelEvent }` payload. `selectionUpdateOptions` accepts `withColumns` and `pageSize` (`number | null`).

The `showPointsOfInterestLabels` prop is deprecated and currently has no runtime effect; the component does not read it.

### Public setting and URL names

The package exports frozen `REACT_SETTING_NAMES` and `URL_PARAM_NAMES` arrays. The first lists supported React setting props, including both singular and plural point/edge icon encoders. When both an icon prop spelling and its alias are supplied, the singular spelling takes precedence. The historical `neighbhorhoodHighlight` and `neighbhorhoodHighlightHops` props remain supported with deprecation warnings; use the correctly spelled neighborhood props. The second lists the fixed Hub URL option names used by the component; arbitrary `queryParamExtra` keys are not included.

### Additional React examples

* API: [Interactive storybook](https://graphistry.github.io/graphistry-js/)
* Compatibility examples: [private packed-consumer and React fixtures](../compat-tests/README.md)

### Versions

* `@graphistry/client-api-react` wraps `@graphistry/client-api`, so use aligned package versions.
* The external React dependency supports React 16.8.6+ (including the React 16.14 fixture), 17, 18, and 19. CI covers 16.14, 17, 18 StrictMode, and 19 StrictMode.
* React 19's JSX runtime does not apply function-component `defaultProps`; this package resolves its documented defaults inside the component so React 19 receives the same defaults as earlier supported versions. Fixes #198.
* The package license is Apache-2.0, matching the repository license.
* You can use multiple module formats: `@graphistry/client-api-react` (default) or pick a specific format via `@graphistry/client-api-react/dist/index.{esm,cjs,iife}.js`.
* You can also use the library standalone, where React is already inlined: `@graphistry/client-api-react/dist/index.full.{esm,cjs,iife}.js`.

## React hooks (React 16.8.6+)

The optional `@graphistry/client-api-react/hooks` subpath provides a context around the existing
`Graphistry` embed and protocol-v1 subscriptions. The package root remains compatible with its
existing React peer range; the hooks require React 16.8.6 or newer.

```jsx
import { GraphistryProvider, useGraphistry, useSelection, useFilters } from '@graphistry/client-api-react/hooks';

function SelectionPanel() {
  const graph = useGraphistry();
  const { selection, error } = useSelection();
  const filters = useFilters();

  if (error) return <p>Selection unavailable</p>;
  return <button disabled={!graph || !selection} onClick={() => filters.addFilter("degree > 1")}>
    Filter selected graph
  </button>;
}

export function App() {
  return (
    <GraphistryProvider dataset="Miserables" graphistryHost="https://hub.graphistry.com">
      <SelectionPanel />
    </GraphistryProvider>
  );
}
```

`useGraphistry()` returns `null` until the iframe connects and immediately when the embed URL changes. `useSelection()`, `useLabels()`, and
`usePlayComplete()` subscribe to the current connected graph and release their subscriptions when
the graph changes or the consuming component unmounts. Keep one live `useSelection()` subscription per frame and mount it with the option set you need; multiple option sets are not independently subscribed in this release. `useFilters()` returns bound filter and
exclusion commands; they return `undefined` until the client is connected. The provider keeps
iframe setup and origin pinning in `@graphistry/client-api`; the hooks do not open their own
`postMessage` channel. The root `<Graphistry>` component accepts `onClientAPIDisconnected`;
`GraphistryProvider` forwards the same prop. It runs for a real iframe detach, URL replacement,
or unmount. It may run before `onClientAPIConnected` and may run twice across a detach sequence,
so callbacks should be safe to repeat. Initialization-operation errors do not count as a disconnect.
The hook context is cleared before the callback runs.

The `/hooks` import is a `package.json` `exports` subpath. Use a Node/TypeScript resolver that honors package exports (such as `node16`, `nodenext`, or `bundler`); the import and require conditions map to the matching `.d.mts` and `.d.ts` declarations, and `typesVersions` preserves the `hooks` type path for compatible TypeScript resolvers.
