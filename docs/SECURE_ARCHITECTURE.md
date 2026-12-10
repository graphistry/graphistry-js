# Secure architecture for Graphistry JavaScript clients

## Current trust boundary

Browser code is public to every person who can load the page. Do not put Graphistry usernames, passwords, personal key IDs or secrets, API tokens, or other credentials in browser source, environment variables exposed at build time, HTML, URLs, or shipped JavaScript/source maps.

`@graphistry/client-api` and `@graphistry/client-api-react` control an embedded Graphistry visualization through the documented iframe protocol. They do not turn browser code into a trusted upload client. The `Client` and `ClientPKey` classes from `@graphistry/node-api` / `@graphistry/js-upload-api` are server-side upload clients and must run in a trusted Node.js process. Load their credentials from a secret manager or process environment on that server.

A visualization URL, dataset identifier, session identifier, or share link may itself grant access depending on the server's sharing configuration. Treat access-bearing URLs as sensitive and set dataset privacy deliberately. Do not place secrets in query parameters.

## Recommended shape

1. Keep upload credentials in a trusted backend and use `@graphistry/node-api` there.
2. Return only the visualization URL or other explicitly approved browser-safe data to the frontend.
3. Embed that visualization with `@graphistry/client-api` or `@graphistry/client-api-react` and use their documented APIs.
4. Keep any application-specific authorization checks on the server that owns the data.

## Planned work

Server-provisioned browser session work is planned; see the [authentication and session roadmap](https://github.com/graphistry/graphistry-js/issues/220). No new browser session API has been approved. Do not invent or depend on an endpoint or session-creation API; follow the current package documentation until a supported design is released.

## References

- [Browser client API](../projects/client-api/README.md)
- [React client API and hooks](../projects/client-api-react/README.md)
- [Node upload API](../projects/node-api/README.md)
- [Graphistry REST API documentation](https://hub.graphistry.com/docs/api/)
