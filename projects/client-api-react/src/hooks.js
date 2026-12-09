import PropTypes from 'prop-types';
import React, { createContext, forwardRef, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Graphistry } from '@graphistry/client-api-react';
import { playUpdates, selectionUpdates, subscribeLabels } from '@graphistry/client-api';

const OUTSIDE_PROVIDER = Symbol('outside GraphistryProvider');
const GraphistryContext = createContext(OUTSIDE_PROVIDER);

/**
 * Render a Graphistry visualization and make its connected client state available to descendants.
 * All iframe messaging remains owned by client-api's protocol-v1 connection, which pins the
 * accepted frame origin. This provider intentionally does not create a second messaging channel.
 */
export const GraphistryProvider = forwardRef(function GraphistryProvider(
    { children, onClientAPIConnected, ...graphistryProps }, ref
) {
    const [graph, setGraph] = useState(null);
    const handleConnected = useCallback((nextGraph) => {
        setGraph(nextGraph);
        if (onClientAPIConnected) onClientAPIConnected(nextGraph);
    }, [onClientAPIConnected]);
    const handleDisconnected = useCallback(() => setGraph(null), []);

    return (
        <GraphistryContext.Provider value={graph}>
            <>
                <Graphistry
                    {...graphistryProps}
                    ref={ref}
                    onClientAPIConnected={handleConnected}
                    onClientAPIDisconnected={handleDisconnected}
                />
                {children}
            </>
        </GraphistryContext.Provider>
    );
});

/** Return the connected GraphistryState, or null while the iframe is connecting. */
export function useGraphistry() {
    const graph = useContext(GraphistryContext);
    if (graph === OUTSIDE_PROVIDER) {
        throw new Error('useGraphistry must be used inside a GraphistryProvider');
    }
    return graph;
}

/** Subscribe to protocol-v1 selection updates; the subscription is released on change/unmount. */
export function useSelection(options) {
    const graph = useGraphistry();
    const { withColumns = false, pageSize = 1000 } = options || {};
    const [selection, setSelection] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        setSelection(null);
        setError(null);
        if (!graph) return undefined;
        const subscription = selectionUpdates(graph, { withColumns, pageSize }).subscribe({
            next: setSelection,
            error: setError
        });
        return () => subscription.unsubscribe();
    }, [graph, withColumns, pageSize]);

    return { selection, error };
}

/** Subscribe to label change/exit events and release the subscription on change/unmount. */
export function useLabels() {
    const graph = useGraphistry();
    const [labels, setLabels] = useState({ change: null, exit: null, error: null });

    useEffect(() => {
        setLabels({ change: null, exit: null, error: null });
        if (!graph) return undefined;
        const subscription = subscribeLabels({
            g: graph,
            onChange: (change) => setLabels((value) => ({ ...value, change })),
            onExit: (exit) => setLabels((value) => ({ ...value, exit })),
            onError: (error) => setLabels((value) => ({ ...value, error }))
        });
        return () => subscription.unsubscribe();
    }, [graph]);

    return labels;
}

/** Subscribe to graph simulation completion events and release on change/unmount. */
export function usePlayComplete() {
    const graph = useGraphistry();
    const [completion, setCompletion] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        setCompletion(null);
        setError(null);
        if (!graph) return undefined;
        const subscription = playUpdates(graph).subscribe({
            next: setCompletion,
            error: setError
        });
        return () => subscription.unsubscribe();
    }, [graph]);

    return { completion, error };
}

/** Return filter/exclusion commands bound to the current connected client. */
export function useFilters() {
    const graph = useGraphistry();
    return useMemo(() => ({
        addFilter: (...args) => graph?.addFilter(...args),
        addFilters: (...args) => graph?.addFilters(...args),
        resetFilters: (...args) => graph?.resetFilters(...args),
        addExclusion: (...args) => graph?.addExclusion(...args),
        addExclusions: (...args) => graph?.addExclusions(...args),
        resetExclusions: (...args) => graph?.resetExclusions(...args)
    }), [graph]);
}

GraphistryProvider.propTypes = {
    children: PropTypes.node,
    onClientAPIConnected: PropTypes.func
};
