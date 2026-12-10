import React from 'react';
import { Client, ClientPKey, ETLUploader, Graphistry, REACT_SETTING_NAMES, URL_PARAM_NAMES } from '@graphistry/client-api-react';
import GraphistryReact from '@graphistry/client-api-react';
import type { GraphistryHandle, GraphistryLabelUpdate, GraphistryProps, SelectionUpdateOptions } from '@graphistry/client-api-react';
const props: GraphistryProps = {
    dataset: 'Miserables',
    graphistryHost: 'https://hub.graphistry.com',
    showToolbar: true,
    encodeAxis: { x: 'degree' },
    bindings: { idField: 'id', sourceField: 'source', destinationField: 'destination' },
    selectionUpdateOptions: { withColumns: true, pageSize: null },
    onSelectionUpdate: (error, value) => {
        if (!error && value) {
            const pointIds: readonly unknown[] = value.point;
            const edgeIds: readonly unknown[] = value.edge;
            void [pointIds, edgeIds];
        }
    },
    onLabelsUpdate: (error, value) => {
        if (!error && value) {
            const label: GraphistryLabelUpdate = value;
            if ('change' in label) void label.change.id;
            else void label.exit.id;
        }
    },
    showPointsOfInterestLabels: true,
};
const selectionOptions: SelectionUpdateOptions = { withColumns: false, pageSize: null };
// @ts-expect-error pageSize is numeric or null
const invalidSelectionOptions: SelectionUpdateOptions = { pageSize: 'all' };
const ref = React.createRef<GraphistryHandle>();
const view = <Graphistry {...props} ref={ref} />;
ref.current?.toggleHistograms(false);
ref.current?.tickClustering(2);
// @ts-expect-error Graphistry does not render the supplied children prop
const unusedChildren: GraphistryProps = { children: null };
const client: Client | ClientPKey | undefined = undefined;
const uploader = <ETLUploader setLoading={() => {}} setDataset={() => {}} setLoadingMessage={() => {}} />;
const setting: string | undefined = REACT_SETTING_NAMES[0];
const param: string | undefined = URL_PARAM_NAMES[0];
const defaultGraph: typeof Graphistry = GraphistryReact.Graphistry;
const defaultClient: typeof Client = GraphistryReact.Client;
void [view, client, uploader, setting, param, unusedChildren, selectionOptions, invalidSelectionOptions, defaultGraph, defaultClient];
