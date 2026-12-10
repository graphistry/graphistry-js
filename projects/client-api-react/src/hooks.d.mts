import type { GraphistryState, LabelEvent, SelectionUpdate } from '@graphistry/client-api';
import type { GraphistryProps } from './index.js';

export interface GraphistryProviderProps extends GraphistryProps {
    children?: import('react').ReactNode;
}
export declare const GraphistryProvider: import('react').ForwardRefExoticComponent<GraphistryProviderProps & import('react').RefAttributes<import('./index.js').GraphistryHandle>>;
export declare function useGraphistry(): GraphistryState | null;
export interface GraphistrySelectionOptions { withColumns?: boolean; pageSize?: number | null; }
export declare function useSelection(options?: GraphistrySelectionOptions): {
    selection: SelectionUpdate | null;
    error: unknown;
};
export declare function useLabels(): {
    change: LabelEvent | null;
    exit: LabelEvent | null;
    error: unknown;
};
export declare function usePlayComplete(): { completion: unknown; error: unknown };
type FilterCommandName = 'addFilter' | 'addFilters' | 'resetFilters' | 'addExclusion' | 'addExclusions' | 'resetExclusions';
export type GraphistryFilterCommands = {
    [K in FilterCommandName]: (...args: Parameters<GraphistryState[K]>) => ReturnType<GraphistryState[K]> | undefined;
};
export declare function useFilters(): GraphistryFilterCommands;
