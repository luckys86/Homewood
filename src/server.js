#!/usr/bin/env node
// HTTP-сервер: отдаёт веб-интерфейс, ядро расчёта для браузера и JSON API.

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculate, partsToCsv, MATERIALS, SpecError } from './core/index.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const STATIC = [
  { prefix: '/core/', dir: path.join(root, 'core') },
  { prefix: '/', dir: path.join(root, '..', 'public') },
];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml' };

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1e6) throw new SpecError('Слишком большой запрос');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw new SpecError('Некорректный JSON');
  }
}

async function serveStatic(req, res, urlPath) {
  for (const { prefix, dir } of STATIC) {
    if (!urlPath.startsWith(prefix)) continue;
    let rel = decodeURIComponent(urlPath.slice(prefix.length)) || 'index.html';
    const file = path.resolve(dir, rel);
    if (!file.startsWith(dir + path.sep)) return send(res, 403, { error: 'Forbidden' });
    try {
      const data = await readFile(file);
      return send(res, 200, data, TYPES[path.extname(file)] || 'application/octet-stream');
    } catch {
      // пробуем следующий каталог
    }
  }
  send(res, 404, { error: 'Not found' });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (url.pathname === '/api/materials' && req.method === 'GET') {
        return send(res, 200, MATERIALS);
      }
      if (url.pathname === '/api/calculate' && req.method === 'POST') {
        return send(res, 200, calculate(await readJson(req)));
      }
      if (url.pathname === '/api/parts.csv' && req.method === 'POST') {
        const result = calculate(await readJson(req));
        res.setHeader('Content-Disposition', 'attachment; filename="parts.csv"');
        return send(res, 200, '﻿' + partsToCsv(result.parts), 'text/csv; charset=utf-8');
      }
      if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'Not found' });
      if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
      return serveStatic(req, res, url.pathname);
    } catch (err) {
      if (err instanceof SpecError) return send(res, 400, { error: err.message });
      console.error(err);
      return send(res, 500, { error: 'Внутренняя ошибка' });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => console.log(`Homewood: http://localhost:${port}`));
}
