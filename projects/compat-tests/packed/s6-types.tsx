import * as React from 'react';
import type { GraphistryHandle } from '@graphistry/client-api-react';
import { GraphistryProvider, useFilters, useGraphistry, useLabels, usePlayComplete, useSelection } from '@graphistry/client-api-react/hooks';
import type { GraphistryFilterCommands, GraphistrySelectionOptions } from '@graphistry/client-api-react/hooks';
const ref = React.createRef<GraphistryHandle>();
const provider = <GraphistryProvider ref={ref} dataset="Miserables" graphistryHost="https://hub.graphistry.com"><button>Controls</button></GraphistryProvider>;
const graph = useGraphistry();
const selectionOptions: GraphistrySelectionOptions = { withColumns: true, pageSize: null };
const { selection, error: selectionError } = useSelection(selectionOptions);
// @ts-expect-error pageSize is numeric or null
const invalidSelectionOptions: GraphistrySelectionOptions = { pageSize: 'all' };
const { change, exit, error: labelError } = useLabels();
const { completion } = usePlayComplete();
const filters: GraphistryFilterCommands = useFilters();
void [provider, ref.current, graph, selection, selectionError, change, exit, labelError, completion, filters.addFilter, invalidSelectionOptions];
