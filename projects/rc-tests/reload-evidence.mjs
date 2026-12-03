export function hasCompletedReloadState(evidence) {
    return Boolean(evidence?.reloadCompleted
        && Number.isInteger(evidence.graphStatesAtLoad)
        && evidence.graphStates > evidence.graphStatesAtLoad);
}
