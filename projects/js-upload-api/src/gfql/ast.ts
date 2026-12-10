import { validateAst, validateAstArray, type JsonObject } from './validator.js';
export type Match = Record<string, unknown>;
export type NodeOptions = { name?: string; query?: string };
export type EdgeOptions = {
    hops?: number | null; min_hops?: number; max_hops?: number; output_min_hops?: number; output_max_hops?: number;
    label_node_hops?: string; label_edge_hops?: string; label_seeds?: boolean; to_fixed_point?: boolean;
    source_node_match?: Match; destination_node_match?: Match; source_node_query?: string; destination_node_query?: string;
    edge_query?: string; name?: string; include_zero_hop_seed?: boolean;
};
export type AstJson = JsonObject & { type: string };
export class GFQLNode {
    readonly type = 'Node';
    constructor(readonly filter_dict: Match = {}, readonly name?: string, readonly query?: string) {}
    to_json(): AstJson { const out: JsonObject = { type: this.type, filter_dict: toWire(this.filter_dict) as Match }; if (this.name !== undefined) out.name = this.name; if (this.query !== undefined) out.query = this.query; validateAst(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLEdge {
    readonly type = 'Edge';
    constructor(readonly direction: 'forward' | 'reverse' | 'undirected', readonly edge_match: Match = {}, readonly options: EdgeOptions = {}) {}
    to_json(): AstJson {
        const { hops = 1, to_fixed_point = false, ...options } = this.options;
        const ranged = ['min_hops', 'max_hops', 'output_min_hops', 'output_max_hops'].some((key) => options[key as keyof typeof options] !== undefined) || to_fixed_point;
        const serializedHops = hops === 1 && ranged ? null : hops;
        const out: JsonObject = { type: this.type, hops: serializedHops, to_fixed_point, direction: this.direction };
        if (Object.keys(this.edge_match).length) out.edge_match = toWire(this.edge_match);
        Object.assign(out, Object.fromEntries(Object.entries(options).map(([key, value]) => [key, toWire(value)]))); validateAst(out); return out as AstJson;
    }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLChain {
    readonly type = 'Chain';
    constructor(readonly chain: unknown[], readonly where?: unknown) { validateAstArray(chain.map(toWire), 'chain'); }
    to_json(): AstJson { const out: JsonObject = { type: this.type, chain: this.chain.map(toWire) }; if (this.where !== undefined) out.where = toWire(this.where); validateAst(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export type Chain = GFQLChain;
export interface ChainBuilder { (ops: unknown[], where?: unknown): GFQLChain; new (ops: unknown[], where?: unknown): GFQLChain; }
function buildChain(ops: unknown[], where?: unknown): GFQLChain { return new GFQLChain(ops, where); }
buildChain.prototype = GFQLChain.prototype;
export const chain = buildChain as ChainBuilder;
export const Chain = chain;
export class GFQLLet {
    readonly type = 'Let';
    constructor(readonly bindings: Record<string, unknown>) {}
    to_json(): AstJson { const out: JsonObject = { type: this.type, bindings: Object.fromEntries(Object.entries(this.bindings).map(([k, v]) => [k, toWire(v)])) }; validateAst(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLRef {
    readonly type = 'Ref';
    constructor(readonly ref: string, readonly chain: unknown[] = []) { validateAstArray(chain.map(toWire), 'chain'); }
    to_json(): AstJson { const out: JsonObject = { type: this.type, ref: this.ref, chain: this.chain.map(toWire) }; validateAst(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLCall {
    readonly type = 'Call';
    constructor(readonly function_name: string, readonly params: Record<string, unknown> = {}) {}
    to_json(): AstJson { const out: JsonObject = { type: this.type, function: this.function_name, params: toWire(this.params) }; validateAst(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export class GFQLRemote {
    readonly type = 'RemoteGraph';
    constructor(readonly dataset_id: string) {}
    to_json(): AstJson { const out: JsonObject = { type: this.type, dataset_id: this.dataset_id }; validateAst(out); return out as AstJson; }
    toJSON(): AstJson { return this.to_json(); }
}
export type GFQLOperation = GFQLNode | GFQLEdge | GFQLChain | GFQLLet | GFQLRef | GFQLCall | GFQLRemote | AstJson;
export function toWire(value: unknown): unknown {
    if (value && typeof value === 'object' && 'to_json' in value && typeof (value as { to_json?: unknown }).to_json === 'function') return (value as { to_json: () => unknown }).to_json();
    if (Array.isArray(value)) return value.map(toWire);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toWire(item)]));
    return value;
}
export function n(filter_dict: Match = {}, nameOrOptions: string | NodeOptions = {}, query?: string): GFQLNode {
    const name = typeof nameOrOptions === 'string' ? nameOrOptions : nameOrOptions.name;
    const resolvedQuery = typeof nameOrOptions === 'string' ? query : nameOrOptions.query;
    return new GFQLNode(filter_dict, name, resolvedQuery);
}
export function edge(direction: GFQLEdge['direction'], edge_match: Match = {}, options: EdgeOptions = {}): GFQLEdge { return new GFQLEdge(direction, edge_match, options); }
export const e_forward = (edge_match: Match = {}, options: EdgeOptions = {}): GFQLEdge => edge('forward', edge_match, options);
export const e_reverse = (edge_match: Match = {}, options: EdgeOptions = {}): GFQLEdge => edge('reverse', edge_match, options);
export const e_undirected = (edge_match: Match = {}, options: EdgeOptions = {}): GFQLEdge => edge('undirected', edge_match, options);
export const e = e_undirected;
export const let_ = (bindings: Record<string, unknown>): GFQLLet => new GFQLLet(bindings);
export { let_ as let };
export const ref = (name: string, ops: unknown[] = []): GFQLRef => new GFQLRef(name, ops);
export const call = (function_name: string, params: Record<string, unknown> = {}): GFQLCall => new GFQLCall(function_name, params);
export const remote = (dataset_id: string): GFQLRemote => new GFQLRemote(dataset_id);
export function toJSON(value: unknown): unknown { return toWire(value); }
export function fromJSON(value: unknown): AstJson { validateAst(value); return structuredClone(value) as AstJson; }
