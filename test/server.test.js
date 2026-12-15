import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sk-')), P = 8391, U = `http://127.0.0.1:${P}`; let proc, gh, cookie;
const start = () => new Promise(ok => { proc = spawn(process.execPath, ['server.js'], { env: { ...process.env, GITHUB_TOKEN: '', GITHUB_API: `http://127.0.0.1:${gh.address().port}`, DATA_DIR: dir, PORT: P, ADMIN_PASSWORD: 'uma-palavra-longa' } }); proc.stdout.on('data', d => String(d).includes('ShowKit em') && ok()); proc.stderr.on('data', d => console.error(String(d))); });
const call = (m, p, body, h = {}) => fetch(U + p, { method: m, body: body instanceof Uint8Array ? body : body && JSON.stringify(body), headers: { Origin: U, ...(cookie ? { Cookie: cookie } : {}), ...h } });
const login = async p => { const r = await call('POST', '/api/login', { password: p }); if (r.ok) cookie = r.headers.get('set-cookie').split(';')[0]; return r; };
before(async () => {
  gh = http.createServer((q, r) => { if (q.headers['if-none-match'] === 'e1') { r.writeHead(304); return r.end(); } r.setHeader('etag', 'e1'); r.end(JSON.stringify({ tag_name: 'v9.9.9', published_at: '2026-12-01T10:00:00Z', body: '## Novo\n- **Isto** <b>e</b> [aquilo](http://x)', assets: [{ name: 'notas.txt', browser_download_url: 'https://github.com/a/notas.txt' }, { name: 'PDFSHOW-Setup-9.9.9.exe', browser_download_url: 'https://github.com/a/PDFSHOW-Setup-9.9.9.exe', size: 5 }] })); }).listen(0);
  await new Promise(r => gh.once('listening', r)); await start();
});
after(() => { proc.kill(); gh.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('páginas públicas', async () => {
  const r = await fetch(U + '/app/pdfshow'), t = await r.text(); assert.equal(r.status, 200); assert.match(t, /<title>PDFSHOW \|/); assert.match(t, /og:image/);
  assert.equal((await fetch(U + '/app/nao-existe')).status, 404); assert.equal((await fetch(U + '/sitemap.xml')).status, 200); assert.equal((await fetch(U + '/admin/')).status, 200);
  for (const p of ['/..%2f..%2fserver.js', '/server.js', '/media/..%2fadmin.json', '/%2e%2e/data/admin.json', '/media/admin.json']) { const x = await fetch(U + p); assert.equal(x.status, 404, p); assert.doesNotMatch(await x.text(), /"hash"|scryptSync/); }
});
test('sem sessão não se altera nada', async () => {
  for (const [m, p] of [['GET', '/api/content'], ['PUT', '/api/content'], ['POST', '/api/media?name=a'], ['DELETE', '/api/media/a.png'], ['GET', '/api/history'], ['POST', '/api/password'], ['POST', '/api/sync']]) assert.equal((await call(m, p, m === 'GET' ? null : {})).status, 401, m + p);
  assert.equal((await call('POST', '/api/login', { password: 'uma-palavra-longa' }, { Origin: 'https://outro.pt' })).status, 403);
});
test('publicar, conflito, esconder e histórico', async () => {
  assert.equal((await login('errada')).status, 401); assert.equal((await login('uma-palavra-longa')).status, 200);
  const { content } = await (await call('GET', '/api/content')).json(), rev = content.rev; content.apps[0].tagline.pt = '</script><script>alert(1)</script>'; content.apps[0].download = 'javascript:alert(1)'; content.apps[1].visible = false; content.apps[0].lixo = 1;
  const r = await call('PUT', '/api/content', { content, rev }); assert.equal(r.status, 200); const n = (await r.json()).content; assert.equal(n.apps[0].download, ''); assert.equal(n.apps[0].lixo, undefined);
  assert.equal((await call('PUT', '/api/content', { content, rev })).status, 409);
  const h = await (await fetch(U + '/')).text(); assert.doesNotMatch(h, /<script>alert/); const pub = await (await fetch(U + '/content.json')).json(); assert.ok(!pub.apps.some(a => a.id === content.apps[1].id)); assert.equal((await fetch(U + '/app/' + content.apps[1].id)).status, 404);
  const dup = structuredClone(n); dup.apps[1].id = dup.apps[0].id; assert.equal((await call('PUT', '/api/content', { content: dup, rev: n.rev })).status, 400);
  const H = await (await call('GET', '/api/history')).json(); assert.equal(H.length, 1); assert.equal((await (await call('GET', '/api/history/' + H[0].id)).json()).apps.length, content.apps.length);
});
test('imagens', async () => {
  assert.equal((await call('POST', '/api/media?name=x', new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'))).status, 415);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), r = await call('POST', '/api/media?name=../../Olá%20Mundo', png), { src } = await r.json(); assert.match(src, /^media\/ola-mundo-[0-9a-f]{8}\.png$/); assert.equal((await fetch(U + '/' + src)).headers.get('content-type'), 'image/png'); assert.equal((await call('DELETE', '/api/' + src)).status, 200);
  assert.equal((await call('DELETE', '/api/media/icon-pdfshow.webp')).status, 409);
});
test('versões do GitHub', async () => {
  const { releases } = await (await call('POST', '/api/sync')).json(), x = releases['NunesDanielPT/PDFSHOW']; assert.equal(x.version, 'v9.9.9'); assert.match(x.url, /PDFSHOW-Setup-9\.9\.9\.exe$/); assert.equal(x.notes, 'Novo\n• Isto e aquilo'); assert.equal((await (await call('POST', '/api/sync')).json()).bad, 0);
});
test('reinício mantém tudo, mudar palavra-passe, limite de tentativas', async () => {
  proc.kill(); await new Promise(r => proc.once('exit', r)); await start(); assert.equal((await call('GET', '/api/content')).status, 200);
  assert.equal((await call('POST', '/api/password', { current: 'uma-palavra-longa', next: 'curta' })).status, 400); assert.equal((await call('POST', '/api/password', { current: 'uma-palavra-longa', next: 'outra-palavra-longa' })).status, 200); cookie = '';
  assert.equal((await login('uma-palavra-longa')).status, 401); for (let i = 0; i < 6; i++) await login('x'); assert.equal((await login('outra-palavra-longa')).status, 429);
});
