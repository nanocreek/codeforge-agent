/**
 * Reverse proxy to OpenHands runtime
 */

import httpProxy from 'http-proxy';

export function createProxy(getTarget: () => string) {
  const proxy = httpProxy.createProxyServer({
    ws: true,
    changeOrigin: true
  });

  proxy.on('error', (err, _req, res) => {
    console.error('Proxy error:', err.message);
    if ('writeHead' in res && typeof res.writeHead === 'function') {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        error: 'Bad Gateway',
        message: 'OpenHands runtime is not available',
        details: err.message
      }));
    }
  });

  proxy.on('proxyReq', (proxyReq, req) => {
    const target = getTarget();
    console.log(`[proxy] ${req.method} ${req.url} -> ${target}${req.url}`);
  });

  const middleware = (req: any, res: any) => {
    const target = getTarget();
    proxy.web(req, res, { target });
  };

  const upgradeHandler = (req: any, socket: any, head: any) => {
    const target = getTarget();
    console.log(`[proxy] WebSocket upgrade: ${req.url} -> ${target}`);
    proxy.ws(req, socket, head, { target });
  };

  return { proxy, middleware, upgradeHandler };
}
