import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useImperativeHandle, forwardRef } from 'react';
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

const useCommittedEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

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

// Post upon fresh data
// dataset, edges, nodes, bindings, prevEdges, prevNodes, prevBindings
// setLoading, setDataset, setLoadingMessage
// apiKey, graphistryHost, vizStyle, vizClassName, allowFullScreen, backgroundColor,
function sameUploadInput(left, right) {
    return !!left && !!right &&
        shallowEqual(left.edges, right.edges) &&
        shallowEqual(left.nodes, right.nodes) &&
        shallowEqual(left.bindings, right.bindings) &&
        left.apiKey === right.apiKey &&
        left.graphistryHost === right.graphistryHost;
}

const ETLUploader = (props) => {

    console.warn('ETLUploader will be switching to JWT based methods');

    const {
        dataset, edges, nodes, bindings,
        setLoading, setDataset, setLoadingMessage,
        apiKey, graphistryHost
    } = props;
    const setters = useRef({ setLoading, setDataset, setLoadingMessage });
    const [requestGeneration, setRequestGeneration] = useState(0);

    const classifyInput = () => {
        if (typeof dataset === 'string') return { kind: 'explicit', dataset };
        const graphIntent = edges !== undefined || nodes !== undefined || bindings !== undefined;
        if (!graphIntent) return { kind: 'idle' };
        const valid = Array.isArray(edges) && edges.length > 0 &&
            !!apiKey &&
            !!bindings &&
            !!bindings.sourceField &&
            !!bindings.destinationField &&
            !(nodes && nodes.length && !bindings.idField);
        return {
            kind: valid ? 'active' : 'invalid',
            edges, nodes, bindings, apiKey, graphistryHost
        };
    };
    const sameInput = (left, right) => {
        if (left.kind !== right.kind) return false;
        if (left.kind === 'idle') return true;
        if (left.kind === 'explicit') return left.dataset === right.dataset;
        return sameUploadInput(left, right);
    };
    const initialInput = { kind: 'idle' };
    const upload = useRef({ input: initialInput, sub: null });

    const retireCurrent = () => {
        const current = upload.current;
        // Swap ownership before unsubscribe; teardown must not revive stale callbacks.
        upload.current = { input: current.input, sub: null, retired: true };
        if (current.sub) current.sub.unsubscribe();
    };

    const input = classifyInput();
    useCommittedEffect(() => {
        const current = upload.current;
        const inputChanged = !sameInput(current.input, input);
        const restartInterruptedInput = current.retired && input.kind === 'active' &&
            sameInput(current.input, input);
        if (inputChanged) retireCurrent();
        if (inputChanged || restartInterruptedInput) {
            // A retired pending request needs a passive-effect replay after Suspense reveal.
            setRequestGeneration((generation) => generation + 1);
        }
        // A same-input setter replacement keeps the request token and updates its writers.
        setters.current = { setLoading, setDataset, setLoadingMessage };
    }, [dataset, edges, nodes, bindings, apiKey, graphistryHost,
        setLoading, setDataset, setLoadingMessage]);

    useCommittedEffect(() => () => {
        const current = upload.current;
        // A completed result belongs to the still-mounted Graphistry input across Suspense reveal.
        if (current.settled) return;
        if (current.sub || current.input.kind === 'active' || current.retired) {
            // Retire before cancellation and keep the input so reveal can restart pending work
            // or clear loading if the hidden props have since become idle.
            upload.current = { input: current.input, sub: null, retired: true };
            if (current.sub) current.sub.unsubscribe();
            return;
        }
        // StrictMode's initial effect replay starts from idle before passive upload setup.
        upload.current = { input: initialInput, sub: null };
    }, []);

    const writeOwned = (request, setterName, value) => {
        if (upload.current !== request) return false;
        setters.current[setterName](value);
        return upload.current === request;
    };

    useEffect(() => {
        const previous = upload.current;
        if (sameInput(previous.input, input) && !previous.retired) return;

        const request = { input, sub: null };
        upload.current = request;

        if (input.kind === 'explicit') return;

        if (input.kind === 'idle' || input.kind === 'invalid') {
            if (input.kind === 'invalid' || previous.input.kind !== 'idle') {
                if (!writeOwned(request, 'setLoading', false)) return;
                writeOwned(request, 'setDataset', null);
            }
            return;
        }

        if (!writeOwned(request, 'setLoading', true)) return;
        if (!writeOwned(request, 'setDataset', null)) return;
        if (!writeOwned(request, 'setLoadingMessage', 'Uploading graph')) return;

        const payload = {
            type: 'edgelist',
            name: createGraphName(),
            graph: input.edges,
            labels: input.nodes,
            bindings: input.bindings
        };
        // The URL carries the API key and the payload carries the user's graph: neither is logged.
        const url = (input.graphistryHost || '') + '/etl?key=' + encodeURIComponent(input.apiKey) +
            '&apiversion=1&agent=' + encodeURIComponent("'client-api-react'");
        const subscription = ajax({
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
                    if (!writeOwned(request, 'setLoading', false)) return;
                    if (!writeOwned(request, 'setDataset', response.dataset)) return;
                    request.settled = true;
                },
                error(error) {
                    if (!writeOwned(request, 'setLoading', false)) return;
                    if (!writeOwned(request, 'setDataset', null)) return;
                    if (!writeOwned(request, 'setLoadingMessage', 'Error uploading graph')) return;
                    request.settled = true;
                    console.error('error uploading graph', error);
                }
            });
        if (upload.current === request) request.sub = subscription;
        else subscription.unsubscribe();
    }, [dataset, edges, nodes, bindings, apiKey, graphistryHost, requestGeneration]);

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
    const currentUploadInput = {
        edges: props.edges, nodes: props.nodes, bindings: props.bindings,
        apiKey: props.apiKey, graphistryHost: props.graphistryHost
    };
    const [datasetState, setDatasetState] = useState({ value: props.dataset, owner: null });
    const dataset = datasetState.value;
    const setDataset = (value) => setDatasetState({
        value,
        owner: typeof value === 'string' ? currentUploadInput : null
    });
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
            setDatasetState({ value: props.dataset, owner: null });
        }
    }, [props.dataset, prevDataset, dataset]);

    useEffect(() => {
        if ((prevSub != gSub) && prevSub) {
            console.debug('unsubscribing prev iframe g sub');
            prevSub.unsubscribe();
        }
    }, [prevSub, gSub]);

    useEffect(() => {
        if (gObs && gSub && !gSub.closed && onUpdateObservableG) {
            onUpdateObservableG(gErr, {observable: gObs, subscription: gSub});
            return () => onUpdateObservableG(undefined, undefined);
        }
    }, [gObs, gSub, onUpdateObservableG]);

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
        const isCurrentClient = () => !!g && gRef.current === g;
        if (!isCurrentClient() || !onSelectionUpdate) return;
        const sub = selectionUpdates(g, selectionUpdateOptions)
            .subscribe(
                (v) => { if (isCurrentClient()) onSelectionUpdate(undefined, v); },
                (error) => { if (isCurrentClient()) onSelectionUpdate(error); }
            );
        if (!isCurrentClient() || sub.closed) {
            sub.unsubscribe();
            return;
        }
        return () => sub.unsubscribe();
    }, [g, onSelectionUpdate, selectionUpdateOptions])

    useEffect(() => {
        const isCurrentClient = () => !!g && gRef.current === g;
        if (!isCurrentClient() || !onLabelsUpdate) return;
        const sub = subscribeLabels({
            g,
            onChange: (v) => { if (isCurrentClient()) onLabelsUpdate(undefined, {change: v}); },
            onExit: (v) => { if (isCurrentClient()) onLabelsUpdate(undefined, {exit: v}); },
            onError: (e) => { if (isCurrentClient()) onLabelsUpdate(e); }
        });
        if (!isCurrentClient() || sub.closed) {
            sub.unsubscribe();
            return;
        }
        return () => sub.unsubscribe();
    }, [g, onLabelsUpdate])

    useEffect(() => {
        const isCurrentClient = () => !!g && gRef.current === g;
        if (!isCurrentClient() || !onPlayComplete) return;
        const sub = playUpdates(g)
            .subscribe(
                (v) => { if (isCurrentClient()) onPlayComplete(undefined, v); },
                (error) => { if (isCurrentClient()) onPlayComplete(error); }
            );
        if (!isCurrentClient() || sub.closed) {
            sub.unsubscribe();
            return;
        }
        return () => sub.unsubscribe();
    }, [g, onPlayComplete])

    const datasetForFrame = typeof props.dataset === 'string'
        ? props.dataset
        : datasetState.owner && sameUploadInput(datasetState.owner, currentUploadInput)
            ? datasetState.value
            : undefined;
    const url = graphURL({
        graphistryHost, play, showInfo, showMenu, showSplashScreen, dataset: datasetForFrame,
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
    if (datasetForFrame) {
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

const GraphistryReact = {
  Client,
  ClientPKey,
  Graphistry,
  ETLUploader,
  REACT_SETTING_NAMES,
  URL_PARAM_NAMES,
  selectionUpdates,
  subscribeLabels,
  playUpdates
};
export default GraphistryReact;
