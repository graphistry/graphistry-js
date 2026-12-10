import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@graphistry/client-api-react/assets/index.css';
import './style.css';
import { GraphistryProvider, useFilters, useGraphistry, useSelection } from '@graphistry/client-api-react/hooks';
import { selectionUpdates } from '@graphistry/client-api-react';

(window as unknown as Window & { graphistrySelectionUpdates: typeof selectionUpdates }).graphistrySelectionUpdates = selectionUpdates;

type SelectedElement = { kind: 'point' | 'edge'; value: unknown; index: number };

function displayId(value: unknown): string {
    if (typeof value === 'string') return value;
    try {
        return JSON.stringify(value) ?? String(value);
    } catch {
        return String(value);
    }
}

function SelectionControls() {
    const graph = useGraphistry();
    const { selection, error } = useSelection();
    const filters = useFilters();
    const [filtered, setFiltered] = useState(false);
    const selectedElements: SelectedElement[] = [
        ...(selection?.point ?? []).map((value, index) => ({ kind: 'point' as const, value, index })),
        ...(selection?.edge ?? []).map((value, index) => ({ kind: 'edge' as const, value, index }))
    ];

    const applyFilter = () => {
        if (!graph) return;
        filters.addFilter('point:degree > 1');
        setFiltered(true);
    };
    const resetFilters = () => {
        if (!graph) return;
        filters.resetFilters();
        setFiltered(false);
    };
    const focusElement = (element: SelectedElement) => {
        if (!graph) return;
        graph.setSelectionExternal({
            point: element.kind === 'point' ? [element.value] : [],
            edge: element.kind === 'edge' ? [element.value] : []
        });
    };

    return (
        <section className="dashboard-panels" aria-label="Graph dashboard controls">
            <div className="selection-panel">
                <div className="panel-heading">
                    <div>
                        <h2>Selection</h2>
                        <p aria-live="polite">{error ? 'Selection updates are unavailable.' : selectedElements.length ? `${selectedElements.length} graph elements selected` : 'Select points or edges in the graph to populate this table.'}</p>
                    </div>
                    <span className="connection-state">{graph ? 'Connected' : 'Connecting'}</span>
                </div>
                <div className="selection-table-wrap">
                    <table>
                        <thead><tr><th scope="col">Type</th><th scope="col">Graph ID</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
                        <tbody>
                            {selectedElements.length ? selectedElements.map((element) => (
                                <tr key={`${element.kind}-${element.index}-${displayId(element.value)}`}>
                                    <td>{element.kind === 'point' ? 'Point' : 'Edge'}</td>
                                    <td><code>{displayId(element.value)}</code></td>
                                    <td><button className="table-action" type="button" disabled={!graph} onClick={() => focusElement(element)}>Select in graph</button></td>
                                </tr>
                            )) : <tr><td className="empty-selection" colSpan={3}>No selected elements</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>
            <div className="filter-panel">
                <div>
                    <h2>Filters</h2>
                    <p>{filtered ? 'Showing nodes with degree greater than one.' : 'Apply a sample graph filter or reset it.'}</p>
                </div>
                <div className="filter-controls" aria-label="Graph filters">
                    <button type="button" disabled={!graph || filtered} onClick={applyFilter}>Filter graph</button>
                    <button className="secondary" type="button" disabled={!graph || !filtered} onClick={resetFilters}>Reset filters</button>
                </div>
            </div>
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
                showSplashScreen={true}
                containerStyle={{ height: 640, minHeight: 640 }}
                iframeStyle={{ height: 640, minHeight: 640 }}
            >
                <SelectionControls />
            </GraphistryProvider>
        </main>
    );
}

createRoot(document.getElementById('root')!).render(<App />);
