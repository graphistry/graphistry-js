import React from 'react';
import { createRoot } from 'react-dom/client';
import '@graphistry/client-api-react/assets/index.css';
import './style.css';
import { GraphistryProvider, useFilters, useGraphistry, useSelection } from '@graphistry/client-api-react/hooks';

function SelectionControls() {
    const graph = useGraphistry();
    const { selection, error } = useSelection();
    const filters = useFilters();
    return (
        <section className="selection-controls" aria-live="polite">
            <p>{error ? 'Selection unavailable' : selection ? `${selection.point.length} points selected` : 'Waiting for a selection'}</p>
            <button type="button" disabled={!graph} onClick={() => filters.addFilter('degree > 1')}>Filter graph</button>
        </section>
    );
}

function App() {
    return (
        <main className="dashboard">
            <header className="dashboard-header">
                <h1>Graphistry React TypeScript</h1>
                <p>React 18, Vite, TypeScript, and the Graphistry hooks API</p>
            </header>
            <GraphistryProvider
                dataset="Miserables"
                graphistryHost="https://hub.graphistry.com"
                containerStyle={{ height: 640, minHeight: 640 }}
                iframeStyle={{ height: 640, minHeight: 640 }}
            >
                <SelectionControls />
            </GraphistryProvider>
        </main>
    );
}

createRoot(document.getElementById('root')!).render(<App />);
