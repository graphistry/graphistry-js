# Graphistry's Client API React Component

## Automatically upload and visualize datasets using React, powered by Graphistry's GPU graph visualization infrastructure.

### Install

`npm install @graphistry/client-api-react`

### Modern React 18/19 quick start

Use a named root import, `createRoot`, `StrictMode`, and a sized container:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Graphistry } from '@graphistry/client-api-react';
import '@graphistry/client-api-react/assets/index.css';

const container = document.getElementById('graphistry-root');
if (!container) throw new Error('Missing #graphistry-root mount');

createRoot(container).render(
  <StrictMode>
    <Graphistry
      dataset="Miserables"
      graphistryHost="https://hub.graphistry.com"
      containerStyle={{ width: '100%', height: 640 }}
    />
  </StrictMode>
);
```

Add the matching HTML mount:

```html
<div id="graphistry-root"></div>
```

Classic JSX compiles internally to `React.createElement`; application code does not need a runtime alias. See the [React getting started and compatibility guide](https://github.com/graphistry/graphistry-js/blob/HEAD/projects/client-api-react/REACT.md) for React 16.8.6–17 legacy mounting, runnable Node ESM/CJS checks, module formats, TypeScript resolution, SSR boundaries, and duplicate-React checks.

### Selection updates

The `onSelectionUpdate` callback (backed by `selectionUpdates`) requires the server feature flag `flag_unsafe_jsapi_export_row`; without it, the server rejects the subscription and no updates arrive.

`onSelectionUpdate` receives a `SelectionUpdate` as its second argument. `onLabelsUpdate` receives a `{ change: LabelEvent }` or `{ exit: LabelEvent }` payload. `selectionUpdateOptions` accepts `withColumns` and `pageSize` (`number | null`).

The `showPointsOfInterestLabels` prop is deprecated and currently has no runtime effect; the component does not read it.

### Public setting and URL names

The package exports frozen `REACT_SETTING_NAMES` and `URL_PARAM_NAMES` arrays. The first lists supported React setting props, including both singular and plural point/edge icon encoders. When both an icon prop spelling and its alias are supplied, the singular spelling takes precedence. The historical `neighbhorhoodHighlight` and `neighbhorhoodHighlightHops` props remain supported with deprecation warnings; use the correctly spelled neighborhood props. The second lists the fixed Hub URL option names used by the component; arbitrary `queryParamExtra` keys are not included.

### Additional React examples

* API: [Interactive storybook](https://graphistry.github.io/graphistry-js/)
* Compatibility examples: [packed-consumer and React fixtures](https://github.com/graphistry/graphistry-js/blob/HEAD/projects/compat-tests/README.md)

### Versions

* `@graphistry/client-api-react` wraps `@graphistry/client-api`, so use aligned package versions.
* The external React dependency supports React 16.8.6+ (including the React 16.14 fixture), 17, 18, and 19. CI covers 16.14, 17, 18 StrictMode, and 19 StrictMode.
* React 19's JSX runtime does not apply function-component `defaultProps`; this package resolves its documented defaults inside the component so React 19 receives the same defaults as earlier supported versions. Fixes #198.
* The package license is Apache-2.0, matching the repository license.
* You can use multiple module formats: `@graphistry/client-api-react` (default) or pick a specific format via `@graphistry/client-api-react/dist/index.{esm,cjs,iife}.js`.
* You can also use the library standalone, where React is already inlined: `@graphistry/client-api-react/dist/index.full.{esm,cjs,iife}.js`.
