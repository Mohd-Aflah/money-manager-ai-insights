// Local web server. Copyright (c) 2026 Mohammed Aflah. MIT Licence.
import http from 'node:http';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { advise, explain, UserError } from './advise.js';
const PUBLIC = new URL('../public/', import.meta.url),
  FILES = {
    '/': ['index.html', 'text/html'],
    '/app.js': ['app.js', 'text/javascript'],
    '/money.js': ['money.js', 'text/javascript'],
    '/forecast.js': ['forecast.js', 'text/javascript'],
    '/style.css': ['style.css', 'text/css'],
    '/example.csv': ['../examples/example.csv', 'text/csv'],
  },
  MAX = 64 * 1024;
const parse = (b) => {
  try {
    return JSON.parse(b);
  } catch {
    throw new UserError('Those figures could not be read.');
  }
};
export const createServer = (client) =>
  http.createServer(async (req, res) => {
    const json = (code, data) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(data)),
      path = req.url.split('?')[0];
    res.setHeader('x-content-type-options', 'nosniff');
    try {
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? ''))
        return json(403, { error: 'Open this app through localhost.' });
      if (req.method === 'POST' && req.headers.origin && req.headers.origin !== `http://${req.headers.host}`)
        return json(403, { error: 'Request blocked: it came from another site.' });
      if (req.method === 'GET' && FILES[path]) {
        const [f, t] = FILES[path];
        return res.writeHead(200, { 'content-type': t + '; charset=utf-8' }).end(await fs.readFile(new URL(f, PUBLIC)));
      }
      if (req.method === 'POST' && path === '/api/advise') {
        const parts = [];
        let n = 0;
        for await (const c of req) {
          n += c.length;
          if (n > MAX) throw new UserError('Those figures are too large to send.');
          parts.push(c);
        }
        const stop = new AbortController();
        res.on('close', () => stop.abort());
        return json(200, await advise(client, parse(Buffer.concat(parts)), stop.signal));
      }
      json(404, { error: 'Not found.' });
    } catch (e) {
      if (!(e instanceof UserError)) console.error(e.name, e.message);
      if (!res.headersSent && !res.destroyed) json(e instanceof UserError ? 422 : 502, { error: explain(e) });
    }
  });
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 3000;
  createServer(new Anthropic()).listen(port, '127.0.0.1', () =>
    console.log(`Money insights is running at http://localhost:${port}`),
  );
}
