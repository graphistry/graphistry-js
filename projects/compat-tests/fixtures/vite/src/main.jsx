import React from 'react';
import { createRoot } from 'react-dom/client';
import { selectionUpdates } from '@graphistry/client-api-react';
import { GraphistryProvider, useSelection } from '@graphistry/client-api-react/hooks';

function SelectionProbe() {
  useSelection({ withColumns: true, pageSize: 25 });
  return null;
}
window.graphistrySelectionUpdates = selectionUpdates;
createRoot(document.getElementById('root')).render(
  <GraphistryProvider dataset="Miserables" graphistryHost="https://hub.graphistry.com">
    <SelectionProbe />
  </GraphistryProvider>
);
