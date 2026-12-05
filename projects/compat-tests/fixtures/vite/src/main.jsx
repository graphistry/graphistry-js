import React from 'react';
import { createRoot } from 'react-dom/client';
import { Graphistry } from '@graphistry/client-api-react';

createRoot(document.getElementById('root')).render(
    <Graphistry dataset="Miserables" graphistryHost="https://hub.graphistry.com" />
);
