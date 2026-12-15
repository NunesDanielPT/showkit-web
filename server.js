// ShowKit, site e painel de admin. Node 22, sem dependências.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { clean, merge, slug } from './clean.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(ROOT, 'public'), SEED = path.join(ROOT, 'seed');
const DATA = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data')), MEDIA = path.join(DATA, 'media'), HIST = path.join(DATA, 'history');
const PORT = +process.env.PORT || 8080, SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, ''), CATALOG = process.env.CATALOG_URL || 'https://raw.githubusercontent.com/NunesDanielPT/launcher-catalog/main/apps.json';
const EDITION = fs.readdirSync(path.join(SEED, 'base')).length + 1; // seed/base/N.json é o conteúdo de fábrica da edição N
const F = { content: path.join(DATA, 'content.json'), admin: path.join(DATA, 'admin.json'), sess: path.join(DATA, 'sessions.json'), rel: path.join(DATA, 'releases.json') };
const log = (...a) => console.log(new Date().toISOString(), ...a);
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const write = (f, s, mode) => { const t = `${f}.${process.pid}.tmp`; const h = fs.openSync(t, 'w', mode || 0o644); fs.writeSync(h, s); fs.fsyncSync(h); fs.closeSync(h); fs.renameSync(t, f); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/* ── arranque dos dados ── */
for (const d of [DATA, MEDIA, HIST]) fs.mkdirSync(d, { recursive: true });
for (const f of fs.readdirSync(path.join(SEED, 'media'))) { const to = path.join(MEDIA, f); if (!fs.existsSync(F.content) && !fs.existsSync(to)) fs.copyFileSync(path.join(SEED, 'media', f), to); }
if (!fs.existsSync(F.content)) write(F.content, JSON.stringify({ ...clean(readJ(path.join(SEED, 'content.json'))), edition: EDITION, rev: 1 }));
let content;
try { content = JSON.parse(fs.readFileSync(F.content, 'utf8')); }
catch (e) { const last = fs.readdirSync(HIST).filter(f => f.endsWith('.json')).sort().at(-1); if (!last) throw e; log('content.json estragado, a usar a última cópia:', last); fs.renameSync(F.content, F.content + '.estragado'); content = { ...readJ(path.join(HIST, last)), rev: Date.now() }; write(F.content, JSON.stringify(content)); }
if ((content.edition || 1) < EDITION) try { // atualização: textos e imagens novos entram, o que mudaste no painel fica
  const was = content.edition || 1, next = { ...clean(merge(clean(readJ(path.join(SEED, 'base', was + '.json'))), clean(content), clean(readJ(path.join(SEED, 'content.json'))))), edition: EDITION, rev: (content.rev || 0) + 1 };
  for (const f of fs.readdirSync(path.join(SEED, 'media'))) if (!fs.existsSync(path.join(MEDIA, f))) fs.copyFileSync(path.join(SEED, 'media', f), path.join(MEDIA, f));
  write(path.join(HIST, Date.now() + '.json'), JSON.stringify(content)); content = next; write(F.content, JSON.stringify(content)); log(`Conteúdo atualizado da edição ${was} para a ${EDITION}. A versão anterior está em Versões anteriores, no painel.`);
} catch (e) { log('Não consegui atualizar o conteúdo; o site continua com o que tinha.', e); }

/* ── palavra-passe e sessões ── */
const hash = (p, salt = crypto.randomBytes(16).toString('hex')) => ({ salt, hash: crypto.scryptSync(p, salt, 64).toString('hex') });
let admin = readJ(F.admin, null);
if (!admin || process.env.ADMIN_PASSWORD_RESET === '1') {
  let p = process.env.ADMIN_PASSWORD; const own = p && p.length >= 10;
  if (!own) { if (p) log('ADMIN_PASSWORD tem menos de 10 caracteres e foi ignorada.'); p = crypto.randomBytes(12).toString('base64url'); }
  admin = hash(p); write(F.admin, JSON.stringify(admin), 0o600); write(F.sess, '{}', 0o600);
  log(own ? 'Palavra-passe do admin definida a partir de ADMIN_PASSWORD.' : `Palavra-passe inicial do admin: ${p}  (muda-a em /admin > Definições)`);
}
const WEEK = 7 * 864e5; let sess = readJ(F.sess, {});
const saveS = () => { for (const k in sess) if (sess[k] < Date.now()) delete sess[k]; write(F.sess, JSON.stringify(sess), 0o600); };
const tok = q => (q.headers.cookie || '').split(/; */).find(c => c.startsWith('sk='))?.slice(3) || '';
const authed = q => { const t = tok(q); return !!t && sess[sha(t)] > Date.now(); };
const fails = new Map(), ip = q => (process.env.TRUST_PROXY !== '0' && String(q.headers['x-forwarded-for'] || '').split(',').at(-1).trim()) || q.socket.remoteAddress;
const blocked = k => { const f = fails.get(k); return f && f.n >= (k === '*' ? 40 : 6) && Date.now() < f.t ? Math.ceil((f.t - Date.now()) / 6e4) : 0; };
const fail = k => { const f = fails.get(k); fails.set(k, { n: f && Date.now() < f.t ? f.n + 1 : 1, t: Date.now() + 15 * 6e4 }); if (fails.size > 5000) fails.delete(fails.keys().next().value); };

/* ── versões a partir do GitHub ── */
let rel = readJ(F.rel, {}), syncing = null;
const GH = (process.env.GITHUB_API || 'https://api.github.com').replace(/\/$/, '');
const gh = (u, h = {}) => fetch(u, { headers: { 'User-Agent': 'showkit-site', Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {}), ...h }, signal: AbortSignal.timeout(15000) });
const repos = () => [content.site.launcher, ...content.apps].filter(a => /^[\w.-]+\/[\w.-]+$/.test(a?.repo || ''));
const sync = () => syncing ||= (async () => {
  let ok = 0, bad = 0;
  for (const a of repos()) try {
    const old = rel[a.repo], r = await gh(`${GH}/repos/${a.repo}/releases/latest`, old?.etag ? { 'If-None-Match': old.etag } : {});
    if (r.status === 304) { ok++; continue; } if (!r.ok) { bad++; log('GitHub', a.repo, r.status); if (r.status === 403 || r.status === 429) break; continue; }
    const j = await r.json(); let re; try { re = new RegExp(a.asset || '\\.(exe|msi)$', 'i'); } catch { re = /\.(exe|msi)$/i; }
    const f = (j.assets || []).find(x => re.test(x.name)) || (j.assets || []).find(x => /\.(exe|msi)$/i.test(x.name));
    rel[a.repo] = { etag: r.headers.get('etag') || '', version: String(j.tag_name || '').slice(0, 40), date: j.published_at || '', url: /^https:\/\/github\.com\//.test(f?.browser_download_url || '') ? f.browser_download_url : '', size: f?.size || 0, notes: String(j.body || '').replace(/<[^>]*>/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#+\s*/gm, '').replace(/^\s*[*-]\s+/gm, '• ').replace(/(\*\*|__|`)/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 3000) }; ok++;
  } catch (e) { bad++; log('GitHub', a.repo, e.message); }
  write(F.rel, JSON.stringify(rel)); return { ok, bad };
})().finally(() => syncing = null);
if (process.env.GITHUB_SYNC !== '0') { setTimeout(sync, 1500); setInterval(sync, 30 * 6e4).unref(); }
const pubRel = () => Object.fromEntries(repos().filter(a => rel[a.repo]).map(a => { const { etag, ...r } = rel[a.repo]; return [a.repo, r]; }));

/* ── páginas ── */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tr = o => o?.pt || o?.en || '', full = a => (a.name || '') + (a.name2 || '');
const visible = () => ({ ...content, apps: content.apps.filter(a => a.visible) });
const base = q => SITE_URL || `${q.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'}://${/^[\w.:-]+$/.test(q.headers.host || '') ? q.headers.host : 'localhost'}`;
function html(q, id) {
  const c = visible(), a = c.apps.find(x => x.id === id), s = c.site, t = a ? `${full(a)} | ${tr(a.category) || s.name}` : `${s.name} | ${tr(s.hero.title)}`, d = a ? tr(a.tagline) : tr(s.seo), b = base(q), im = a?.gallery[0]?.src || s.kit.image || s.launcher.icon;
  const headTags = `<base href="/"><meta name="description" content="${esc(d)}"><link rel="canonical" href="${esc(b + (a ? '/app/' + a.id : '/'))}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(d)}"><meta property="og:image" content="${esc(b + '/' + im)}"><meta name="twitter:card" content="summary_large_image">`;
  const body = a ? `<h1>${esc(full(a))}</h1><p>${esc(tr(a.tagline))}</p><p>${esc(tr(a.about))}</p><ul>${a.features.map(f => `<li>${esc(tr(f.t))}. ${esc(tr(f.d))}</li>`).join('')}</ul>` : `<h1>${esc(tr(s.hero.title))}</h1><p>${esc(tr(s.hero.text))}</p><ul>${c.apps.map(x => `<li><a href="/app/${x.id}">${esc(full(x))}</a> ${esc(tr(x.tagline))}</li>`).join('')}</ul>`;
  const { rev, edition, ...pub } = c;
  return fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').replace('<title>ShowKit</title>', () => `<title>${esc(t)}</title>`).replace('<!--HEAD-->', () => headTags).replace('<!--BODY-->', () => `<noscript><div class="wrap sec">${body}</div></noscript>`).replace('<!--DATA-->', () => `<script type="application/json" id="data">${JSON.stringify({ ...pub, releases: pubRel() }).replace(/</g, '\\u003c')}</script>`);
}

/* ── http ── */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" };
const zc = new Map();
function send(q, r, code, body, type = MIME['.json'], h = {}) {
  let b = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)); const H = { ...SEC, 'Content-Type': type, 'Cache-Control': 'no-store', ...h };
  if (/text|json|xml/.test(type)) { H.Vary = 'Accept-Encoding'; const ae = q.headers['accept-encoding'] || '', e = /\bbr\b/.test(ae) ? 'br' : /gzip/.test(ae) ? 'gzip' : ''; if (e && b.length > 900) { const k = e + sha(b); let z = zc.get(k); if (!z) { z = e === 'br' ? zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }) : zlib.gzipSync(b); zc.set(k, z); if (zc.size > 80) zc.delete(zc.keys().next().value); } b = z; H['Content-Encoding'] = e; } }
  H['Content-Length'] = b.length; r.writeHead(code, H); r.end(q.method === 'HEAD' ? undefined : b);
}
function file(q, r, dir, name, cache) {
  const f = path.join(dir, path.normalize('/' + name)); let st; try { st = fs.statSync(f); } catch { return false; } const type = MIME[path.extname(f).toLowerCase()]; if (!st.isFile() || !type) return false;
  const tag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`; if (q.headers['if-none-match'] === tag) { r.writeHead(304, { ETag: tag, 'Cache-Control': cache }); r.end(); return true; }
  send(q, r, 200, fs.readFileSync(f), type, { ETag: tag, 'Cache-Control': cache }); return true;
}
const bodyOf = (q, max) => new Promise((ok, no) => { let n = 0; const p = []; q.on('data', d => { n += d.length; if (n > max) { no(Object.assign(Error('O ficheiro é grande demais.'), { code: 413 })); q.destroy(); } else p.push(d); }); q.on('end', () => ok(Buffer.concat(p))); q.on('error', no); });
const jsonOf = async (q, max = 64e3) => { try { return JSON.parse((await bodyOf(q, max)).toString('utf8') || '{}'); } catch (e) { throw Object.assign(Error(e.code ? e.message : 'Pedido inválido.'), { code: e.code || 400 }); } };
const kind = b => b.length < 12 ? '' : b.subarray(0, 4).toString('hex') === '89504e47' ? 'png' : b.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'jpg' : b.subarray(0, 3).toString() === 'GIF' ? 'gif' : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : '';
const okName = n => /^[a-z0-9][a-z0-9._-]*\.(webp|png|jpg|gif)$/.test(n);
const media = () => { const u = JSON.stringify(content); return fs.readdirSync(MEDIA).filter(okName).map(n => { const s = fs.statSync(path.join(MEDIA, n)); return { src: 'media/' + n, size: s.size, time: s.mtimeMs, used: u.includes(`"media/${n}"`) }; }).sort((a, b) => b.time - a.time); };
const hist = () => fs.readdirSync(HIST).filter(f => /^\d+\.json$/.test(f)).sort().reverse();
function publish(next) {
  write(path.join(HIST, Date.now() + '.json'), JSON.stringify(content)); for (const f of hist().slice(60)) fs.unlinkSync(path.join(HIST, f));
  content = { ...next, edition: EDITION, rev: (content.rev || 0) + 1 }; write(F.content, JSON.stringify(content)); if (repos().some(a => !rel[a.repo]) && process.env.GITHUB_SYNC !== '0') sync(); return content;
}
async function api(q, r, p) {
  const m = q.method, J = (o, c = 200, h) => send(q, r, c, o, MIME['.json'], h), err = (c, t) => J({ error: t }, c);
  if (m !== 'GET') { const o = q.headers.origin; let same = false; try { same = !o ? q.headers['sec-fetch-site'] === 'same-origin' : new URL(o).host === q.headers.host; } catch { /* origem inválida */ } if (!same) return err(403, 'Origem não permitida.'); }
  const cookie = (v, age) => `sk=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${q.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;
  if (p === 'session' && m === 'GET') return J({ ok: authed(q) });
  if (p === 'login' && m === 'POST') {
    const w = blocked(ip(q)) || blocked('*'); if (w) return err(429, `Demasiadas tentativas. Tenta outra vez daqui a ${w} min.`); const { password } = await jsonOf(q);
    const h = crypto.scryptSync(String(password || '').slice(0, 200), admin.salt, 64); if (!crypto.timingSafeEqual(h, Buffer.from(admin.hash, 'hex'))) { fail(ip(q)); fail('*'); return err(401, 'Palavra-passe errada.'); }
    fails.delete(ip(q)); const t = crypto.randomBytes(32).toString('base64url'); sess[sha(t)] = Date.now() + WEEK; saveS(); return J({ ok: true }, 200, { 'Set-Cookie': cookie(t, WEEK / 1000) });
  }
  if (!authed(q)) return err(401, 'Entra outra vez no painel.');
  if (p === 'logout' && m === 'POST') { delete sess[sha(tok(q))]; saveS(); return J({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) }); }
  if (p === 'content' && m === 'GET') return J({ content, releases: pubRel() });
  if (p === 'content' && m === 'PUT') { const b = await jsonOf(q, 6e6); if (b.rev !== content.rev && !b.force) return J({ error: 'O site foi alterado noutro separador ou computador.', conflict: true }, 409); let c; try { c = clean(b.content); } catch (e) { return err(400, e.message); } return J({ content: publish(c), releases: pubRel() }); }
  if (p === 'media' && m === 'GET') return J(media());
  if (p === 'media' && m === 'POST') { const b = await bodyOf(q, 12e6), k = kind(b); if (!k) return err(415, 'Formato não suportado. Usa PNG, JPG, WebP ou GIF.'); const n = `${slug(new URL(q.url, 'http://x').searchParams.get('name') || 'imagem').slice(0, 50) || 'imagem'}-${sha(b).slice(0, 8)}.${k}`; write(path.join(MEDIA, n), b); return J({ src: 'media/' + n }); }
  if (p.startsWith('media/') && m === 'DELETE') { const n = p.slice(6); if (!okName(n)) return err(400, 'Nome inválido.'); if (media().find(x => x.src === 'media/' + n)?.used) return err(409, 'Esta imagem está a ser usada no site.'); try { fs.unlinkSync(path.join(MEDIA, n)); } catch { return err(404, 'A imagem já não existe.'); } return J({ ok: true }); }
  if (p === 'history' && m === 'GET') return J(hist().map(f => { const c = readJ(path.join(HIST, f), null); return { id: f.slice(0, -5), time: +f.slice(0, -5), apps: c?.apps?.length || 0, rev: c?.rev || 0 }; }));
  const h = p.match(/^history\/(\d+)$/); if (h && m === 'GET') { const c = readJ(path.join(HIST, h[1] + '.json'), null); return c ? J(clean(c)) : err(404, 'Essa versão já não existe.'); }
  if (p === 'password' && m === 'POST') { const b = await jsonOf(q), k = blocked(ip(q)); if (k) return err(429, `Demasiadas tentativas. Tenta outra vez daqui a ${k} min.`); if (!crypto.timingSafeEqual(crypto.scryptSync(String(b.current || '').slice(0, 200), admin.salt, 64), Buffer.from(admin.hash, 'hex'))) { fail(ip(q)); return err(401, 'A palavra-passe atual está errada.'); } if (String(b.next || '').length < 10) return err(400, 'Usa pelo menos 10 caracteres.'); admin = hash(String(b.next).slice(0, 200)); write(F.admin, JSON.stringify(admin), 0o600); const me = sha(tok(q)); sess = { [me]: sess[me] }; saveS(); return J({ ok: true }); }
  if (p === 'sync' && m === 'POST') { const x = await sync(); return J({ ...x, releases: pubRel() }); }
  if (p === 'catalog' && m === 'GET') { try { const x = await fetch(CATALOG, { signal: AbortSignal.timeout(12000) }); if (!x.ok) throw Error(x.status); return J((await x.json()).apps.map(a => ({ id: a.id, name: a.name, name2: a.nameAccent, color: a.accent, category: a.category, tagline: a.tagline, about: a.description, repo: a.repo, asset: a.asset })).filter(a => !content.apps.some(b => b.id === a.id))); } catch (e) { return err(502, 'Não consegui ler o catálogo do ShowKit no GitHub.'); } }
  return err(404, 'Não existe.');
}
const server = http.createServer(async (q, r) => {
  try {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p.startsWith('/api/')) return await api(q, r, p.slice(5));
    if (q.method !== 'GET' && q.method !== 'HEAD') return send(q, r, 405, 'Método não permitido', MIME['.txt']);
    if (p === '/health') return send(q, r, 200, 'ok', MIME['.txt']);
    const id = p.match(/^\/app\/([a-z0-9-]+)\/?$/)?.[1]; if (p === '/' || id) return send(q, r, !id || visible().apps.some(a => a.id === id) ? 200 : 404, html(q, id), MIME['.html'], { 'Cache-Control': 'no-cache' });
    if (p === '/content.json') return send(q, r, 200, { ...visible(), releases: pubRel() });
    if (p === '/admin') { r.writeHead(302, { Location: '/admin/' }); return r.end(); }
    if (p === '/admin/') return file(q, r, PUB, 'admin/index.html', 'no-cache');
    if (p === '/robots.txt') return send(q, r, 200, `User-agent: *\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${base(q)}/sitemap.xml\n`, MIME['.txt']);
    if (p === '/sitemap.xml') return send(q, r, 200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', ...visible().apps.map(a => '/app/' + a.id)].map(u => `<url><loc>${esc(base(q) + u)}</loc></url>`).join('')}</urlset>`, MIME['.xml']);
    if (p.startsWith('/media/') && okName(p.slice(7)) && file(q, r, MEDIA, p.slice(7), 'public, max-age=86400')) return;
    if (file(q, r, PUB, p, p.startsWith('/fonts/') ? 'public, max-age=31536000' : 'no-cache')) return;
    send(q, r, 404, html(q, '?'), MIME['.html']);
  } catch (e) { const c = e instanceof URIError ? 400 : e.code >= 400 && e.code < 500 ? e.code : 500; if (c === 500) log('erro', q.method, q.url, e); if (!r.headersSent && !r.destroyed) send(q, r, c, { error: c === 500 ? 'Erro no servidor. Vê os registos do contentor.' : e.message }); }
});
server.requestTimeout = 60000;
server.listen(PORT, () => log(`ShowKit em http://localhost:${PORT}  (admin em /admin/)`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => server.close(() => process.exit(0)) && setTimeout(() => process.exit(0), 2000).unref());
