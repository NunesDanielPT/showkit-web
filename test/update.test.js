import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { clean, merge } from '../clean.js';
const read = f => JSON.parse(fs.readFileSync(new URL('../seed/' + f, import.meta.url), 'utf8')), old = read('base/1.json'), next = clean(read('content.json'));

test('o conteúdo de fábrica está completo', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(clean(next))), next); const raw = read('content.json'); assert.equal(raw.apps.length, next.apps.length); raw.apps.forEach((a, i) => { for (const k of ['features', 'gallery', 'links', 'scene', 'net', 'uses']) assert.equal(next.apps[i][k].length, a[k].length, a.id + ' ' + k); });
  for (const m of JSON.stringify(next).match(/media\/[a-z0-9._-]+/g)) assert.ok(fs.existsSync(new URL('../seed/' + m, import.meta.url)), m);
  const walk = (x, p) => { if (x && typeof x === 'object') { if ('pt' in x && 'en' in x) assert.equal(!!x.pt, !!x.en, 'falta tradução em ' + p); else for (const k in x) walk(x[k], p + '.' + k); } }; walk(next, '');
});
test('juntar: sem alterações fica igual ao novo; as alterações do painel ficam', () => {
  const b = clean(old); assert.deepEqual(merge(b, clean(old), next), next);
  const c = clean(old), id = i => c.apps.findIndex(a => a.id === i); c.apps[id('mapsim')].tagline.pt = 'A minha frase'; c.apps[id('loopgen')].visible = false; c.apps.splice(id('ipscout'), 1); c.apps.push({ ...structuredClone(c.apps[0]), id: 'minha', name: 'MINHA' }); c.site.hero.title.pt = 'O meu título';
  const r = clean(merge(b, c, next)), g = i => r.apps.find(a => a.id === i); assert.equal(g('mapsim').tagline.pt, 'A minha frase'); assert.equal(g('mapsim').scene.length, 5); assert.equal(g('loopgen').visible, false); assert.equal(g('ipscout'), undefined); assert.ok(g('minha')); assert.equal(r.apps[1].id, 'capshow'); assert.equal(r.site.hero.title.pt, 'O meu título'); assert.ok(r.site.weight.title.pt);
  const d = clean(old); d.apps.reverse(); const ids = merge(b, d, next).apps.map(a => a.id), added = next.apps.filter(a => !b.apps.some(x => x.id === a.id)).map(a => a.id);
  assert.deepEqual(ids, [...d.apps.map(a => a.id), ...added]); // a ordem do painel fica; as apps novas da edição entram no fim
});
test('um site já instalado é atualizado uma só vez no arranque', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sku-')), cur = { ...old, rev: 7 }; cur.apps = structuredClone(old.apps); cur.apps[2].about.pt = 'Texto meu'; const mine = cur.apps[2].id; fs.writeFileSync(path.join(dir, 'content.json'), JSON.stringify(cur)); fs.mkdirSync(path.join(dir, 'media'));
  const go = () => new Promise(ok => { let o = ''; const p = spawn(process.execPath, ['server.js'], { env: { ...process.env, DATA_DIR: dir, PORT: 8392, GITHUB_SYNC: '0', ADMIN_PASSWORD: 'uma-palavra-longa' } }); p.stdout.on('data', d => { o += d; if (o.includes('ShowKit em')) { p.once('exit', () => ok(o)); p.kill(); } }); });
  assert.match(await go(), /Conteúdo atualizado da edição 1/); const c = JSON.parse(fs.readFileSync(path.join(dir, 'content.json'))); assert.equal(c.rev, 8); assert.equal(c.apps.find(a => a.id === mine).about.pt, 'Texto meu'); assert.equal(fs.readdirSync(path.join(dir, 'history')).length, 1); assert.ok(fs.readdirSync(path.join(dir, 'media')).length > 20);
  assert.doesNotMatch(await go(), /Conteúdo atualizado/); fs.rmSync(dir, { recursive: true });
});
