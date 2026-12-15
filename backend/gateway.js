const http = require('http');
const { isIP } = require('node:net');
const { existsSync } = require('node:fs');
const { createRateLimiter } = require('./security');
const path = require('path');
const express = require('express');
const helmet = require('helmet');

const app = express();
const server = http.createServer(app);
const projectRoot = path.resolve(__dirname, '..');

app.disable('x-powered-by');
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);

function forwardedHeaders(req, port) {
  const headers = { ...req.headers };
  delete headers.forwarded;
  delete headers['x-real-ip'];
  delete headers['x-forwarded-proto'];
  const forwarded = process.env.TRUST_PROXY === 'true'
    ? req.headers['x-forwarded-for']?.split(',').at(-1).trim() : null;
  return {
    ...headers,
    host: `127.0.0.1:${port}`,
    'x-forwarded-for': isIP(forwarded) ? forwarded : req.socket.remoteAddress,
  };
}

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      connectSrc: ["'self'", 'ws:', 'wss:'],
      fontSrc: ["'self'", 'data:'],
      imgSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

function proxyHttp(port, prefix, targetPrefix = '/api') {
  return (req, res) => {
    const targetPath = `${targetPrefix}${req.originalUrl.slice(prefix.length).replace(/^\?(.*)/, '/?$1') || '/'}`;
    const proxyRequest = http.request({
      hostname: '127.0.0.1',
      port,
      path: targetPath,
      method: req.method,
      headers: forwardedHeaders(req, port),
    }, (proxyResponse) => {
      if (res.destroyed) {
        proxyResponse.destroy();
        return;
      }
      proxyResponse.on('error', () => res.destroy());
      res.writeHead(proxyResponse.statusCode, proxyResponse.headers);
      proxyResponse.pipe(res);
    });

    proxyRequest.on('error', () => {
      if (!res.headersSent && !res.destroyed) {
        res.status(502).json({ error: 'Application service is unavailable' });
      }
    });
    res.once('close', () => {
      if (!res.writableFinished) proxyRequest.destroy();
    });
    req.pipe(proxyRequest);
  };
}

const adminPort = process.env.ADMIN_API_PORT || 5050;
const studentPort = process.env.STUDENT_API_PORT || 5004;
app.use('/api', createRateLimiter());
app.use('/api/admin', proxyHttp(adminPort, '/api/admin'));
app.use('/api/student', proxyHttp(studentPort, '/api/student'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint not found' }));
app.use('/student-socket', proxyHttp(studentPort, '/student-socket', '/socket.io'));

const adminBuild = path.join(projectRoot, 'frontend/admin-module/build');
const studentBuild = path.join(projectRoot, 'frontend/student-module/build');
const dashboardBuild = path.join(projectRoot, 'frontend/main-dashboard/build');

function serviceReady(port) {
  return new Promise((resolve) => {
    const request = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 1500 }, (response) => {
      response.resume();
      resolve(response.statusCode === 200);
    });
    request.on('timeout', () => request.destroy());
    request.on('error', () => resolve(false));
  });
}

app.get('/health', async (req, res) => {
  const builds = [adminBuild, studentBuild, dashboardBuild];
  const ready = builds.every((build) => existsSync(path.join(build, 'index.html'))) &&
    (await Promise.all([serviceReady(adminPort), serviceReady(studentPort)])).every(Boolean);
  res.sendStatus(ready ? 200 : 503);
});

app.use('/admin', express.static(adminBuild, { index: false, maxAge: '1d' }));
app.get(/^\/admin(?:\/.*)?$/, (req, res) => res.sendFile(path.join(adminBuild, 'index.html')));
app.use('/student', express.static(studentBuild, { index: false, maxAge: '1d' }));
app.get(/^\/student(?:\/.*)?$/, (req, res) => res.sendFile(path.join(studentBuild, 'index.html')));
app.use(express.static(dashboardBuild, { index: false, maxAge: '1d' }));
app.get(/.*/, (req, res) => res.sendFile(path.join(dashboardBuild, 'index.html')));

function proxyWebSocket(request, socket, head) {
  const proxyRequest = http.request({
    hostname: '127.0.0.1',
    port: studentPort,
    path: request.url.replace(/^\/student-socket/, '/socket.io'),
    method: request.method,
    headers: forwardedHeaders(request, studentPort),
  });

  let upstreamSocket;
  function closeUpstream() {
    if (upstreamSocket) upstreamSocket.destroy();
    else proxyRequest.destroy();
  }
  socket.on('error', closeUpstream);
  socket.once('close', closeUpstream);

  proxyRequest.on('upgrade', (response, proxySocket, proxyHead) => {
    upstreamSocket = proxySocket;
    proxySocket.on('error', () => socket.destroy());
    proxySocket.once('close', () => socket.destroy());
    if (socket.destroyed) {
      proxySocket.destroy();
      return;
    }
    socket.write(`HTTP/1.1 101 Switching Protocols\r\n${Object.entries(response.headers)
      .map(([name, value]) => `${name}: ${value}`)
      .join('\r\n')}\r\n\r\n`);
    if (proxyHead.length) socket.write(proxyHead);
    if (head.length) proxySocket.write(head);
    proxySocket.pipe(socket).pipe(proxySocket);
  });
  proxyRequest.on('response', (response) => {
    response.resume();
    socket.end(`HTTP/1.1 ${response.statusCode} ${http.STATUS_CODES[response.statusCode]}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  });
  proxyRequest.on('error', () => socket.destroy());
  proxyRequest.end();
}

server.on('upgrade', (request, socket, head) => {
  if (/^\/student-socket\/?(?:\?|$)/.test(request.url)) {
    proxyWebSocket(request, socket, head);
    return;
  }
  socket.destroy();
});

const port = process.env.PORT || process.env.APP_PORT || 3000;
const host = process.env.APP_HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
server.listen(port, host, () => {
  console.log(`UDMS is available at http://localhost:${port}`);
});
