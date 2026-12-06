// Embed URL, panel toggle and ID helpers for <Graphistry>, kept free of React so they can be unit tested.
import { v4 as uuidv4 } from 'uuid';

export const URL_PARAM_NAMES = Object.freeze([
    'play', 'info', 'menu', 'splashAfter', 'dataset', 'type', 'controls', 'session', 'workbook'
]);

const [PLAY, INFO, MENU, SPLASH_AFTER, DATASET, TYPE, CONTROLS, SESSION, WORKBOOK] = URL_PARAM_NAMES;

/**
 * URL of the graph page loaded in the iframe. Every query value is URL encoded, so a value cannot
 * add or override other query parameters.
 */
export function graphURL({
    graphistryHost, play, showInfo, showMenu, showSplashScreen, dataset,
    type, controls, session, workbook, queryParamExtra
}) {
    const playNumber = Number(play);
    const playNormalized = typeof play === 'boolean'
        ? play
        : Number.isFinite(playNumber) ? Math.round(playNumber * 1000) : 0;
    const params = [
        [PLAY, playNormalized],
        [INFO, showInfo],
        [MENU, showMenu],
        [SPLASH_AFTER, showSplashScreen],
        [DATASET, dataset],
        ...(type ? [[TYPE, type]] : []),
        ...(controls ? [[CONTROLS, controls]] : []),
        ...(session ? [[SESSION, session]] : []),
        ...(workbook ? [[WORKBOOK, workbook]] : []),
        ...Object.entries(queryParamExtra || {})
    ];
    const query = params.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join('&');
    return `${graphistryHost || ''}/graph/graph.html?${query}`;
}

/**
 * Panel command for a togglePanel prop change: open the named panel or, when the prop becomes
 * false or unset, close the panel that was open. null when there is nothing to do.
 */
export function panelToggle(prevTogglePanel, togglePanel, panelNames) {
    if (prevTogglePanel === togglePanel) {
        return null;
    }
    const isSet = (value) => value !== undefined && value !== false && value !== 'false';
    if (isSet(togglePanel)) {
        if (panelNames.indexOf(togglePanel) === -1) {
            console.warn('Unknown togglePanel', { togglePane: togglePanel });
            return null;
        }
        return { panelName: togglePanel, isEnabling: true };
    }
    return panelNames.indexOf(prevTogglePanel) !== -1
        ? { panelName: prevTogglePanel, isEnabling: false }
        : null;
}

/** Generate the v4 ID used for client-side graph upload names. */
export function createGraphName() {
    return uuidv4();
}


/** Cancel pending prop commands that belong to a replaced client. */
export function cancelReplacedClientSubscriptions(inFlight, currentClient) {
    for (const [subscription, owner] of inFlight) {
        if (owner !== currentClient) {
            subscription.unsubscribe();
        }
    }
}

/** Claim the initial-settings pass for one underlying Falcor model. */
export function claimModelInitialization(initializedModels, model) {
    if (!model || (typeof model !== 'object' && typeof model !== 'function')) return true;
    if (initializedModels.has(model)) return false;
    initializedModels.add(model);
    return true;
}
