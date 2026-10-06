// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

/*
 * server.js: serves this folder for local development, with the
 * Content-Security-Policy header that lets Studio frame the page.
 * Node.js 18 or later, no dependencies.
 *
 *   node server.js                 # http://localhost:8080
 *   PORT=3000 node server.js
 *
 * STUDIO_ORIGIN and INGESTION_ORIGIN take space-separated origins, for a
 * private Studio deployment or a local mock of Studio.
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 8080;
const STUDIO_ORIGIN = process.env.STUDIO_ORIGIN || 'https://studio.edgeimpulse.com';
const INGESTION_ORIGIN = process.env.INGESTION_ORIGIN || 'https://ingestion.edgeimpulse.com';
const ROOT = __dirname;

// The page loads nothing from other hosts. It only calls the Studio and
// ingestion APIs, and only Studio (or the page itself) may frame it.
const CSP = [
    "default-src 'self'",
    "base-uri 'self'",
    `connect-src 'self' ${STUDIO_ORIGIN} ${INGESTION_ORIGIN}`,
    "form-action 'self'",
    `frame-ancestors 'self' ${STUDIO_ORIGIN}`,
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "object-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
].join('; ');

const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
    // Never send X-Frame-Options: it would stop Studio from framing the page.
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-cache');

    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD' }).end();
        return;
    }

    let file;
    try {
        let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        if (pathname.endsWith('/')) pathname += 'index.html';
        file = path.join(ROOT, pathname);
        if (pathname.includes('\0') || !file.startsWith(ROOT + path.sep)) throw new Error('outside root');
    } catch {
        res.writeHead(400).end();
        return;
    }

    fs.readFile(file, (err, data) => {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
            return;
        }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
        res.end(req.method === 'HEAD' ? undefined : data);
    });
});

server.on('error', (err) => {
    console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is in use. Set PORT to use another one.` : err.message);
    process.exit(1);
});

server.listen(PORT, () => {
    console.log(`Serving ${ROOT} at http://localhost:${PORT}/`);
});
