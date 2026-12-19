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

The `onSelectionUpdate` callback (backed by `selectionUpdates`) requires the server feature flag `flag_unsafe_jsapi_export_row`; without it, the server rejects the subscription and no updates arrive.

`onSelectionUpdate` receives a `SelectionUpdate` as its second argument. `onLabelsUpdate` receives a `{ change: LabelEvent }` or `{ exit: LabelEvent }` payload. `selectionUpdateOptions` accepts `withColumns` and `pageSize` (`number | null`).

The `showPointsOfInterestLabels` prop is deprecated and currently has no runtime effect; the component does not read it.

### Public setting and URL names

The package exports frozen `REACT_SETTING_NAMES` and `URL_PARAM_NAMES` arrays. The first lists supported React setting props, including both singular and plural point/edge icon encoders. When both an icon prop spelling and its alias are supplied, the singular spelling takes precedence. The historical `neighbhorhoodHighlight` and `neighbhorhoodHighlightHops` props remain supported with deprecation warnings; use the correctly spelled neighborhood props. The second lists the fixed Hub URL option names used by the component; arbitrary `queryParamExtra` keys are not included.

### Additional React examples

* API: [Interactive storybook](https://graphistry.github.io/graphistry-js/)
* Compatibility examples: [private packed-consumer and React fixtures](../compat-tests/README.md)

### Versions

* `@graphistry/client-api-react` wraps `@graphistry/client-api`, so use aligned package versions.
* The external React dependency supports React 16.8+ (including the React 16.14 fixture), 17, 18, and 19. CI covers 16.14, 17, 18 StrictMode, and 19 StrictMode.
* React 19's JSX runtime does not apply function-component `defaultProps`; this package resolves its documented defaults inside the component so React 19 receives the same defaults as earlier supported versions. Fixes #198.
* The package license is Apache-2.0, matching the repository license.
* You can use multiple module formats: `@graphistry/client-api-react` (default) or pick a specific format via `@graphistry/client-api-react/dist/index.{esm,cjs,iife}.js`.
* You can also use the library standalone, where React is already inlined: `@graphistry/client-api-react/dist/index.full.{esm,cjs,iife}.js`.
