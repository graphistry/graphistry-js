export function graphistryHostForLocation(location, defaultHost) {
  const { hostname, protocol, host, pathname } = location;
  if (hostname === 'github.com' || hostname === 'graphistry.github.io') {
    return 'https://hub.graphistry.com';
  }

  const pathPrefix = (pathname.match(/^(.*)\/static\/js-docs(?:\/|$)/) || ['', ''])[1];
  if (pathPrefix || /\/static\/js-docs(?:\/|$)/.test(pathname)) {
    return `${protocol}//${host}${pathPrefix}`;
  }

  return defaultHost || `${protocol}//${hostname}`;
}
