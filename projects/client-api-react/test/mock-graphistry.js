import React, { useImperativeHandle } from 'react';
export { playUpdates, selectionUpdates, subscribeLabels } from './mock-client-api.js';

export let currentGraphistryProps = {};
export const Graphistry = React.forwardRef(function MockGraphistry(props, ref) {
    currentGraphistryProps = props;
    useImperativeHandle(ref, () => ({ mockGraphistry: true }), []);
    return null;
});
