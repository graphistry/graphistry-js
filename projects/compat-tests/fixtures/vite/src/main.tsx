import React from 'react';
import { createRoot } from 'react-dom/client';
import { GraphistryProvider, useFilters, useGraphistry, useSelection } from '@graphistry/client-api-react/hooks';

function SelectionControls() {
    const graph = useGraphistry();
    const { selection, error } = useSelection();
    const filters = useFilters();
    return (
        <section aria-live="polite">
            <p>{error ? 'Selection unavailable' : selection ? `${selection.point.length} points selected` : 'Waiting for a selection'}</p>
            <button type="button" disabled={!graph} onClick={() => filters.addFilter('degree > 1')}>Filter graph</button>
        </section>
    );
}

function App() {
    return (
        <GraphistryProvider dataset="Miserables" graphistryHost="https://hub.graphistry.com">
            <SelectionControls />
        </GraphistryProvider>
    );
}

createRoot(document.getElementById('root')!).render(<App />);
