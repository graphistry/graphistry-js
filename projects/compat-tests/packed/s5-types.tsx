import React from 'react';
import DefaultGraphistryReact, {
    Client,
    ClientPKey,
    ETLUploader,
    Graphistry,
    REACT_SETTING_NAMES,
    URL_PARAM_NAMES,
} from '@graphistry/client-api-react';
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
const axes: GraphistryProps['axes'] = [
    { r: 40 },
    { internal: true, label: 'my inner label', r: 80 },
    { label: 'bottom category', bounds: { min: 'bot min bound', max: 'bot max bound' }, y: 0, width: 100 }
];
const filters: GraphistryProps['filters'] = ['point:degree > 1', 'point:community_infomap in (4, 5, 6)'];
const exclusions: GraphistryProps['exclusions'] = ['point:degree < 0'];
const filter: GraphistryProps['filter'] = 'point:degree > 1';
const exclusion: GraphistryProps['exclusion'] = 'point:degree < 0';
const defaultGraphistry: typeof Graphistry = DefaultGraphistryReact.Graphistry;
const defaultClient: typeof Client = DefaultGraphistryReact.Client;
type DefaultKeys = keyof typeof DefaultGraphistryReact;
type NamedRuntimeKeys =
    | 'Client' | 'ClientPKey' | 'ETLUploader' | 'Graphistry'
    | 'REACT_SETTING_NAMES' | 'URL_PARAM_NAMES';
type DefaultHasNoExtras = Exclude<DefaultKeys, NamedRuntimeKeys> extends never ? true : false;
type NamedHaveNoExtras = Exclude<NamedRuntimeKeys, DefaultKeys> extends never ? true : false;
type DefaultParity = DefaultHasNoExtras & NamedHaveNoExtras;
const defaultParity: DefaultParity = true;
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
void [view, client, uploader, setting, param, unusedChildren, selectionOptions, invalidSelectionOptions];
// @ts-expect-error filter settings accept strings or readonly string arrays
const invalidFilters: GraphistryProps['filters'] = true;
// @ts-expect-error filter settings reject numeric tokens
const invalidFilterNumbers: GraphistryProps['filters'] = [1];
// @ts-expect-error singular filter settings accept only one expression string
const invalidFilterArray: GraphistryProps['filter'] = ['point:degree > 1'];
// @ts-expect-error singular exclusions accept only one expression string
const invalidExclusionArray: GraphistryProps['exclusion'] = ['point:degree < 0'];
// @ts-expect-error plural exclusions reject numeric tokens
const invalidExclusionNumbers: GraphistryProps['exclusions'] = [1];
const encodeAxisRows: GraphistryProps['encodeAxis'] = [
    { x: 'degree', y: 'betweenness' }
];
const encodeAxisRowsObject: GraphistryProps['encodeAxis'] = {
    rows: [{ x: 'degree', y: 'betweenness' }]
};
const encodeAxisLegacy: GraphistryProps['encodeAxis'] = { x: 'degree', y: 'betweenness' };
const encodeAxisReset: GraphistryProps['encodeAxis'] = null;
const encodePointSize: GraphistryProps['encodePointSize'] = ['betweenness', { min: 0, max: 10 }];
const encodePointColor: GraphistryProps['encodePointColor'] = [
    'kind', 'categorical', { categorical: { fixed: { a: 'red' }, other: 'blue' } }
];
const encodeEdgeColor: GraphistryProps['encodeEdgeColor'] = 'weight';
const encodePointIcon: GraphistryProps['encodePointIcon'] = [
    'kind', { categorical: { fixed: { a: 'circle' } } }
];
const encodePointIcons: GraphistryProps['encodePointIcons'] = 'kind';
const encodeEdgeIcon: GraphistryProps['encodeEdgeIcon'] = [
    'kind', { categorical: { fixed: { a: 'square' } } }
];
const encodeEdgeIcons: GraphistryProps['encodeEdgeIcons'] = 'kind';
// @ts-expect-error encodeAxis rejects booleans
const invalidEncodeAxisBoolean: GraphistryProps['encodeAxis'] = true;
// @ts-expect-error encodeAxis rejects bare numbers
const invalidEncodeAxisNumber: GraphistryProps['encodeAxis'] = 1;
// @ts-expect-error point-size encoding rejects bare booleans
const invalidEncodePointSize: GraphistryProps['encodePointSize'] = true;
// @ts-expect-error point-color encoding rejects bare booleans
const invalidEncodePointColor: GraphistryProps['encodePointColor'] = true;
// @ts-expect-error point icons reject bare booleans
const invalidEncodePointIcons: GraphistryProps['encodePointIcons'] = true;
void [
    axes, filters, exclusions, filter, exclusion, defaultGraphistry, defaultClient, defaultParity,
    invalidFilters, invalidFilterNumbers, invalidFilterArray, invalidExclusionArray, invalidExclusionNumbers,
    encodeAxisRows, encodeAxisRowsObject, encodeAxisLegacy, encodeAxisReset,
    encodePointSize, encodePointColor, encodeEdgeColor,
    encodePointIcon, encodePointIcons, encodeEdgeIcon, encodeEdgeIcons,
    invalidEncodeAxisBoolean, invalidEncodeAxisNumber,
    invalidEncodePointSize, invalidEncodePointColor, invalidEncodePointIcons
];
