import type * as React from 'react';
import type { AxisConfiguration, AxisRow, EncodingOption, GraphistryState, IconOption, LabelEvent, SelectionUpdate, SizeEncodingOption } from '@graphistry/client-api';

export { Client, ClientPKey } from '@graphistry/client-api';

export type GraphistrySettingName =
    | 'backgroundColor' | 'labelOpacity' | 'labelColor' | 'labelBackground'
    | 'pointSize' | 'pointStrokeWidth' | 'neighborhoodHighlight' | 'neighborhoodHighlightHops'
    | 'neighbhorhoodHighlight' | 'neighbhorhoodHighlightHops' | 'edgeCurvature' | 'edgeOpacity'
    | 'pointOpacity' | 'showArrows' | 'showCollections' | 'showLabels' | 'showToolbar'
    | 'showInspector' | 'showTimebars' | 'showHistograms' | 'pruneOrphans' | 'showLabelOnHover'
    | 'showLabelPropertiesOnHover' | 'showLabelInspector' | 'showLabelActions' | 'showPointsOfInterest'
    | 'showPointsOfInterestLabel' | 'pointsOfInterestMax' | 'linLog' | 'lockedX' | 'lockedY' | 'lockedR'
    | 'strongGravity' | 'dissuadeHubs' | 'edgeInfluence' | 'precisionVsSpeed' | 'gravity' | 'scalingRatio'
    | 'setTogglePanel' | 'ticks' | 'filters' | 'filter' | 'exclusions' | 'exclusion'
    | 'encodePointSize' | 'encodePointColor' | 'encodeEdgeColor' | 'encodeAxis'
    | 'encodePointIcon' | 'encodePointIcons' | 'encodeEdgeIcon' | 'encodeEdgeIcons';

export type GraphistrySettingValue = string | number | boolean | readonly unknown[] | Record<string, unknown>;
export interface SelectionUpdateOptions {
    withColumns?: boolean;
    pageSize?: number | null;
}
export type GraphistryLabelUpdate = { change: LabelEvent } | { exit: LabelEvent };
export type GraphistryAxis = string | AxisRow | { rows: readonly AxisRow[] } | { x?: string; y?: string; z?: string };
export type GraphistryFilterValue = string | readonly string[];
export interface GraphistryBindings {
    idField: string;
    sourceField: string;
    destinationField: string;
}
export interface GraphistryBaseProps {
    dataset?: string | null;
    graphistryHost?: string;
    apiKey?: string;
    play?: number | boolean;
    showInfo?: boolean;
    showMenu?: boolean;
    showToolbar?: boolean;
    showSplashScreen?: boolean;
    showLoadingIndicator?: boolean;
    showPointsOfInterest?: boolean;
    /** @deprecated This prop is currently ignored by the runtime. */
    showPointsOfInterestLabels?: boolean;
    allowFullScreen?: boolean;
    tolerateLoadErrors?: boolean;
    loading?: boolean;
    loadingMessage?: string;
    containerClassName?: string;
    containerStyle?: React.CSSProperties;
    containerProps?: React.HTMLAttributes<HTMLDivElement>;
    iframeClassName?: string;
    iframeStyle?: React.CSSProperties;
    iframeProps?: React.IframeHTMLAttributes<HTMLIFrameElement>;
    backgroundColor?: string;
    nodes?: readonly Record<string, unknown>[];
    edges?: readonly Record<string, unknown>[];
    bindings?: GraphistryBindings;
    type?: string;
    axes?: readonly GraphistryAxis[];
    controls?: string;
    workbook?: string;
    session?: string;
    ticks?: number;
    togglePanel?: 'filters' | 'exclusions' | 'scene' | 'labels' | 'layout' | false;
    onClientAPIConnected?: (graph: GraphistryState) => void;
    onUpdateObservableG?: (error?: Error, value?: { observable: unknown; subscription: unknown }) => void;
    onSelectionUpdate?: (error?: Error, value?: SelectionUpdate) => void;
    onLabelsUpdate?: (error?: Error, value?: GraphistryLabelUpdate) => void;
    onPlayComplete?: (error?: Error, value?: unknown) => void;
    selectionUpdateOptions?: SelectionUpdateOptions;
    queryParamExtra?: Record<string, string | number | boolean | undefined>;
}
type GraphistrySingularFilterSettings = Partial<Record<'filter' | 'exclusion', string>>;
type GraphistryPluralFilterSettings = Partial<Record<'filters' | 'exclusions', GraphistryFilterValue>>;
type GraphistryEncodingSettings = Partial<{
    encodePointSize: SizeEncodingOption;
    encodePointColor: EncodingOption;
    encodeEdgeColor: EncodingOption;
    encodeAxis: AxisConfiguration | null;
    encodePointIcon: IconOption;
    encodePointIcons: IconOption;
    encodeEdgeIcon: IconOption;
    encodeEdgeIcons: IconOption;
}>;
type GraphistryGeneralSettings = Partial<Record<
    Exclude<GraphistrySettingName,
        'filters' | 'filter' | 'exclusions' | 'exclusion'
        | 'encodePointSize' | 'encodePointColor' | 'encodeEdgeColor' | 'encodeAxis'
        | 'encodePointIcon' | 'encodePointIcons' | 'encodeEdgeIcon' | 'encodeEdgeIcons'>,
    GraphistrySettingValue
>>;
export type GraphistryProps = GraphistryBaseProps & GraphistrySingularFilterSettings & GraphistryPluralFilterSettings & GraphistryEncodingSettings & GraphistryGeneralSettings;
export type GraphistryPropsWithSettings = GraphistryProps;

export interface GraphistryHandle {
    g: GraphistryState | null;
    addFilter: (...args: unknown[]) => unknown;
    addFilters: (...args: unknown[]) => unknown;
    addExclusion: (...args: unknown[]) => unknown;
    addExclusions: (...args: unknown[]) => unknown;
    encodePointSize: (...args: unknown[]) => unknown;
    encodePointColor: (...args: unknown[]) => unknown;
    encodeEdgeColor: (...args: unknown[]) => unknown;
    encodeAxis: (...args: unknown[]) => unknown;
    encodePointIcons: (...args: unknown[]) => unknown;
    encodeEdgeIcons: (...args: unknown[]) => unknown;
    togglePanel: (...args: unknown[]) => unknown;
    toggleInspector: (...args: unknown[]) => unknown;
    toggleTimebars: (...args: unknown[]) => unknown;
    toggleHistograms: (...args: unknown[]) => unknown;
    tickClustering: (...args: unknown[]) => unknown;
    resetFilters: (...args: unknown[]) => unknown;
    resetExclusions: (...args: unknown[]) => unknown;
    setSelectionExternal: (...args: unknown[]) => unknown;
    setHighlightExternal: (...args: unknown[]) => unknown;
}
export interface ETLUploaderProps {
    dataset?: string | null;
    edges?: readonly Record<string, unknown>[];
    nodes?: readonly Record<string, unknown>[];
    bindings?: GraphistryBindings;
    setLoading: (loading: boolean) => void;
    setDataset: (dataset: string | null | undefined) => void;
    setLoadingMessage: (message: string) => void;
    apiKey?: string;
    graphistryHost?: string;
    showSplashScreen?: boolean;
}

export declare const Graphistry: React.ForwardRefExoticComponent<GraphistryProps & React.RefAttributes<GraphistryHandle>>;
export declare const ETLUploader: React.FC<ETLUploaderProps>;
export declare const REACT_SETTING_NAMES: readonly GraphistrySettingName[];
export declare const URL_PARAM_NAMES: readonly ['play', 'info', 'menu', 'splashAfter', 'dataset', 'type', 'controls', 'session', 'workbook'];

declare const GraphistryReact: {
    readonly Client: typeof import('@graphistry/client-api').Client;
    readonly ClientPKey: typeof import('@graphistry/client-api').ClientPKey;
    readonly Graphistry: typeof Graphistry;
    readonly ETLUploader: typeof ETLUploader;
    readonly REACT_SETTING_NAMES: typeof REACT_SETTING_NAMES;
    readonly URL_PARAM_NAMES: typeof URL_PARAM_NAMES;
};
export default GraphistryReact;
