'use client';
import { Graphistry } from '@graphistry/client-api-react';
import { GraphistryProvider, useSelection } from '@graphistry/client-api-react/hooks';

function SelectionStatus() {
    const { selection } = useSelection();
    return <output data-hook="selection">{selection ? 'selected' : 'waiting'}</output>;
}

export default function GraphClient({ dataset }) {
    return (
        <>
            <section data-graph="component">
                <Graphistry graphistryHost="https://hub.graphistry.com" dataset={dataset} />
            </section>
            <section data-graph="provider">
                <GraphistryProvider graphistryHost="https://hub.graphistry.com" dataset={dataset}>
                    <SelectionStatus />
                </GraphistryProvider>
            </section>
        </>
    );
}
