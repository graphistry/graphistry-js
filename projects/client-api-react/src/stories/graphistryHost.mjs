export function graphistryHostForLocation({ hostname, protocol, host, pathname }) {
  if (hostname === 'github.com' || hostname === 'graphistry.github.io') {
    return 'https://hub.graphistry.com';
  }

  const pathPrefix = (pathname.match(/^(.*)\/static\/js-docs(?:\/|$)/) || ['', ''])[1];
  if (pathPrefix || /\/static\/js-docs(?:\/|$)/.test(pathname)) {
    return `${protocol}//${host}${pathPrefix}`;
  }

  return `${protocol}//${hostname}`;
}
