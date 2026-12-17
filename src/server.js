'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const TASKS_JS = path.join(__dirname, 'tasks.js');
const VERSION = process.env.APP_VERSION || 'dev';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; style-src 'self'; script-src 'self'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
};

function send(res, status, body, contentType) {
  res.writeHead(status, { 'Content-Type': contentType, ...SECURITY_HEADERS });
  res.end(body);
}

function sendJson(res, status, payload) {
  send(res, status, JSON.stringify(payload), MIME_TYPES['.json']);
}

function resolveStaticFile(urlPath) {
  if (urlPath === '/tasks.js') {
    return TASKS_JS;
  }
  const requested = urlPath === '/' ? '/index.html' : urlPath;
  const filePath = path.normalize(path.join(PUBLIC_DIR, requested));
  // Impede path traversal (ex.: /../../etc/passwd)
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    return null;
  }
  return filePath;
}

function createServer() {
  return http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { error: 'Método não permitido' });
    }

    // Endpoints de observabilidade usados por health checks (SRE)
    if (pathname === '/health') {
      return sendJson(res, 200, { status: 'ok', uptime: process.uptime() });
    }
    if (pathname === '/version') {
      return sendJson(res, 200, { version: VERSION });
    }

    const filePath = resolveStaticFile(pathname);
    if (!filePath) {
      return sendJson(res, 403, { error: 'Acesso negado' });
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        return sendJson(res, 404, { error: 'Não encontrado' });
      }
      const type = MIME_TYPES[path.extname(filePath)] || 'application/octet-stream';
      return send(res, 200, data, type);
    });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const server = createServer();
  server.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port} (versão ${VERSION})`);
  });
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}

module.exports = { createServer };
