#!/usr/bin/env python3
"""Generate wire fixtures from the pinned PyGraphistry public GFQL API."""
from __future__ import annotations

import argparse
import json
import platform
from pathlib import Path
from typing import Any

from graphistry import __version__ as graphistry_version
from graphistry.compute import (
    Chain,
    between,
    call,
    contains,
    duplicated,
    e_forward,
    e_reverse,
    e_undirected,
    endswith,
    eq,
    fullmatch,
    ge,
    gt,
    is_in,
    is_month_end,
    is_month_start,
    is_quarter_end,
    is_quarter_start,
    is_year_end,
    is_year_start,
    is_leap_year,
    isalnum,
    isalpha,
    isdecimal,
    isdigit,
    islower,
    isna,
    isnumeric,
    isnull,
    isspace,
    istitle,
    isupper,
    le,
    let,
    lt,
    match,
    ne,
    notna,
    notnull,
    n,
    ref,
    remote,
    startswith,
)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--source-commit', required=True)
    parser.add_argument('--docker-image', required=True)
    parser.add_argument('--docker-image-digest', required=True)
    args = parser.parse_args()

    predicates = {
        'gt': gt(7), 'lt': lt(7), 'ge': ge(7), 'le': le(7),
        'eq': eq(7), 'ne': ne(7), 'between': between(2, 9, inclusive=False),
        'is_in': is_in(['blue', 'green']), 'isna': isna(), 'notna': notna(),
        'duplicated': duplicated(), 'contains': contains('fox'),
        'startswith': startswith('pre'), 'endswith': endswith('tail'),
        'match': match('^[a-z]+$'), 'fullmatch': fullmatch('^[0-9]+$'),
        'isnumeric': isnumeric(), 'isalpha': isalpha(), 'isdigit': isdigit(),
        'islower': islower(), 'isupper': isupper(), 'isspace': isspace(),
        'isalnum': isalnum(), 'isdecimal': isdecimal(), 'istitle': istitle(),
        'isnull': isnull(), 'notnull': notnull(),
        'is_month_start': is_month_start(), 'is_month_end': is_month_end(),
        'is_quarter_start': is_quarter_start(), 'is_quarter_end': is_quarter_end(),
        'is_year_start': is_year_start(), 'is_year_end': is_year_end(),
        'is_leap_year': is_leap_year(),
    }
    operations: dict[str, Any] = {
        'node_default': n(),
        'node_rich': n({'age': gt(21), 'kind': 'person'}, name='adults', query='active == True'),
        'edge_forward': e_forward(),
        'edge_reverse': e_reverse(),
        'edge_undirected': e_undirected(),
        'edge_rich': e_forward(
            edge_match={'weight': ge(0.5)}, hops=None, min_hops=1, max_hops=4,
            output_min_hops=2, output_max_hops=3, label_node_hops='node_hops',
            label_edge_hops='edge_hops', label_seeds=True, to_fixed_point=True,
            source_node_match={'kind': eq('person')},
            destination_node_match={'kind': 'place'},
            source_node_query='enabled == True', destination_node_query='visible == True',
            edge_query='weight > 0', name='walk', include_zero_hop_seed=True,
        ),
        'chain': Chain([n({'kind': 'person'}), e_forward({'rel': 'friend'}), n()]),
        'let_dag': let({
            'people': n({'kind': 'person'}),
            'friends': ref('people', [e_forward({'rel': 'friend'}), n()]),
            'result': ref('friends', [e_reverse({'rel': 'member_of'})]),
        }),
        'call': call('filter_nodes_by_dict', {'filter_dict': {'kind': 'person'}}),
        'remote': remote('dataset-123'),
    }
    wire = {name: value.to_json() for name, value in operations.items()}
    wire['predicates'] = {name: predicate.to_json() for name, predicate in predicates.items()}

    args.output.mkdir(parents=True, exist_ok=True)
    fixtures = args.output / 'wire-fixtures.json'
    fixtures.write_text(json.dumps(wire, sort_keys=True, separators=(',', ':')) + '\n', encoding='utf-8')
    manifest = {
        'docker_image': args.docker_image,
        'docker_image_digest': args.docker_image_digest,
        'python_version': platform.python_version(),
        'pygraphistry_distribution_version': graphistry_version,
        'pygraphistry_installed_commit': args.source_commit,
        'fixture_file': fixtures.name,
    }
    (args.output / 'manifest.json').write_text(json.dumps(manifest, sort_keys=True, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
