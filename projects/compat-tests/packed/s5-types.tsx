import React from 'react';
import { Client, ClientPKey, ETLUploader, Graphistry, REACT_SETTING_NAMES, URL_PARAM_NAMES } from '@graphistry/client-api-react';
import type { GraphistryHandle, GraphistryProps } from '@graphistry/client-api-react';
const props: GraphistryProps = {
    dataset: 'Miserables',
    graphistryHost: 'https://hub.graphistry.com',
    showToolbar: true,
    encodeAxis: { x: 'degree' },
    bindings: { idField: 'id', sourceField: 'source', destinationField: 'destination' },
};
const ref = React.createRef<GraphistryHandle>();
const view = <Graphistry {...props} ref={ref} />;
const client: Client | ClientPKey | undefined = undefined;
const uploader = <ETLUploader setLoading={() => {}} setDataset={() => {}} setLoadingMessage={() => {}} />;
const setting: string | undefined = REACT_SETTING_NAMES[0];
const param: string | undefined = URL_PARAM_NAMES[0];
void [view, client, uploader, setting, param];
