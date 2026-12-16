import type { Observable as RxObservable, OperatorFunction, Subscription } from 'rxjs';

export type GraphType = 'point' | 'edge';
export type GraphistryApiSetting =
  | 'showToolbar' | 'pruneOrphans' | 'showArrows' | 'background' | 'edgeOpacity' | 'edgeSize'
  | 'edgeCurvature' | 'pointOpacity' | 'pointSize' | 'neighborhoodHighlight' | 'neighborhoodHighlightHops'
  | 'neighbhorhoodHighlight' | 'neighbhorhoodHighlightHops' | 'zoom' | 'center' | 'labelOpacity'
  | 'labelEnabled' | 'labelPropertiesEnabled' | 'labelInspectorEnabled' | 'labelShowActions' | 'labelPOI'
  | 'labelLabelPOI' | 'labelPOIMax' | 'labelHighlightEnabled' | 'labelColor' | 'labelBackground'
  | 'precisionVsSpeed' | 'gravity' | 'scalingRatio' | 'edgeInfluence' | 'strongGravity' | 'dissuadeHubs'
  | 'linLog' | 'lockedX' | 'lockedY' | 'lockedR';
export type Variation = 'categorical' | 'continuous';
export type GraphistryOperator = OperatorFunction<GraphistryStateData, GraphistryStateData>;
export type CategoricalValueMapping<T> = { fixed?: Readonly<Record<string, T>>; other?: T };
export type ValueMapping<T> =
  | Readonly<Record<string, T>>
  | { categorical?: CategoricalValueMapping<T>; continuous?: { min?: number; max?: number }; min?: number; max?: number };
export type ColorMapping = readonly string[] | ValueMapping<string>;
export type SizeMapping = ValueMapping<number>;
export type IconMapping = ValueMapping<string>;
export type EncodingOption = string | readonly [string, Variation?, ColorMapping?];
export type SizeEncodingOption = string | readonly [string, SizeMapping];
export type IconOption = string | readonly [string, IconMapping];
export type AxisRow = Readonly<Record<string, unknown>>;
export type AxisConfiguration = readonly AxisRow[] | { rows?: readonly AxisRow[]; x?: unknown; y?: unknown; z?: unknown };
export type PanelName = 'filters' | 'exclusions' | 'scene' | 'labels' | 'layout' | 'none';
export type SelectionUpdate = { point: readonly (string | number)[]; edge: readonly (string | number)[]; [key: string]: unknown };
export type LabelEvent = { id?: string | number; tag?: string; pageX?: number; pageY?: number; [key: string]: unknown };
export type GraphistryCallback<T = unknown> = (error: Error | null, result?: T) => void;

export interface GraphistryJSOptions {
  /** Exact origin required for init messages; omitted to learn and pin the first accepted origin. */
  expectedOrigin?: string;
}

export interface GraphistryModels {
  model: unknown;
  view: unknown;
  workbook: unknown;
}

type ChainMethodParams = {
  encodeColor: Parameters<typeof encodeColor>;
  resetColor: Parameters<typeof resetColor>;
  encodePointColor: Parameters<typeof encodePointColor>;
  resetPointColor: Parameters<typeof resetPointColor>;
  encodeEdgeColor: Parameters<typeof encodeEdgeColor>;
  resetEdgeColor: Parameters<typeof resetEdgeColor>;
  encodeAxis: Parameters<typeof encodeAxis>;
  encodeIcons: Parameters<typeof encodeIcons>;
  resetIcons: Parameters<typeof resetIcons>;
  encodePointIcons: Parameters<typeof encodePointIcons>;
  encodeEdgeIcons: Parameters<typeof encodeEdgeIcons>;
  resetEdgeIcons: Parameters<typeof resetEdgeIcons>;
  encodeSize: Parameters<typeof encodeSize>;
  resetSize: Parameters<typeof resetSize>;
  encodePointSize: Parameters<typeof encodePointSize>;
  resetPointSize: Parameters<typeof resetPointSize>;
  togglePanel: Parameters<typeof togglePanel>;
  toggleClustering: Parameters<typeof toggleClustering>;
  encodeDefaultIcons: Parameters<typeof encodeDefaultIcons>;
  encodeDefaultPointIcons: Parameters<typeof encodeDefaultPointIcons>;
  encodeDefaultEdgeIcons: Parameters<typeof encodeDefaultEdgeIcons>;
  encodeDefaultSize: Parameters<typeof encodeDefaultSize>;
  encodeDefaultPointSize: Parameters<typeof encodeDefaultPointSize>;
  encodeDefaultEdgeSize: Parameters<typeof encodeDefaultEdgeSize>;
  encodeDefaultColor: Parameters<typeof encodeDefaultColor>;
  encodeDefaultPointColor: Parameters<typeof encodeDefaultPointColor>;
  encodeDefaultEdgeColor: Parameters<typeof encodeDefaultEdgeColor>;
  toggleInspector: Parameters<typeof toggleInspector>;
  toggleTimebars: Parameters<typeof toggleTimebars>;
  toggleHistograms: Parameters<typeof toggleHistograms>;
  tickClustering: Parameters<typeof tickClustering>;
  autocenter: Parameters<typeof autocenter>;
  getCurrentWorkbook: Parameters<typeof getCurrentWorkbook>;
  saveWorkbook: Parameters<typeof saveWorkbook>;
  toggleToolbar: Parameters<typeof toggleToolbar>;
  addFilter: Parameters<typeof addFilter>;
  addFilters: Parameters<typeof addFilters>;
  resetFilters: Parameters<typeof resetFilters>;
  addExclusion: Parameters<typeof addExclusion>;
  addExclusions: Parameters<typeof addExclusions>;
  resetExclusions: Parameters<typeof resetExclusions>;
  setSelectionExternal: Parameters<typeof setSelectionExternal>;
  setHighlightExternal: Parameters<typeof setHighlightExternal>;
  updateSetting: Parameters<typeof updateSetting>;
  updateZoom: Parameters<typeof updateZoom>;
};
type ChainMethodName = keyof ChainMethodParams;

/** Observable-chain methods added by graphistryJS to each stream and emitted state. */
export type GraphistryStateChain =
  { [K in ChainMethodName]: (...args: ChainMethodParams[K]) => Subscription }
  & { [K in ChainMethodName as `${K}CB`]: (...args: [...ChainMethodParams[K], cb?: GraphistryCallback<GraphistryStateData>]) => Subscription }
  & {
    labelUpdates(g?: GraphistryStateData): RxObservable<RxObservable<LabelEvent>>;
    subscribeLabels(options: { g: GraphistryStateData; onChange?: (event: LabelEvent) => void; onExit?: (event: LabelEvent) => void; onError?: (error: unknown) => void }): Subscription;
    selectionUpdates(g: GraphistryStateData, options?: { withColumns?: boolean; pageSize?: number | null }): RxObservable<SelectionUpdate>;
    playUpdates(g: GraphistryStateData): RxObservable<unknown>;
  };

export interface GraphistryStateData {
  subscriptionAPIVersion: number;
  iFrame: HTMLIFrameElement;
  models: GraphistryModels;
  result: unknown;
  targetOrigin: string;
  expectedOrigin?: string;
  workbook: unknown;
  view: unknown;
  clone(): GraphistryStateData;
  updateStateWithResult(result: unknown): GraphistryStateData;
}

export interface GraphistryState extends GraphistryStateData, GraphistryStateChain {}

export interface GraphistryLegacyObservable<T> extends RxObservable<T> {
  do(effect: (value: T) => unknown): GraphistryLegacyObservable<T>;
  map<R>(project: (value: T, index: number) => R): GraphistryLegacyObservable<R>;
  switchMap<R>(project: (value: T, index: number) => RxObservable<R>): GraphistryLegacyObservable<R>;
}

export interface GraphistryStream extends RxObservable<GraphistryState>, GraphistryStateChain {
  do(effect: (value: GraphistryState) => unknown): GraphistryLegacyObservable<GraphistryState>;
  map<T>(project: (value: GraphistryState, index: number) => T): RxObservable<T>;
  switchMap<T>(project: (value: GraphistryState, index: number) => RxObservable<T>): RxObservable<T>;
}

export declare class Dataset { constructor(...args: any[]); [key: string]: any; }
export declare class File { constructor(...args: any[]); [key: string]: any; }
export declare class EdgeFile { constructor(...args: any[]); [key: string]: any; }
export declare class NodeFile { constructor(...args: any[]); [key: string]: any; }
export declare class Client {
  constructor(username: string, password: string, org?: string, protocol?: string, host?: string, clientProtocolHostname?: string, version?: string);
  version: string;
  [key: string]: any;
}
export declare class ClientPKey {
  constructor(personalKeyId: string, personalKeySecret: string, org?: string, protocol?: string, host?: string, clientProtocolHostname?: string, version?: string);
  version: string;
  [key: string]: any;
}

export declare function makeCaller(modelName: 'view' | 'workbook', ...args: any[]): GraphistryOperator;
export declare function makeCallerJSON(modelName: 'view' | 'workbook', ...args: any[]): GraphistryOperator;
export declare function makeGetter(modelName: 'view' | 'workbook', ...args: any[]): GraphistryOperator;
export declare function makeGetterJSON(modelName: 'view' | 'workbook', ...args: any[]): GraphistryOperator;
export declare function makeSetterWithModel(modelName: 'view' | 'workbook', valuesFromModel: (model: unknown) => readonly unknown[]): GraphistryOperator;
export declare function makeSetter(modelName: 'view' | 'workbook', ...values: unknown[]): GraphistryOperator;
export declare function encodeColor(graphType?: GraphType, attribute?: string | null, variation?: Variation, colorsOrMapping?: ColorMapping): GraphistryOperator;
export declare function resetColor(graphType?: GraphType): GraphistryOperator;
export declare function encodePointColor(options?: EncodingOption): GraphistryOperator;
export declare function resetPointColor(): GraphistryOperator;
export declare function encodeEdgeColor(options?: EncodingOption): GraphistryOperator;
export declare function resetEdgeColor(): GraphistryOperator;
export declare function encodeAxis(axis?: AxisConfiguration | null): GraphistryOperator;
export declare function encodeIcons(graphType?: GraphType, attribute?: string, mapping?: IconMapping): GraphistryOperator;
export declare function resetIcons(graphType?: GraphType): GraphistryOperator;
export declare function encodePointIcons(options?: IconOption): GraphistryOperator;
export declare function resetPointIcons(): GraphistryOperator;
export declare function encodeEdgeIcons(options?: IconOption): GraphistryOperator;
export declare function resetEdgeIcons(): GraphistryOperator;
export declare function encodeSize(graphType?: GraphType, attribute?: string, mapping?: SizeMapping): GraphistryOperator;
export declare function resetSize(graphType?: GraphType): GraphistryOperator;
export declare function encodePointSize(options?: SizeEncodingOption): GraphistryOperator;
export declare function resetPointSize(): GraphistryOperator;
export declare function togglePanel(panel?: PanelName | readonly [PanelName, boolean?], turnOn?: boolean): GraphistryOperator;
export declare function toggleClustering(selected?: boolean): GraphistryOperator;
export declare function encodeDefaultIcons(graphType?: GraphType, attribute?: string, mapping?: IconMapping): GraphistryOperator;
export declare function encodeDefaultPointIcons(options?: IconOption): GraphistryOperator;
export declare function encodeDefaultEdgeIcons(options?: IconOption): GraphistryOperator;
export declare function encodeDefaultSize(graphType?: GraphType, attribute?: string, mapping?: SizeMapping): GraphistryOperator;
export declare function encodeDefaultPointSize(options?: SizeEncodingOption): GraphistryOperator;
export declare function encodeDefaultEdgeSize(options?: SizeEncodingOption): GraphistryOperator;
export declare function encodeDefaultColor(graphType?: GraphType, attribute?: string | null, variation?: Variation, colorsOrMapping?: ColorMapping): GraphistryOperator;
export declare function encodeDefaultPointColor(options?: EncodingOption): GraphistryOperator;
export declare function encodeDefaultEdgeColor(options?: EncodingOption): GraphistryOperator;
export declare function toggleInspector(turnOn?: boolean): GraphistryOperator;
export declare function toggleTimebars(turnOn?: boolean): GraphistryOperator;
export declare function toggleHistograms(turnOn?: boolean): GraphistryOperator;
export declare function tickClustering(ticks?: number): GraphistryOperator;
export declare function autocenter(percentile?: number): GraphistryOperator;
export declare function getCurrentWorkbook(): GraphistryOperator;
export declare function saveWorkbook(): GraphistryOperator;
export declare function toggleToolbar(show?: boolean): GraphistryOperator;
export declare function addFilter(expression: string): GraphistryOperator;
export declare function addFilters(expressions: string | readonly string[]): GraphistryOperator;
export declare function resetFilters(): GraphistryOperator;
export declare function addExclusion(expression: string): GraphistryOperator;
export declare function addExclusions(expressions: string | readonly string[]): GraphistryOperator;
export declare function resetExclusions(): GraphistryOperator;
export declare function setSelectionExternal(selection?: { point?: readonly (string | number)[]; edge?: readonly (string | number)[] }): GraphistryOperator;
export declare function setHighlightExternal(selection?: { point?: readonly (string | number)[]; edge?: readonly (string | number)[]; /** Currently ignored by the runtime. */ darken?: never }): GraphistryOperator;
export declare function updateSetting(name: GraphistryApiSetting, value: unknown): GraphistryOperator;
export declare function updateZoom(level: number): GraphistryOperator;
export declare function selectionUpdates(g: GraphistryStateData, options?: { withColumns?: boolean; pageSize?: number | null }): RxObservable<SelectionUpdate>;
export declare function subscribeSelections(options: { onChange: (selection: SelectionUpdate) => void; g: GraphistryStateData }): Subscription;
export declare function labelUpdates(g?: GraphistryStateData): RxObservable<RxObservable<LabelEvent>>;
export declare function subscribeLabels(options: { onChange?: (event: LabelEvent) => void; onExit?: (event: LabelEvent) => void; onError?: (error: unknown) => void; g: GraphistryStateData }): Subscription;
export declare function playUpdates(g: GraphistryStateData): RxObservable<unknown>;
/** Throws when iFrame is null (for example, when getElementById does not find the element). */
export declare function graphistryJS(iFrame: HTMLElement | null, options?: GraphistryJSOptions): GraphistryStream;
export declare const GraphistryJS: typeof graphistryJS;

export { ajax } from 'rxjs/ajax';
export { catchError, concatMap, delay, filter, first, isEmpty, last, map, mergeMap, mergeAll, scan, share, shareReplay, startWith, switchMap, take, takeLast, tap } from 'rxjs/operators';
export { forkJoin, fromEvent, Observable, of, pipe, ReplaySubject, Subject, timer } from 'rxjs';

declare const Graphistry: typeof import('./index.js');
export default Graphistry;
