// Loopback-only: the real page and the real endpoint, with a mail transport that keeps letters in memory.
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import inquiry from '../../api/mellow-inquiry.js';

const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const TYPES = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.png':'image/png', '.webp':'image/webp'};
const mails = [];
const make = GMAIL_APP_PASSWORD => inquiry.createHandler({env:{GMAIL_APP_PASSWORD},
  transportFactory:() => ({sendMail:async mail => { mails.push(mail); return {accepted:[mail.to]}; }})});
let handler = make('abcdefghijklmnop');

// Opened by hand, the page must not send local visits to the real analytics account.
const standalone = process.argv[1] === fileURLToPath(import.meta.url);

export const origin = 'http://127.0.0.1:8003';
export const sent = () => mails;
// A fresh handler also resets the per-visitor sending limit.
export const reset = ({enabled = true} = {}) => { mails.length = 0; handler = make(enabled ? 'abcdefghijklmnop' : ''); };
export const server = http.createServer(async (req, res) => {
  const {pathname} = new URL(req.url, origin);
  if (pathname === '/api/mellow-inquiry') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    req.body = Buffer.concat(chunks).toString();
    res.status = code => { res.statusCode = code; return {json:data => res.setHeader('Content-Type', 'application/json') && res.end(JSON.stringify(data))}; };
    return handler(req, res);
  }
  const file = path.join(root, decodeURIComponent(pathname));
  if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(403).end();
  for (const candidate of path.extname(file) ? [file] : [path.join(file, 'index.html')]) {
    try {
      let body = await readFile(candidate);
      if (standalone && pathname === '/assets/consent.js') body = body.toString().replace('https://www.googletagmanager.com/', '/stopped-measurement/');
      return res.writeHead(200, {'Content-Type':TYPES[path.extname(candidate)] || 'application/octet-stream'}).end(body);
    } catch { /* Falls through to 404. */ }
  }
  res.writeHead(404).end();
});
if (standalone) server.listen(8003, '127.0.0.1', () => console.log(origin + '/m2wellness'));
