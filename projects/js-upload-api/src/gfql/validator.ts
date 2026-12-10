/** Shape rules follow PyGraphistry compute/ast.py, compute/chain.py, gfql/call/validation.py and compute/predicates/*.py. */
export type JsonObject = Record<string, unknown>;
export type PredicateType =
    | 'GT' | 'LT' | 'GE' | 'LE' | 'EQ' | 'NE' | 'Between' | 'IsIn' | 'IsNA' | 'NotNA' | 'Duplicated'
    | 'Contains' | 'Startswith' | 'Endswith' | 'Match' | 'Fullmatch' | 'IsNumeric' | 'IsAlpha' | 'IsDigit'
    | 'IsLower' | 'IsUpper' | 'IsSpace' | 'IsAlnum' | 'IsDecimal' | 'IsTitle' | 'IsNull' | 'NotNull'
    | 'IsMonthStart' | 'IsMonthEnd' | 'IsQuarterStart' | 'IsQuarterEnd' | 'IsYearStart' | 'IsYearEnd' | 'IsLeapYear';
const object = (v: unknown): v is JsonObject => !!v && typeof v === 'object' && !Array.isArray(v);
const fail = (path: string, message: string): never => { throw new TypeError(`Invalid GFQL ${path}: ${message}`); };
const required = (o: JsonObject, keys: string[], path: string): void => { for (const key of keys) if (!(key in o)) fail(path, `missing '${key}'`); };
const string = (v: unknown, path: string): void => { if (typeof v !== 'string') fail(path, 'expected string'); };
const bool = (v: unknown, path: string): void => { if (typeof v !== 'boolean') fail(path, 'expected boolean'); };
const integer = (v: unknown, path: string, minimum: number): void => { if (typeof v !== 'number' || !Number.isInteger(v) || v < minimum) fail(path, `expected integer >= ${minimum}`); };
const jsonValue = (v: unknown, path: string, seen = new Set<object>()): void => {
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return;
    if (typeof v === 'number' && Number.isFinite(v)) return;
    if (Array.isArray(v)) { if (seen.has(v)) fail(path, 'cyclic value is not JSON serializable'); seen.add(v); v.forEach((item, i) => jsonValue(item, `${path}[${i}]`, seen)); seen.delete(v); return; }
    if (object(v)) { if (seen.has(v)) fail(path, 'cyclic value is not JSON serializable'); seen.add(v); for (const [key, item] of Object.entries(v)) jsonValue(item, `${path}.${key}`, seen); seen.delete(v); return; }
    fail(path, 'expected JSON-serializable value');
};
const stringOrStringList = (v: unknown, path: string): void => { if (typeof v === 'string') return; if (Array.isArray(v) && v.every((item) => typeof item === 'string')) return; fail(path, 'expected string or list of strings'); };
const nullableBool = (v: unknown, path: string): void => { if (v !== null) bool(v, path); };
function map(v: unknown, path: string): asserts v is JsonObject { if (!object(v)) fail(path, 'expected object'); }
// No-field leaves use their Python class-specific defaults in predicates/{comparison,temporal,str}.py.
const predicateNoArgs = new Set<PredicateType>([
    'IsNA', 'NotNA', 'IsNumeric', 'IsAlpha', 'IsDigit', 'IsLower', 'IsUpper', 'IsSpace', 'IsAlnum',
    'IsDecimal', 'IsTitle', 'IsNull', 'NotNull', 'IsMonthStart', 'IsMonthEnd', 'IsQuarterStart',
    'IsQuarterEnd', 'IsYearStart', 'IsYearEnd', 'IsLeapYear'
]);
export function validatePredicate(value: unknown, path = 'predicate'): asserts value is JsonObject {
    map(value, path);
    const type = value.type;
    if (typeof type !== 'string') fail(path, "missing string 'type'");
    const t = type as PredicateType;
    if (predicateNoArgs.has(t)) return;
    switch (t) {
        // Python comparison.py: ComparisonPredicate._validate_fields and its string-value mixin.
        case 'GT': case 'LT': case 'GE': case 'LE': case 'EQ': case 'NE': required(value, ['val'], path); jsonValue(value.val, `${path}.val`); return;
        // Python comparison.py: Between._validate_fields.
        case 'Between': required(value, ['lower', 'upper', 'inclusive'], path); jsonValue(value.lower, `${path}.lower`); jsonValue(value.upper, `${path}.upper`); bool(value.inclusive, `${path}.inclusive`); return;
        // Python predicates/is_in.py: IsIn._validate_fields.
        case 'IsIn': required(value, ['options'], path); if (!Array.isArray(value.options)) fail(`${path}.options`, 'expected array'); jsonValue(value.options, `${path}.options`); return;
        // Python predicates/categorical.py: Duplicated._validate_fields.
        case 'Duplicated': if ('keep' in value && !['first', 'last', false].includes(value.keep as never)) fail(`${path}.keep`, 'expected first, last, or false'); return;
        case 'Contains': case 'Match': case 'Fullmatch':
            // Python predicates/str.py: regex string predicate validators.
            required(value, ['pat', 'case', 'flags', 'na'], path); string(value.pat, `${path}.pat`); bool(value.case, `${path}.case`); integer(value.flags, `${path}.flags`, 0); nullableBool(value.na, `${path}.na`); if ('regex' in value) bool(value.regex, `${path}.regex`); return;
        case 'Startswith': case 'Endswith':
            // Python predicates/str.py: _BoundaryStringPredicate._validate_fields.
            required(value, ['pat', 'case', 'na'], path); stringOrStringList(value.pat, `${path}.pat`); bool(value.case, `${path}.case`); nullableBool(value.na, `${path}.na`); return;
        default: fail(path, `unsupported predicate type '${type}'`);
    }
}
function validateMatch(value: unknown, path: string): void {
    map(value, path);
    for (const [key, item] of Object.entries(value)) {
        if (object(item) && typeof item.type === 'string') validatePredicate(item, `${path}.${key}`);
        else jsonValue(item, `${path}.${key}`);
    }
}
export function validateAst(value: unknown, path = 'root'): asserts value is JsonObject {
    map(value, path);
    const type = value.type; string(type, `${path}.type`);
    switch (type) {
        // Python compute/ast.py: ASTNode._validate_fields.
        case 'Node':
            required(value, ['filter_dict'], path); validateMatch(value.filter_dict, `${path}.filter_dict`);
            if ('name' in value) string(value.name, `${path}.name`); if ('query' in value) string(value.query, `${path}.query`); return;
        // Python compute/ast.py: ASTEdge._validate_fields.
        case 'Edge':
            required(value, ['hops', 'to_fixed_point', 'direction'], path);
            if (value.hops !== null) integer(value.hops, `${path}.hops`, 1); bool(value.to_fixed_point, `${path}.to_fixed_point`);
            if (!['forward', 'reverse', 'undirected'].includes(value.direction as string)) fail(`${path}.direction`, 'expected forward, reverse, or undirected');
            for (const key of ['edge_match', 'source_node_match', 'destination_node_match']) if (key in value) validateMatch(value[key], `${path}.${key}`);
            for (const key of ['edge_query', 'source_node_query', 'destination_node_query', 'name', 'label_node_hops', 'label_edge_hops']) if (key in value) string(value[key], `${path}.${key}`);
            for (const key of ['min_hops', 'max_hops', 'output_min_hops', 'output_max_hops']) if (key in value && value[key] !== null) integer(value[key], `${path}.${key}`, 0);
            if (typeof value.min_hops === 'number' && typeof value.max_hops === 'number' && value.min_hops > value.max_hops) fail(path, 'min_hops cannot exceed max_hops');
            if (typeof value.output_min_hops === 'number' && typeof value.output_max_hops === 'number' && value.output_min_hops > value.output_max_hops) fail(path, 'output_min_hops cannot exceed output_max_hops');
            if (typeof value.output_min_hops === 'number' && typeof value.max_hops === 'number' && value.output_min_hops > value.max_hops) fail(path, 'output_min_hops cannot exceed max_hops');
            if (typeof value.output_max_hops === 'number' && typeof value.min_hops === 'number' && value.output_max_hops < value.min_hops) fail(path, 'output_max_hops cannot be below min_hops');
            for (const key of ['label_seeds', 'include_zero_hop_seed']) if (key in value) bool(value[key], `${path}.${key}`); return;
        // Python compute/chain.py: Chain._validate_fields.
        case 'Chain':
            required(value, ['chain'], path); const chainValue = value.chain as unknown[]; if (!Array.isArray(chainValue)) fail(`${path}.chain`, 'expected array');
            chainValue.forEach((op, i) => validateAst(op, `${path}.chain[${i}]`)); if ('where' in value) jsonValue(value.where, `${path}.where`); return;
        // Python compute/ast.py: ASTLet._validate_fields.
        case 'Let':
            required(value, ['bindings'], path); map(value.bindings, `${path}.bindings`);
            for (const [key, op] of Object.entries(value.bindings as JsonObject)) validateAst(op, `${path}.bindings.${key}`); return;
        // Python compute/ast.py: ASTRef._validate_fields.
        case 'Ref':
            required(value, ['ref', 'chain'], path); string(value.ref, `${path}.ref`); if ((value.ref as string).length === 0) fail(`${path}.ref`, 'must not be empty'); const refChain = value.chain as unknown[]; if (!Array.isArray(refChain)) fail(`${path}.chain`, 'expected array');
            refChain.forEach((op, i) => validateAst(op, `${path}.chain[${i}]`)); return;
        // Python compute/ast.py: ASTRemoteGraph._validate_fields.
        case 'RemoteGraph': required(value, ['dataset_id'], path); string(value.dataset_id, `${path}.dataset_id`); if ((value.dataset_id as string).length === 0) fail(`${path}.dataset_id`, 'must not be empty'); return;
        // Python compute/ast.py: ASTCall._validate_fields; gfql/call/validation.py validates params by function.
        case 'Call': required(value, ['function', 'params'], path); string(value.function, `${path}.function`); if ((value.function as string).length === 0) fail(`${path}.function`, 'must not be empty'); map(value.params, `${path}.params`); jsonValue(value.params, `${path}.params`); return;
        default: fail(`${path}.type`, `unsupported AST type '${type}'`);
    }
}
export function validateAstArray(ops: unknown, path = 'ops'): asserts ops is JsonObject[] {
    if (!Array.isArray(ops)) throw new TypeError(`Invalid GFQL ${path}: expected array`); ops.forEach((op, i) => validateAst(op, `${path}[${i}]`));
}
