import assert from 'node:assert/strict';
import fixtures from './fixtures/gfql/wire-fixtures.json' with { type: 'json' };
import fromJsonCases from './fixtures/gfql/from-json-cases.json' with { type: 'json' };
import jsGeneratedCases from './fixtures/gfql/js-generated-cases.json' with { type: 'json' };
import pythonResults from './fixtures/gfql/python-from-json-results.json' with { type: 'json' };
import * as gfql from '../dist/gfql/index.js';

const normalize = (value) => {
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, normalize(value[key])]));
    return value;
};
const wire = (value) => value.to_json();
const built = {
    node_default: gfql.n(),
    node_rich: gfql.n({ age: gfql.gt(21), kind: 'person' }, { name: 'adults', query: 'active == True' }),
    edge_forward: gfql.e_forward(), edge_reverse: gfql.e_reverse(), edge_undirected: gfql.e_undirected(),
    edge_rich: gfql.e_forward({ weight: gfql.ge(0.5) }, {
        hops: null, min_hops: 1, max_hops: 4, output_min_hops: 2, output_max_hops: 3,
        label_node_hops: 'node_hops', label_edge_hops: 'edge_hops', label_seeds: true,
        to_fixed_point: true, source_node_match: { kind: gfql.eq('person') },
        destination_node_match: { kind: 'place' }, source_node_query: 'enabled == True',
        destination_node_query: 'visible == True', edge_query: 'weight > 0', name: 'walk', include_zero_hop_seed: true
    }),
    chain: gfql.chain([gfql.n({ kind: 'person' }), gfql.e_forward({ rel: 'friend' }), gfql.n()]),
    let_dag: gfql.let_({
        people: gfql.n({ kind: 'person' }),
        friends: gfql.ref('people', [gfql.e_forward({ rel: 'friend' }), gfql.n()]),
        result: gfql.ref('friends', [gfql.e_reverse({ rel: 'member_of' })])
    }),
    call: gfql.call('filter_nodes_by_dict', { filter_dict: { kind: 'person' } }),
    remote: gfql.remote('dataset-123')
};
const predicates = {
    gt: gfql.gt(7), lt: gfql.lt(7), ge: gfql.ge(7), le: gfql.le(7), eq: gfql.eq(7), ne: gfql.ne(7),
    between: gfql.between(2, 9, { inclusive: false }), is_in: gfql.is_in(['blue', 'green']),
    isna: gfql.isna(), notna: gfql.notna(), duplicated: gfql.duplicated(), contains: gfql.contains('fox'),
    startswith: gfql.startswith('pre'), endswith: gfql.endswith('tail'), match: gfql.match('^[a-z]+$'),
    fullmatch: gfql.fullmatch('^[0-9]+$'), isnumeric: gfql.isnumeric(), isalpha: gfql.isalpha(),
    isdigit: gfql.isdigit(), islower: gfql.islower(), isupper: gfql.isupper(), isspace: gfql.isspace(),
    isalnum: gfql.isalnum(), isdecimal: gfql.isdecimal(), istitle: gfql.istitle(), isnull: gfql.isnull(),
    notnull: gfql.notnull(), is_month_start: gfql.is_month_start(), is_month_end: gfql.is_month_end(),
    is_quarter_start: gfql.is_quarter_start(), is_quarter_end: gfql.is_quarter_end(),
    is_year_start: gfql.is_year_start(), is_year_end: gfql.is_year_end(), is_leap_year: gfql.is_leap_year()
};
for (const [name, operation] of Object.entries(built)) assert.deepEqual(normalize(wire(operation)), normalize(fixtures[name]), `${name} wire differs from PyGraphistry`);
for (const [name, predicate] of Object.entries(predicates)) assert.deepEqual(normalize(wire(predicate)), normalize(fixtures.predicates[name]), `${name} wire differs from PyGraphistry`);
assert.equal(gfql.Chain, gfql.chain);
assert.deepEqual(wire(gfql.Chain([gfql.n()])), wire(gfql.chain([gfql.n()])));
assert.deepEqual(wire(new gfql.Chain([gfql.n()])), wire(gfql.chain([gfql.n()])));
assert.deepEqual(normalize(wire(gfql.let({ x: gfql.n() }))), normalize(wire(gfql.let_({ x: gfql.n() }))));
assert.deepEqual(wire(gfql.e()), wire(gfql.e_undirected()));
assert.deepEqual(wire(gfql.n({}, 'named', 'x == 1')), { type: 'Node', filter_dict: {}, name: 'named', query: 'x == 1' });
for (const name of ['node_default', 'node_rich', 'edge_forward', 'edge_reverse', 'edge_undirected', 'chain', 'let_dag', 'call', 'remote']) assert.deepEqual(gfql.fromJSON(fixtures[name]), fixtures[name], `${name} round-trip`);
assert.throws(() => gfql.fromJSON(fixtures.edge_rich), /expected a number/, 'strict decoder matches PyGraphistry rejecting its own string-EQ fixture');
assert.deepEqual(gfql.toJSON(gfql.remote('dataset-123')), fixtures.remote);

const invalid = [
    [{ type: 'Node', filter_dict: [], query: 4 }, /filter_dict/],
    [{ type: 'Edge', direction: 'sideways', hops: 1, to_fixed_point: false }, /direction/],
    [{ type: 'Edge', direction: 'forward', hops: 'one', to_fixed_point: false }, /hops/],
    [{ type: 'Edge', direction: 'forward', hops: 0, to_fixed_point: false }, /hops/],
    [{ type: 'Edge', direction: 'forward', hops: 1, to_fixed_point: false, min_hops: 3, max_hops: 2 }, /min_hops/],
    [{ type: 'Chain', chain: [{ type: 'Node', filter_dict: {} }, { type: 'Bogus' }] }, /unsupported AST type/],
    [{ type: 'Ref', ref: 7, chain: [] }, /ref/],
    [{ type: 'RemoteGraph' }, /dataset_id/],
    [{ type: 'RemoteGraph', dataset_id: '' }, /empty/],
    [{ type: 'Ref', ref: '', chain: [] }, /empty/],
    [{ type: 'Call', function: '', params: {} }, /empty/],
    [{ type: 'Call', function: 'f', params: [] }, /params/]
];
for (const [value, error] of invalid) assert.throws(() => gfql.validateAst(value), error);
for (const [value, error] of [[{ type: 'GT' }, /val/], [{ type: 'IsIn', options: 'x' }, /options/], [{ type: 'Contains', pat: 4, case: true, flags: 0, na: null }, /pat/],
    [{ type: 'Contains', pat: 'x', case: true, flags: 1.5, na: null }, /flags/], [{ type: 'Unknown' }, /unsupported predicate/]]) assert.throws(() => gfql.validatePredicate(value), error);
console.log(`GFQL: ${Object.keys(built).length} AST and ${Object.keys(predicates).length} predicate wire fixtures; validation and round-trip pass`);

// Pinned PyGraphistry decoder defaults and structural acceptance matrix.
for (const value of [
    { type: 'Node' }, { type: 'Node', filter_dict: null },
    { type: 'Edge', direction: 'forward' },
    { type: 'Call', function: 'circle_layout' },
    { type: 'Chain', chain: [{ type: 'Node' }], where: [] },
    { type: 'QueryDAG', bindings: { x: { type: 'Node' } } }
]) assert.doesNotThrow(() => gfql.validateAst(value));
assert.doesNotThrow(() => gfql.validatePredicate({ type: 'Between', lower: 1, upper: 3 }));
assert.doesNotThrow(() => gfql.validatePredicate({ type: 'Contains', pat: 'x' }));
assert.doesNotThrow(() => gfql.validatePredicate({ type: 'AllOf', predicates: [{ type: 'GT', val: 1 }] }));
assert.doesNotThrow(() => gfql.validateAst({ type: 'Edge', direction: 'forward', hops: 2 }));
assert.throws(() => gfql.validateAst({ type: 'Node', filter_dict: { nested: { value: 1 } } }), /unsupported predicate/);
assert.throws(() => gfql.validateAst({ type: 'Node', filter_dict: { __gfql_hidden__: 1 } }), /reserved internal/);
assert.throws(() => gfql.validateAst({ type: 'Chain', chain: [{ type: 'Chain', chain: [] }] }), /nested Chain/);
assert.throws(() => gfql.validateAst({ type: 'Ref', ref: 'x', chain: [{ type: 'Chain', chain: [] }] }), /nested Chain/);
assert.throws(() => gfql.validateAst({ type: 'Chain', chain: [], where: [{ eq: { left: 'x.col' } }] }), /right/);
assert.throws(() => gfql.validatePredicate({ type: 'GT', val: 1, extra: true }), /unexpected field/);
assert.throws(() => gfql.validatePredicate({ type: 'EQ', val: { type: 'date', value: '2024-01-02' } }), /expected a number/);
assert.throws(() => gfql.validatePredicateForWire({ type: 'EQ', val: { type: 'date', value: '2024-01-02' } }), /expected a number/);
assert.deepEqual(gfql.n({ drop: null, keep: 'yes' }).to_json(), { type: 'Node', filter_dict: { keep: 'yes' } });
assert.deepEqual(gfql.chain([gfql.n()], []).to_json(), { type: 'Chain', chain: [{ type: 'Node', filter_dict: {} }] });
assert.deepEqual(gfql.e_forward({}, { min_hops: null, max_hops: null, output_min_hops: null }).to_json(), { type: 'Edge', hops: 1, to_fixed_point: false, direction: 'forward' });
const temporalDate = new Date('2024-01-02T03:04:05.000Z');
const temporalWire = { type: 'datetime', value: '2024-01-02T03:04:05.000+00:00', timezone: 'UTC' };
assert.deepEqual(gfql.toJSON(temporalDate), temporalWire);
for (const predicate of [gfql.gt, gfql.lt, gfql.ge, gfql.le, gfql.eq, gfql.ne]) assert.throws(() => predicate(temporalDate).to_json(), /temporal values are not supported in .* by the GFQL wire format at PyGraphistry 0\.57/);
assert.throws(() => gfql.between(temporalDate, temporalDate).to_json(), /temporal values are not supported in Between by the GFQL wire format at PyGraphistry 0\.57/);
assert.deepEqual(gfql.is_in([temporalDate, new gfql.DateValue('2024-01-02'), new gfql.TimeValue('03:04:05')]).to_json(), { type: 'IsIn', options: [temporalWire, { type: 'date', value: '2024-01-02' }, { type: 'time', value: '03:04:05' }] });
assert.deepEqual(gfql.n({ when: gfql.is_in([temporalDate]) }).to_json(), { type: 'Node', filter_dict: { when: { type: 'IsIn', options: [temporalWire] } } });
assert.deepEqual(gfql.call('filter_nodes_by_dict', { filter_dict: { when: gfql.is_in([temporalDate]) } }).to_json(), { type: 'Call', function: 'filter_nodes_by_dict', params: { filter_dict: { when: { type: 'IsIn', options: [temporalWire] } } } });
assert.throws(() => gfql.call('circle_layout', { point_spacing: temporalDate }).to_json(), /only supported as direct IsIn options/);
assert.throws(() => gfql.is_in([new gfql.DateTimeValue('2024-01-02T03:04:05+00:00'), 5]).to_json(), /cannot mix temporal and numeric/);
assert.throws(() => gfql.is_in([new gfql.DateValue('2024-02-30')]).to_json(), /valid ISO date/);

// Compare strict JavaScript decode acceptance with every pinned Python from_json case.
// Call safelist/per-function parameter validation is intentionally enforced by PyGraphistry at execution time.
const CALL_VALIDATION_SERVER_SIDE_ALLOWLIST = new Set(['call_unknown_function', 'call_unknown_param']);
function assertAstOracle(name, value, result, source) {
    assert.ok(result && typeof result.accepted === 'boolean', `${source}.${name}: Python oracle result missing`);
    let accepted = true;
    try { gfql.fromJSON(value); } catch { accepted = false; }
    const expected = CALL_VALIDATION_SERVER_SIDE_ALLOWLIST.has(name) ? true : result.accepted;
    assert.equal(accepted, expected, `${source}.${name}: JS fromJSON acceptance differs from pinned Python oracle`);
}
function assertPredicateOracle(name, value, result, source) {
    assert.ok(result && typeof result.accepted === 'boolean', `${source}.${name}: Python oracle result missing`);
    let accepted = true;
    try { gfql.validatePredicate(value); } catch { accepted = false; }
    assert.equal(accepted, result.accepted, `${source}.${name}: JS validatePredicate acceptance differs from pinned Python oracle`);
}
for (const [name, value] of Object.entries(fromJsonCases.ast)) assertAstOracle(name, value, pythonResults.ast[name], 'from-json-cases.ast');
for (const [name, value] of Object.entries(fromJsonCases.predicates)) assertPredicateOracle(name, value, pythonResults.predicates[name], 'from-json-cases.predicates');
for (const [name, value] of Object.entries(fixtures)) {
    if (name === 'predicates') continue;
    assertAstOracle(name, value, pythonResults.ast[name], 'wire-fixtures.ast');
}
for (const [name, value] of Object.entries(fixtures.predicates)) assertPredicateOracle(name, value, pythonResults.predicates[name], 'wire-fixtures.predicates');
for (const [name, value] of Object.entries(jsGeneratedCases.ast)) assertAstOracle(name, value, pythonResults.js_generated.ast[name], 'js-generated-cases.ast');
for (const [name, value] of Object.entries(jsGeneratedCases.predicates)) assertPredicateOracle(name, value, pythonResults.js_generated.predicates[name], 'js-generated-cases.predicates');
for (const results of [pythonResults.ast, pythonResults.predicates, pythonResults.js_generated.ast, pythonResults.js_generated.predicates]) {
    for (const result of Object.values(results)) assert.equal(typeof result.accepted, 'boolean');
}
assert.equal(pythonResults.provenance.pygraphistry_commit, '49eccbf270cd845d904a9e5c0d8ba17f494d2b93');
assert.equal(pythonResults.ast.node_filter_omitted.accepted, true);
assert.equal(pythonResults.ast.node_filter_null_values.accepted, true);
assert.equal(pythonResults.ast.node_untyped_nested_object.accepted, false);
assert.equal(pythonResults.ast.chain_nested_chain.accepted, false);
assert.equal(pythonResults.ast.querydag_legacy.accepted, true);
assert.equal(pythonResults.predicates.between_default_inclusive.accepted, true);
assert.equal(pythonResults.predicates.contains_full_options.accepted, true);
assert.equal(pythonResults.predicates.eq_string_divergence.accepted, false);
assert.equal(pythonResults.js_generated.ast.chain_where.accepted, true);
assert.equal(pythonResults.js_generated.ast.node_is_in_datetime.accepted, true);
assert.equal(pythonResults.js_generated.ast.call_temporal_is_in.accepted, true);
assert.equal(pythonResults.ast.call_temporal_is_in.accepted, true);
assert.equal(pythonResults.ast.call_temporal_direct.accepted, false);
assert.equal(pythonResults.predicates.is_in_datetime.accepted, true);
assert.equal(pythonResults.predicates.eq_datetime.accepted, false);
assert.equal(pythonResults.predicates.between_temporal.accepted, false);
assert.equal(pythonResults.js_generated.predicates.contains_full_options.accepted, true);
console.log(`PyGraphistry oracle conformance: ${Object.keys(fromJsonCases.ast).length + Object.keys(fixtures).length - 1 + Object.keys(jsGeneratedCases.ast).length} AST and ${Object.keys(fromJsonCases.predicates).length + Object.keys(fixtures.predicates).length + Object.keys(jsGeneratedCases.predicates).length} predicate inputs; Call allow-list=${CALL_VALIDATION_SERVER_SIDE_ALLOWLIST.size}`);
