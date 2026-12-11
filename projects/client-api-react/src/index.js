import React, { useState, useEffect, useCallback, useRef, useImperativeHandle, forwardRef } from 'react';
import PropTypes from 'prop-types';
import shallowEqual from 'shallowequal';


import { graphistryJS, updateSetting, encodeAxis } from '@graphistry/client-api';
import * as gAPI from '@graphistry/client-api';
import { ajax, catchError, concatMap, first, forkJoin, map, of, shareReplay, switchMap, tap } from '@graphistry/client-api';  // avoid explicit rxjs dep
import { bg } from './bg';
import { caughtCommand } from './command-error.js';
import { bindings, panelNames, calls, isFallbackAliasActive, isShadowedAlias, REACT_SETTING_NAMES } from './bindings.js';
import { graphURL, panelToggle, createGraphName, cancelReplacedClientSubscriptions, URL_PARAM_NAMES } from './embed.js';
import { Client as ClientBase, ClientPKey as ClientPKeyBase, selectionUpdates, subscribeLabels, playUpdates } from '@graphistry/client-api';

export const Client = ClientBase;
export const ClientPKey = ClientPKeyBase;

//https://blog.logrocket.com/how-to-get-previous-props-state-with-react-hooks/
function usePrevious(value) {
    const ref = useRef();
    useEffect(() => {
        ref.current = value;
    });
    return ref.current;
}

const loadingNavLogoStyle = {
    top: `5px`,
    width: `100%`,
    height: `31px`,
    position: `relative`,
    backgroundSize: `contain`,
    backgroundRepeat: `no-repeat`,
    backgroundPositionX: `calc(100% - 10px)`,
    backgroundImage: `url(${bg})`
};

function panelNameToPropName(panelName) {
    return `togglePane${panelName[0].toUpperCase()}${panelName.slice(1)}`;
}

const propTypes = {

    ...(Object.values(bindings).reduce(
        (acc, { name, nameDefault, reactType }) =>
        ({
            ...acc,
            [name]: reactType,
            ...(nameDefault ? { [nameDefault]: reactType } : {}),
        }),
        {})),

    //FIXME: https://github.com/storybookjs/storybook/issues/14092  
    //togglePanel: PropTypes.oneOf(panelNames.concat([false])),
    togglePanel: PropTypes.oneOf(['filters', 'exclusions', 'scene', 'labels', 'layout', false]),

    /*
    * @deprecated apiKey will be replaced with JWT-based methods
    */
    apiKey: PropTypes.string,

    dataset: PropTypes.string,
    graphistryHost: PropTypes.string.isRequired,
    play: PropTypes.oneOfType([PropTypes.number, PropTypes.bool]),

    onClientAPIConnected: PropTypes.func,
    onClientAPIDisconnected: PropTypes.func,

    showInfo: PropTypes.bool,
    showMenu: PropTypes.bool,
    showSplashScreen: PropTypes.bool,
    loadingMessage: PropTypes.string,

    containerClassName: PropTypes.string,
    containerStyle: PropTypes.object,
    containerProps: PropTypes.object,
    iframeClassName: PropTypes.string,
    iframeStyle: PropTypes.object,
    iframeProps: PropTypes.object,

    showPointsOfInterest: PropTypes.bool,
    showPointsOfInterestLabels: PropTypes.bool,

    allowFullScreen: PropTypes.bool,
    backgroundColor: PropTypes.string,

    nodes: PropTypes.arrayOf(PropTypes.object),
    edges: PropTypes.arrayOf(PropTypes.object),
    bindings: PropTypes.shape({
        idField: PropTypes.string.isRequired,
        sourceField: PropTypes.string.isRequired,
        destinationField: PropTypes.string.isRequired,
    }),

    type: PropTypes.string,
    axes: PropTypes.array,
    controls: PropTypes.string,
    workbook: PropTypes.string,

    ticks: PropTypes.number,

    tolerateLoadErrors: PropTypes.bool,

    onUpdateObservableG: PropTypes.func,
    onSelectionUpdate: PropTypes.func,
    onLabelsUpdate: PropTypes.func,
    onPlayComplete: PropTypes.func,
    selectionUpdateOptions: PropTypes.object,

    queryParamExtra: PropTypes.object
};

const defaultProps = {
    graphistryHost: 'https://hub.graphistry.com',
    containerClassName: 'graphistry-container',
    containerStyle: {},
    containerProps: {},
    iframeClassName: 'graphistry-iframe',
    iframeStyle: {},
    iframeProps: {},
    allowFullScreen: true,
    play: 5,
    showInfo: true,
    showMenu: true,
    showToolbar: true,
    showSplashScreen: false,
    showLoadingIndicator: true,
    loadingMessage: 'Herding stray GPUs',
    tolerateLoadErrors: true
};

/**
 * Upload graph props when their references or connection details change.
 * Keep edges, nodes, and bindings stable across unrelated renders (e.g. with module constants
 * or useMemo); a changed reference cancels the current upload and starts a replacement.
 */
const ETLUploader = (props) => {

    console.warn('ETLUploader will be switching to JWT based methods');

    const {
        dataset, edges, nodes, bindings,
        setLoading, setDataset, setLoadingMessage,
        apiKey, graphistryHost
    } = props;

    const noGraph = { edges: undefined, nodes: undefined, bindings: undefined };
    const latestProps = useRef(props);
    latestProps.current = props;
    const upload = useRef({
        graph: noGraph, apiKey: undefined, graphistryHost: undefined,
        explicitDataset: undefined, sub: null
    });
    useEffect(() => () => {
        const current = upload.current;
        if (current.sub) current.sub.unsubscribe();
        upload.current = {
            graph: noGraph, apiKey: undefined, graphistryHost: undefined,
            explicitDataset: undefined, sub: null
        };
    }, []);

    useEffect(() => {
        const current = upload.current;
        if (typeof dataset === 'string') {
            if (current.sub) current.sub.unsubscribe();
            if (current.explicitDataset !== dataset || current.sub) {
                upload.current = {
                    graph: noGraph, apiKey, graphistryHost,
                    explicitDataset: dataset, sub: null
                };
            }
            return;
        }

        const sameGraph = shallowEqual(current.graph.edges, edges) &&
            shallowEqual(current.graph.nodes, nodes) &&
            shallowEqual(current.graph.bindings, bindings);
        const sameConnection = current.apiKey === apiKey &&
            current.graphistryHost === graphistryHost;
        if (sameGraph && sameConnection && current.explicitDataset === undefined) return;

        if (current.sub) current.sub.unsubscribe();
        const request = {
            graph: { edges, nodes, bindings }, apiKey, graphistryHost,
            explicitDataset: undefined, sub: null
        };
        upload.current = request;

        const lacksGraphConfig = !edges ||
            !edges.length ||
            !apiKey ||
            !bindings ||
            !bindings.sourceField ||
            !bindings.destinationField || (
                !bindings.idField && nodes && nodes.length);
        if (lacksGraphConfig) {
            setLoading(false);
            setDataset(null);
            return;
        }

        setLoading(true);
        setDataset(null);
        setLoadingMessage('Uploading graph');

        const type = 'edgelist';
        const name = createGraphName();
        const payload = { type, name, graph: edges, labels: nodes, bindings };
        // The URL carries the API key and the payload carries the user's graph: neither is logged.
        const url = (graphistryHost || '') + '/etl?key=' + encodeURIComponent(apiKey) +
            '&apiversion=1&agent=' + encodeURIComponent("'client-api-react'");
        request.sub = ajax({
            url,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload
        })
            .pipe(
                map(({ response }) => response),
                tap((response) => {
                    if (!response || !response.success) {
                        console.error('upload failed', response);
                        throw new Error('Error uploading graph');
                    }
                }),
                first()
            )
            .subscribe({
                next(response) {
                    const currentProps = latestProps.current;
                    if (upload.current !== request ||
                        typeof currentProps.dataset === 'string' ||
                        currentProps.apiKey !== request.apiKey ||
                        currentProps.graphistryHost !== request.graphistryHost ||
                        !shallowEqual(currentProps.edges, request.graph.edges) ||
                        !shallowEqual(currentProps.nodes, request.graph.nodes) ||
                        !shallowEqual(currentProps.bindings, request.graph.bindings)) return;
                    setLoading(false);
                    setDataset(response.dataset);
                },
                error(error) {
                    const currentProps = latestProps.current;
                    if (upload.current !== request ||
                        typeof currentProps.dataset === 'string' ||
                        currentProps.apiKey !== request.apiKey ||
                        currentProps.graphistryHost !== request.graphistryHost ||
                        !shallowEqual(currentProps.edges, request.graph.edges) ||
                        !shallowEqual(currentProps.nodes, request.graph.nodes) ||
                        !shallowEqual(currentProps.bindings, request.graph.bindings)) return;
                    setLoading(false);
                    setDataset(null);
                    setLoadingMessage('Error uploading graph');
                    console.error('error uploading graph', error);
                }
            });
    }, [
        dataset, edges, nodes, bindings,
        apiKey, graphistryHost,
        setLoading, setDataset, setLoadingMessage,
    ]);

    return null;
};

function propsToCommands({ g, props, prevState, axesMap, tolerateLoadErrors, initial = false, hasExplicitBackgroundColor = true }) {

    const commands = {};
    bindings.forEach(({ name, jsName, jsCommand }) => {
        if (isShadowedAlias(name, props)) return;
        const val = props[name];
        // Additive filter APIs require arrays; an omitted prop means no operation.
        if ((name === "filters" || name === "exclusions") && val === undefined) return;
        if (name === 'backgroundColor' && (
            val === null || val === false || val === '' || (initial && !hasExplicitBackgroundColor)
        )) return;
        if (val === undefined && isFallbackAliasActive(name, props)) return;
        const wasShadowed = isShadowedAlias(name, prevState);
        if (prevState[name] !== val || (wasShadowed && val !== undefined)) {
            commands[name] = caughtCommand({
                g,
                createOperator: () => {
                    if (!jsCommand) return updateSetting(jsName, val);
                    console.debug('js cmd', jsCommand);
                    if (!gAPI[jsCommand]) {
                        throw new Error('Resolved operator ' + jsCommand + ' not in GraphistryJS; GraphistryJS<>GraphistryReac version mismatch?');
                    }
                    return gAPI[jsCommand](val);
                },
                tolerateLoadErrors,
                msg: 'Error running GraphistryJS command',
                payload: { g, name, jsName, jsCommand, val, tolerateLoadErrors }
            });
        }
    });
    if (props.axes && !axesMap.has(props.axes)) {
        axesMap.set(props.axes, true);
        commands['axes'] = caughtCommand({
            g,
            createOperator: () => encodeAxis(props.axes),
            tolerateLoadErrors,
            msg: 'Error running GraphistryJS command',
            payload: { g, name: 'axes', val: props.axes, tolerateLoadErrors }
        });
    }

    // false or unset closes the panel that was open (it used to throw on the false value)
    const toggle = panelToggle(prevState.togglePanel, props.togglePanel, panelNames);
    if (toggle) {
        const { panelName, isEnabling } = toggle;
        const propName = panelNameToPropName(panelName);
        commands[propName] = caughtCommand({
            g,
            createOperator: () => gAPI.togglePanel(panelName, isEnabling),
            tolerateLoadErrors,
            msg: 'Error toggling panel',
            payload: { g, panelName, propName, props, tolerateLoadErrors }
        });
    }
    console.debug('togglePanel', { togglePanel: props.togglePanel, toggle, commands });


    /*
    //TODO
    if (typeof props.workbook !== 'undefined') commands['saveWorkbook'] = saveWorkbook();
    */
    console.debug('commands', commands);
    return commands;
}

function snapshotProps(props) {
    const snapshot = {};
    bindings.forEach(({ name }) => { snapshot[name] = props[name]; });
    panelNames.forEach(panelName => {
        const propName = panelNameToPropName(panelName);
        snapshot[propName] = props[propName];
    });
    snapshot.togglePanel = props.togglePanel;
    return snapshot;
}

function applyLatestProps({ g, propsRef, initialization, axesMap, isActive }) {
    if (!isActive()) return of(g);
    const latestProps = propsRef.current;
    const propsToApply = { ...latestProps };
    ['filters', 'exclusions'].forEach(name => {
        const current = latestProps[name];
        const previous = initialization.appliedProps[name];
        if (Array.isArray(current) && Array.isArray(previous)) {
            const additions = current.filter(value => !previous.includes(value));
            propsToApply[name] = additions.length ? additions : previous;
        }
    });
    const commands = propsToCommands({
        g,
        props: propsToApply,
        prevState: initialization.appliedProps,
        axesMap,
        tolerateLoadErrors: latestProps.tolerateLoadErrors
    });
    if (!Object.keys(commands).length) return of(g);

    // Advance the baseline before issuing the pass. The next pass checks the latest render again,
    // so prop changes that arrive while these commands are in flight are serialized after them.
    initialization.appliedProps = snapshotProps(latestProps);
    return forkJoin(commands).pipe(
        map(hits => g.updateStateWithResult(hits)),
        concatMap(updatedG => applyLatestProps({ g: updatedG, propsRef, initialization, axesMap, isActive }))
    );
}

function handleUpdates({ g, gRef, isFirstRun, axesMap, props, inFlight }) {
    const prevState = {};
    const currState = {};
    bindings.forEach(({ name }) => {
        const val = props[name];
        currState[name] = val;
        prevState[name] = usePrevious(val);
    });
    panelNames.forEach(panelName => {
        const propName = panelNameToPropName(panelName);
        const val = props[propName];
        currState[propName] = val;
        prevState[propName] = usePrevious(val);
    });
    const currTogglePanel = props.togglePanel;
    currState.togglePanel = currTogglePanel;
    prevState.togglePanel = usePrevious(currTogglePanel);

    // Prop updates in flight run to completion across ordinary prop renders: a quick second prop
    // change must not drop the first. They are cancelled only on client detach or unmount.
    useEffect(() => () => {
        cancelReplacedClientSubscriptions(inFlight.current, null);
    }, []);

    // Cancel commands owned by a client as soon as a new client state replaces it, before the old
    // emitter is torn down. Passing null also cancels every command on iframe detach.
    useEffect(() => {
        cancelReplacedClientSubscriptions(inFlight.current, g);
    }, [g]);

    useEffect(() => {
        console.debug('update any settings', !isFirstRun && g && g.g, { isFirstRun, readyG: g && g.g, props, prevState, currState });

        if (isFirstRun) {
            console.log('firstRun; skip updates')
            return;
        } else if (!g || gRef.current !== g) {
            console.log('no g; skip updates')
            return;
        }

        const commands = propsToCommands({
            g, props, prevState, axesMap, tolerateLoadErrors: props.tolerateLoadErrors
        });

        if (Object.keys(commands).length) {
            console.debug('dispatched all updating settings', commands);
            const sub = forkJoin(commands)
                .subscribe({
                    error(e) { console.error('iframe prop change error', e, commands); },
                    complete() { console.debug('iframe prop change done', commands); }
                });
            inFlight.current.set(sub, g);
            sub.add(() => inFlight.current.delete(sub));
        } else {
            console.debug('no changes to settings', prevState, currState, commands);
        }
    }, [
        ...Object.values(currState),
        ...Object.values(prevState),
        g,
        isFirstRun
    ]);
}


function generateIframeRef({
    setLoading, setLoadingMessage, setG, gRef, setGSub, setGObs, setGErr, setFirstRun,
    url, props, inFlight, initializationsByModel,
    axesMap,
    tolerateLoadErrors,
    hasExplicitBackgroundColor
}) {

    console.debug('@generateIframeRef', { url, props, axesMap, tolerateLoadErrors });

    // The client-api subscription of the attached iframe. It is released when React detaches the
    // ref: React 19 runs the cleanup returned below, earlier versions call the ref with null. Not in
    // an effect cleanup: StrictMode runs those on its simulated unmount without calling the ref again.
    const subRef = useRef(null);
    const propsRef = useRef(props);
    const explicitBackgroundColorRef = useRef(hasExplicitBackgroundColor);
    const lifecycleRef = useRef(null);
    propsRef.current = props;
    explicitBackgroundColorRef.current = hasExplicitBackgroundColor;

    return useCallback(iframe => {
        if (iframe && url) {
            const lifecycle = { active: true };
            lifecycleRef.current = lifecycle;
            console.debug('@generateIframeRef callback', { iframe, url });
            let loaded = false;
            setLoading(true);
            setLoadingMessage('Fetching session');
            console.debug('new iframe', typeof (iframe), { iframe, url, propsDataset: props.dataset });
            const source = graphistryJS(iframe);
            const obs = source.pipe(
                    tap(g => { console.debug('new graphistryJS', g); }),
                    switchMap(
                        (g) => of(g).pipe(
                            tap((g) => {
                                console.debug('new graphistryJS2', g);
                                const model = g.models && g.models.model ? g.models.model : g;
                                if (!initializationsByModel.current.has(model)) setFirstRun(true);
                                gRef.current = g;
                                // client-api emits again only for a new page state (a reload into another
                                // session) and releases the previous one, so g follows every emission.
                                // Each new Model is gated until its initial settings and prop catch-up finish.
                                setG(g);
                                if (!loaded) {
                                    console.debug('iframe loader taking over', g)
                                    loaded = true;
                                    setLoading(false);
                                    setLoadingMessage('');
                                    setFirstRun(true);
                                }
                            }),
                            switchMap((g) => {
                                console.debug('new graphistryJS3', g);
                                const model = g.models && g.models.model ? g.models.model : g;
                                const modelInitializations = initializationsByModel.current;
                                let initialization = modelInitializations.get(model);
                                if (!initialization) {
                                    const currentProps = propsRef.current;
                                    const commands = propsToCommands({
                                        g, props: currentProps, prevState: {}, axesMap,
                                        tolerateLoadErrors: currentProps.tolerateLoadErrors,
                                        initial: true,
                                        hasExplicitBackgroundColor: explicitBackgroundColorRef.current
                                    });
                                    if (Object.keys(commands).length) {
                                        console.debug('created all iframe init settings commands', commands);
                                    } else {
                                        console.debug('new iframe with no commands');
                                    }
                                    initialization = { appliedProps: snapshotProps(currentProps) };
                                    const commandResults = Object.keys(commands).length ? forkJoin(commands) : of([]);
                                    initialization.results = commandResults.pipe(
                                        concatMap(hits => applyLatestProps({
                                            g: g.updateStateWithResult(hits), propsRef, initialization, axesMap,
                                            isActive: () => lifecycle.active
                                        })),
                                        tap({
                                            error: () => {
                                                if (modelInitializations.get(model) === initialization) {
                                                    modelInitializations.delete(model);
                                                }
                                            }
                                        }),
                                        // Keep the one per-Model settings pass alive when an outer switchMap
                                        // replaces this emission with another result for the same Model.
                                        shareReplay({ bufferSize: 1, refCount: false })
                                    );
                                    modelInitializations.set(model, initialization);
                                } else {
                                    console.debug('joining initial settings already in flight for this Model', model);
                                }
                                return initialization.results
                            }),
                            catchError(exn => {
                                console.error('error in iframe initialization', exn);
                                return of(g.updateStateWithResult(exn));
                            })
                        )
                    ),
                    tap((g) => {
                        console.debug('new iframe all init updates handled, if any', g);
                        setFirstRun(false);
                        const onClientAPIConnected = propsRef.current.onClientAPIConnected;
                        if (onClientAPIConnected) {
                            console.debug('has onClientAPIConnected(), calling', onClientAPIConnected);
                            onClientAPIConnected(g);
                        }
                    }),
                );
            const sub = obs.subscribe({
                next(v) { console.debug('iframe init sub hit', v); },
                error(e) { 
                    setGErr(e);
                    console.error('iframe init sub error', e);
                },
                complete() { console.debug('iframe init sub complete'); }
            });
            subRef.current = sub;
            setGSub(sub);
            setGObs(obs);
            const cleanup = () => {
                // React 19 ref cleanup: the iframe was detached (unmount or a new URL)
                console.debug('iframe unmounted!', iframe);
                lifecycle.active = false;
                if (lifecycleRef.current === lifecycle) lifecycleRef.current = null;
                gRef.current = null;
                setG(null);
                const onClientAPIDisconnected = propsRef.current.onClientAPIDisconnected;
                if (onClientAPIDisconnected) onClientAPIDisconnected();
                cancelReplacedClientSubscriptions(inFlight.current, null);
                sub.unsubscribe();
                if (subRef.current === sub) {
                    subRef.current = null;
                }
                setGSub(null); // cause the useEffect to unsubscribe
                setGObs(null);
            }
            // React 19 consumes callback-ref cleanup returns. React 17/18 detach by invoking the
            // callback with null and warn if it receives a function return.
            return Number.parseInt(React.version, 10) >= 19 ? cleanup : undefined;
        } else {
            // before React 19 a detached ref is called with null instead of running the cleanup
            console.debug('no iframe', typeof (iframe), { iframe, url });
            if (lifecycleRef.current) lifecycleRef.current.active = false;
            lifecycleRef.current = null;
            gRef.current = null;
            setG(null);
            const onClientAPIDisconnected = propsRef.current.onClientAPIDisconnected;
            if (onClientAPIDisconnected) onClientAPIDisconnected();
            cancelReplacedClientSubscriptions(inFlight.current, null);
            if (subRef.current) {
                subRef.current.unsubscribe();
                subRef.current = null;
            }
            setGSub(null);
            setGObs(null);
            return undefined;
        }
    // `propsRef` tracks fresh render values so inline iframeStyle/iframeProps objects do not
    // replace this callback ref or restart the GraphistryJS ready/init handshake.
    }, [ url ]);
}

// iframe refreshes on key arg changes: via <iframe key={f(url)}
// graphistryjs connects on mount, unsubscribes on new graphistry or unmount
const Graphistry = forwardRef((rawProps, ref) => {
    // React 19's JSX runtime no longer applies function defaultProps. Resolve
    // them inside the component so omitted and explicitly undefined props keep
    // the same behavior across supported React versions.
    const props = { ...defaultProps, ...rawProps };
    const hasExplicitBackgroundColor = rawProps.backgroundColor !== undefined;
    if (!hasExplicitBackgroundColor) props.backgroundColor = '#333339';
    Object.keys(defaultProps).forEach((key) => {
        if (rawProps[key] === undefined) props[key] = defaultProps[key];
    });
    const {
        containerStyle, containerClassName, containerProps,
        iframeStyle, iframeClassName, iframeProps,
        allowFullScreen,
        play, showMenu, showInfo, showToolbar,
        showLoadingIndicator, showSplashScreen,
        graphistryHost, type = 'vgraph',
        controls = '', workbook, session,
        tolerateLoadErrors,
        onUpdateObservableG,
        onSelectionUpdate,
        onLabelsUpdate,
        onPlayComplete,
        selectionUpdateOptions
    } = props;

    const [loading, setLoading] = useState(!!props.loading);
    const [dataset, setDataset] = useState(props.dataset);
    const [loadingMessage, setLoadingMessage] = useState(props.loadingMessage || '');

    const [g, setG] = useState(null);
    const gRef = useRef(null);
    const [gObs, setGObs] = useState(null);
    const [gSub, setGSub] = useState(null);
    const [gErr, setGErr] = useState(undefined);
    const prevSub = usePrevious(gSub);

    const [axesMap] = useState(new WeakMap());
    const inFlight = useRef(new Map());
    const initializationsByModel = useRef(new WeakMap());

    const [isFirstRun, setFirstRun] = useState(true);
    handleUpdates({ g, gRef, isFirstRun, axesMap, props, inFlight });

    //props changes override latest etl
    const prevDataset = usePrevious(props.dataset);
    useEffect(() => {
        if ((prevDataset !== props.dataset) && (props.dataset !== dataset)) {
            setDataset(props.dataset);
        }
    }, [props.dataset, prevDataset, dataset]);

    useEffect(() => {
        if ((prevSub != gSub) && prevSub) {
            console.debug('unsubscribing prev iframe g sub');
            prevSub.unsubscribe();
        }
    }, [prevSub, gSub]);

    useEffect(() => {
        if (gObs && gSub && onUpdateObservableG) {
            onUpdateObservableG(gErr, {observable: gObs, subscription: gSub});
            return () => onUpdateObservableG(undefined, undefined);
        }
    }, [gObs, onUpdateObservableG]);

    // Expose g to the parent with a ref
    useImperativeHandle(ref, () => {
        const exportedCalls = {};
        Object.values(calls).forEach((jsCommand) => {
            exportedCalls[jsCommand] = (...args) => {
                const currentG = gRef.current;
                if (!currentG) {
                    console.error(`g not ready for ${jsCommand}`);
                    return;
                }
                console.log('calling', jsCommand, args);
                return currentG[jsCommand](...args);
            }
        });

        console.log('Updating forward ref', {g, calls, exportedCalls});

        return {
            g: gRef.current,
            ...exportedCalls
        };
    }, [g]);

    useEffect(() => {
        if (g && onSelectionUpdate) {
            const sub = selectionUpdates(g, selectionUpdateOptions)
                .subscribe(
                    (v) => onSelectionUpdate(undefined, v),
                    (error) => onSelectionUpdate(error)
                );

            return () => {
                sub && sub.unsubscribe();
            };
        }
    }, [g, onSelectionUpdate, selectionUpdateOptions])

    useEffect(() => {
        if (g && onLabelsUpdate) {
            const sub = subscribeLabels({
                g,
                onChange: (v) => onLabelsUpdate(undefined, {change: v}),
                onExit: (v) => onLabelsUpdate(undefined, {exit: v}),
                onError: (e) => onLabelsUpdate(e)
            })

            return () => {
                sub && sub.unsubscribe();
            };
        }
    }, [g, onLabelsUpdate])

    useEffect(() => {
        if (g && onPlayComplete) {
            const sub = playUpdates(g)
                .subscribe(
                    (v) => onPlayComplete(undefined, v),
                    (error) => onPlayComplete(error)
                );

            return () => {
                sub && sub.unsubscribe();
            };
        }
    }, [g, onPlayComplete])

    const url = graphURL({
        graphistryHost, play, showInfo, showMenu, showSplashScreen, dataset,
        type, controls, session, workbook, queryParamExtra: props.queryParamExtra
    });

    //Initial frame load and settings
    const iframeRef = generateIframeRef({
        setLoading, setLoadingMessage, setG, gRef, setGSub, setGObs, setGErr, setFirstRun,
        url, props, inFlight, initializationsByModel,
        axesMap,
        tolerateLoadErrors,
        hasExplicitBackgroundColor
    });

    const children = [
        <ETLUploader
            key={`g_etl_${props.key}`}
            {...props}
            {...{ setLoading, setDataset, setLoadingMessage }}
        />
    ];

    if (loading && !showSplashScreen) {
        const showHeader = showMenu && showToolbar;
        children.push(
            <div key={`graphistry-loading-placeholder-${props.key}`}
                className='graphistry-loading-placeholder'>
                {showHeader &&
                    <div className='graphistry-loading-placeholder-nav'>
                        <div style={loadingNavLogoStyle}></div>
                    </div> || undefined}
                <div className='graphistry-loading-placeholder-content' style={showHeader ? undefined : { height: `100%` }}>
                    <div className='graphistry-loading-placeholder-message'>
                        {showLoadingIndicator &&
                            <span className='graphistry-loading-placeholder-spinner' /> || undefined}
                        <p>{loadingMessage || ''}</p>
                    </div>
                </div>
            </div>
        );
    }
    children.push(<div key={`graphistry-div-${props.key}`}></div>)
    if (dataset) {
        children.push(
            <iframe
                key={`g_iframe_${url}_${props.key}`}
                ref={iframeRef}
                scrolling='no'
                style={iframeStyle}
                className={iframeClassName}
                allowFullScreen={!!allowFullScreen}
                src={url}
                {...iframeProps}
            />
        );
    }
    return <div style={containerStyle} className={containerClassName} {...containerProps}>{children}</div>;
});

Graphistry.propTypes = propTypes;
Graphistry.defaultProps = defaultProps;

export { Graphistry, ETLUploader, REACT_SETTING_NAMES, URL_PARAM_NAMES, selectionUpdates, subscribeLabels, playUpdates };

const GraphistryReact = { Client, ClientPKey, Graphistry, ETLUploader, REACT_SETTING_NAMES, URL_PARAM_NAMES, selectionUpdates, subscribeLabels, playUpdates };
export default GraphistryReact;
