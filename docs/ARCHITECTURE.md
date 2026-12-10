# Graphistry architecture and sharing

Graphistry is a hosted graph visualization system: the visualization runs in an iframe and streams with a Graphistry server. Browser packages create or control that iframe; a trusted Node service uploads files and datasets; the browser then opens a dataset through an authorized URL or dataset identifier.

## Upload and viewing flow

A trusted service uploads node and edge files and creates dataset metadata. It gives the browser a dataset ID or authorized URL. The browser embeds the visualization and can use documented client API interactions to change filters, settings, and other supported state. The visualization downloads data and performs interactive requests through the server. Session configuration may override settings established at upload time.

Uploads and downloads are deliberately separate. Use Parquet or Apache Arrow for columnar data, speed, and reliability where practical. A dataset is mostly metadata and can reuse uploaded files, so create a new dataset over existing file IDs when only metadata or visualization settings change. JSON is convenient for smaller payloads; parser options support row-oriented JSON.

Browser code should only embed a visualization the user is authorized to view. Keep upload credentials on a trusted server and do not use browser-exported upload classes.

## Self-hosted deployments

The Node API accepts server connection settings for protocol, upload host, and browser-facing client protocol hostname. Configure the upload endpoint and browser URL independently when the deployment topology requires it. A browser URL can use the public host while uploads use an internal host. The browser API also accepts an explicit expected iframe origin; see [client API origins](../projects/client-api/REFERENCE.md#origins-and-navigation).

## Sharing and privacy

A dataset identifier or visualization URL may grant access to its contents. Treat it as a capability and share it only with intended viewers. Datasets are immutable snapshots of uploaded files; visualization session state (such as filters) can change independently. Set dataset privacy explicitly using the supported upload configuration rather than relying on assumed defaults. See the [REST API docs](https://hub.graphistry.com/docs/api/) and [Node dataset configuration](../projects/node-api/REFERENCE.md#dataset-configuration-and-privacy).

For current authentication guidance, see [secure architecture](SECURE_ARCHITECTURE.md). Do not infer a browser session API from this overview; session-based authentication is planned separately.
