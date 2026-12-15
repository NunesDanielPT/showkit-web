import { Wall } from './wall.js';
import { draw, W, H } from './programs.js';
import { demos } from './demos.js';
import { scenes, SW, SH } from './scenes.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
import { calm, setMotion } from './motion.js';
const UI = {
  pt: { apps: 'Apps', patch: 'Compatibilidade', kit: 'Como instalar', get: 'Descarregar o ShowKit', see: 'Abrir a página', all: 'Todos', uses: 'Para que serve', about: 'O que faz', demo: 'Experimenta aqui', demoNote: 'Demonstração simplificada no browser, com dados de exemplo.', feats: 'Funções principais', shots: 'Mais imagens', links: 'Funciona com', reqs: 'Precisas de', keys: 'Atalhos', news: 'Novidades da versão', down: 'Descarregar', code: 'Ver no GitHub', version: 'Versão', next: 'A seguir', soon: 'Em breve', beta: 'Beta', made: 'Feito por', other: 'English', otherL: 'Mudar para inglês', bus: 'Escolher a app que passa na LED wall', close: 'Fechar', prev: 'Anterior', nxt: 'Seguinte', zoom: 'Ampliar', none: 'Nenhuma app com este filtro.', net: 'Na rede do evento', weight: 'Quanto pesa', wd: 'Download', wk: 'Em disco', wr: 'Memória', wl: 'Esforço', upto: 'até ', W: ['', 'Muito leve', 'Leve', 'Médio', 'Pesado', 'Muito pesado'], mon: 'Ligar animações', moff: 'Desligar animações', marks: 'Os traços são as outras apps.', cmp: 'Arrasta para comparar', how: 'Como funciona', tools: 'Ordenar por', nw: 'sem medição', nf: 'Esta página não está no ar', nft: 'A app pode ter mudado de nome ou saído do site.', home: 'Ver todas as apps', compat: n => n === 1 ? '1 app' : n + ' apps' },
  en: { apps: 'Apps', patch: 'Compatibility', kit: 'How to install', get: 'Download ShowKit', see: 'Open the page', all: 'All', uses: 'What it is for', about: 'What it does', demo: 'Try it here', demoNote: 'A simplified browser demo with sample data.', feats: 'Main features', shots: 'More images', links: 'Works with', reqs: 'You need', keys: 'Shortcuts', news: 'What is new', down: 'Download', code: 'View on GitHub', version: 'Version', next: 'Up next', soon: 'Coming soon', beta: 'Beta', made: 'Made by', other: 'Português', otherL: 'Switch to Portuguese', bus: 'Choose the app shown on the LED wall', close: 'Close', prev: 'Previous', nxt: 'Next', zoom: 'Enlarge', none: 'No apps match this filter.', net: 'On the event network', weight: 'How heavy it is', wd: 'Download', wk: 'On disk', wr: 'Memory', wl: 'Effort', upto: 'up to ', W: ['', 'Very light', 'Light', 'Moderate', 'Heavy', 'Very heavy'], mon: 'Turn animations on', moff: 'Turn animations off', marks: 'The marks are the other apps.', cmp: 'Drag to compare', how: 'How it works', tools: 'Sort by', nw: 'not measured', nf: 'This page is off air', nft: 'The app may have been renamed or removed from the site.', home: 'See every app', compat: n => n === 1 ? '1 app' : n + ' apps' },
};
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } } };
let D, REL = {}, lang = store.get('sk.lang') || (navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en'), cleanup = [], busy = false;
const HASH = !!window.__HASH__;
const tr = o => typeof o === 'string' ? o : o?.[lang] || o?.pt || o?.en || '';
const u = () => UI[lang];
const full = a => (a.name || '') + (a.name2 || '');
const live = () => D.apps.filter(a => a.visible !== false);
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#ff8a1f';
const lum = c => { const v = [1, 3, 5].map(i => parseInt(hex(c).slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const ink = c => lum(c) > .19 ? '#0e0f11' : '#ffffff';
const url = s => /^(https?:|data:|blob:)/.test(s) ? s : (HASH ? '' : '/') + String(s).replace(/^\//, '');
const href = id => HASH ? (id ? '#app-' + id : '#inicio') : (id ? '/app/' + id : '/');
const site = p => (HASH ? '' : '/') + p;
const safe = s => /^(https?:\/\/|\/|mailto:)/.test(s || '') ? s : '#';
const rel = a => REL[a.repo] || {};
const dl = a => a.download ? safe(a.download) : rel(a).url || (a.repo ? `https://github.com/${a.repo}/releases/latest` : '');
const KIT = () => ({ id: 'showkit', demo: 'showkit', color: '#1ec8f0' });

/* ───────── movimento ───────── */
let SC = [], sraf = 0; const tick = () => { sraf = 0; const y = scrollY, h = innerHeight; SC.forEach(f => f(y, h)); }, onS = f => { SC.push(f); f(scrollY, innerHeight); }; const ask = () => { sraf ||= requestAnimationFrame(tick); }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const through = (el, h) => { const r = el.getBoundingClientRect(); return cl(-r.top / Math.max(1, r.height - h)); };   // secção presa: 0 no início, 1 no fim
const enter = (el, h, a = .95, b = .35) => { const r = el.getBoundingClientRect(); return cl((h * a - r.top) / (h * (a - b))); };
const seen = (els, f, th = .2) => { const io = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); f(e.target); } }), { threshold: th }); els.forEach(x => io.observe(x)); cleanup.push(() => io.disconnect()); };
const fmtMB = v => v >= 1000 ? (v / 1000).toLocaleString(lang === 'pt' ? 'pt-PT' : 'en', { maximumFractionDigits: 1 }) + ' GB' : Math.round(v) + ' MB';
const count = (el, v, pre = '') => { if (calm.matches) { el.textContent = pre + fmtMB(v); return; } const t0 = performance.now(), f = () => { const k = cl((performance.now() - t0) / 1100), e = 1 - (1 - k) ** 4; el.textContent = pre + fmtMB(v * e || 0); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; f(); };
// cliques: uma explosão de píxeis LED no sítio onde carregas
addEventListener('pointerdown', e => { const b = e.target.closest?.('button,a,.shot'); if (!b || calm.matches) return; const n = 7, z = 13, c = document.createElement('canvas'), d = Math.min(devicePixelRatio || 1, 2), S = n * z; c.width = c.height = S * d; c.className = 'burst'; c.style.cssText = `left:${e.clientX - S / 2}px;top:${e.clientY - S / 2}px;width:${S}px;height:${S}px`; document.body.append(c); const x = c.getContext('2d'), t0 = performance.now(), R = [...Array(n * n)].map(Math.random), col = getComputedStyle(b).getPropertyValue('--a') || getComputedStyle(document.documentElement).getPropertyValue('--acc'); x.scale(d, d); const f = () => { const k = (performance.now() - t0) / 480; if (k >= 1) return c.remove(); x.clearRect(0, 0, S, S); for (let i = 0; i < n * n; i++) { const u = i % n - 3, v = (i / n | 0) - 3, q = Math.hypot(u, v) / 4.3, a = cl(1 - Math.abs(k * 1.7 - q - R[i] * .3) * 3); if (a <= 0) continue; x.globalAlpha = a; x.fillStyle = R[i] > .55 ? '#fff' : col; x.beginPath(); x.arc((u + 3.5) * z, (v + 3.5) * z, z * .42, 0, 7); x.fill(); } requestAnimationFrame(f); }; f(); }, { passive: true });
// imagens: aparecem painel a painel e inclinam-se com o rato
function shots(root = document) {
  if (calm.matches) return; seen($$('.led', root), el => { const c = document.createElement('canvas'); c.className = 'tiles'; const w = c.width = 28, h = c.height = 16; el.append(c); el.classList.add('open'); const x = c.getContext('2d'), R = [...Array(w * h)].map((_, i) => (i % w) / w * .55 + Math.random() * .45), t0 = performance.now(), bg = getComputedStyle(el.closest('section') || document.body).backgroundColor, col = /rgba\(0, 0, 0, 0\)/.test(bg) ? '#2a2c30' : bg; const f = () => { const k = (performance.now() - t0) / 950 * 1.25; x.clearRect(0, 0, w, h); for (let i = 0; i < w * h; i++) { const q = k - R[i]; if (q < 0) { x.fillStyle = col; x.fillRect(i % w, i / w | 0, 1, 1); } else if (q < .13) { x.fillStyle = `rgba(255,255,255,${1 - q / .13})`; x.fillRect(i % w, i / w | 0, 1, 1); } } k < 1.2 ? requestAnimationFrame(f) : c.remove(); }; f(); }, .12);
  if (matchMedia('(hover:hover)').matches) $$('.shot', root).forEach(s => { s.onpointermove = e => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; s.style.transform = `perspective(1300px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`; }; s.onpointerleave = () => s.style.transform = ''; });
}
// O nome ocupa sempre a largura toda: ajusta a largura da letra; se não couber legível, parte em duas linhas.
function fitName(h, a, size) {
  const max = h.clientWidth - 2, name = full(a), wide = (sp, q) => { sp.style.fontStretch = q + '%'; return sp.getBoundingClientRect().width / (h.__k || 1); };
  h.style.fontSize = size + 'px'; h.innerHTML = `<span aria-hidden="true">${esc(name)}</span>`; let S = [h.firstChild]; const one = wide(S[0], 64);
  if (one > max) { const w = (a.name2 || '').trim() ? [a.name.trim(), a.name2.trim()] : name.split(' '); if (w.length > 1 && one > max * 1.25) { h.innerHTML = w.map(x => `<span aria-hidden="true">${esc(x)}</span>`).join(''); S = $$('span', h); } const m = Math.max(...S.map(x => wide(x, 64))); if (m > max) h.style.fontSize = size * max / m + 'px'; }
  return S.map(sp => { let lo = 64, hi = 150; if (wide(sp, 150) <= max) return 150; for (let i = 0; i < 9; i++) { const q = (lo + hi) / 2; wide(sp, q) > max ? hi = q : lo = q; } sp.style.fontStretch = lo + '%'; return lo; });
}

/* ───────── estrutura ───────── */
function chrome() {
  const s = D.site; document.documentElement.lang = lang === 'pt' ? 'pt-PT' : 'en';
  const nav = [['apps', u().apps], ['patch', u().patch], ['weight', u().weight], ['kit', u().kit]].filter(([k]) => s.sections[k] !== false);
  $('#top').innerHTML = `<a class="logo" href="${href('')}" data-nav=""><span class="mark"><i></i><i></i><i></i><i></i></span>${esc(s.name)}</a>
   <nav aria-label="Menu">${nav.map(([k, n]) => `<a href="${HASH ? '#' + k : '/#' + k}" data-sec="${k}">${n}</a>`).join('')}</nav>
   ${calm.matches ? `<button class="lang mot" data-motion>${u().mon}</button>` : ''}<button class="lang" id="lang" aria-label="${u().otherL}">${u().other}</button><a class="btn small" href="${esc(dl(s.launcher))}">${u().get}</a>`;
  $('#top').insertAdjacentHTML('beforeend', '<i class="strip-led"><b></b></i>');
  $('#foot').innerHTML = `<div class="wrap"><p>${u().made} ${esc(s.author)}</p><a href="${esc(safe(s.github))}">GitHub</a><button class="flink" data-motion>${calm.matches ? u().mon : u().moff}</button>${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ''}</div>`;
  $$('[data-motion]').forEach(b => b.onclick = () => { setMotion(calm.matches); const y = scrollY; render(); scrollTo(0, y); });
  $('#lang').onclick = () => { lang = lang === 'pt' ? 'en' : 'pt'; store.set('sk.lang', lang); const y = scrollY; render(); scrollTo(0, y); };
}
const badge = a => a.status === 'soon' ? `<em>${u().soon}</em>` : a.status === 'beta' ? `<em>${u().beta}</em>` : '';

function home() {
  const s = D.site, A = live(); document.title = `${s.name} | ${tr(s.hero.title)}`;
  $('#view').innerHTML = `<section class="stage" id="stage"><canvas aria-hidden="true"></canvas><div class="stagefoot wrap" style="width:100%">
    <div class="say"><h1>${esc(tr(s.hero.title))}</h1><div><p>${esc(tr(s.hero.text))}</p></div></div>
    <div class="bus"><div class="keys" role="group" aria-label="${u().bus}">${A.map(a => `<button class="key" data-k="${esc(a.id)}" aria-pressed="false" aria-label="${esc(full(a))}" title="${esc(full(a))}"><img src="${esc(url(a.icon))}" alt="" width="36" height="36"></button>`).join('')}</div><a class="take" id="go" href="#"></a></div></div></section>
  ${s.sections.feature !== false && A.some(a => a.featured) ? `<section id="feature" aria-label="${esc(tr(s.feature?.title))}">${A.filter(a => a.featured).map(a => `<a class="card ${ink(a.color) === '#ffffff' ? 'onw' : ''}" href="${href(a.id)}" data-nav="${esc(a.id)}" style="--acc:${hex(a.color)};--on:${ink(a.color)};--a:#fff"><div class="cin"><h2 aria-label="${esc(full(a))}"></h2><div class="cgrid"><div><p class="lead">${esc(tr(a.tagline))}</p><ul>${(a.scene || []).slice(0, 5).map(x => `<li>${esc(tr(x.t))}</li>`).join('')}</ul><span class="btn dark">${u().see}</span></div>${a.gallery?.[0] ? `<div class="cimg"><img src="${esc(url(a.gallery[0].src))}" alt="${esc(tr(a.gallery[0].cap))}" loading="lazy"></div>` : ''}</div></div></a>`).join('')}</section>` : ''}
  ${s.sections.apps !== false ? `<section class="sec" id="apps"><div class="wrap"><div class="head"><h2>${esc(tr(s.apps.title))}</h2><p>${esc(tr(s.apps.text))}</p></div>
    <div class="chips" role="group">${[{ id: '', name: u().all }, ...s.depts.map(d => ({ ...d, id: 'd:' + d.id })), ...s.phases.map(d => ({ ...d, id: 'p:' + d.id }))].map(d => `<button class="chip" data-d="${esc(d.id)}" aria-pressed="${!d.id}">${esc(tr(d.name))}</button>`).join('')}</div><div id="list"></div></div></section>
    <div class="ticker" aria-hidden="true"><div>${[0, 1].map(() => s.protocols.map(p => `<span>${esc(tr(p.name))}</span>`).join('')).join('')}</div></div>` : ''}
  ${s.sections.patch !== false ? `<section class="sec patch" id="patch"><div class="wrap"><div class="head"><h2>${esc(tr(s.patch.title))}</h2><p>${esc(tr(s.patch.text))}</p></div><div class="board" id="board"></div></div></section>` : ''}
  ${s.sections.net !== false && s.phones?.length ? netHTML(s, A) : ''}
  ${s.sections.weight !== false && A.some(a => a.weight?.setup) ? `<section class="sec" id="weight"><div class="wrap"><div class="head"><h2>${esc(tr(s.weight?.title))}</h2><p>${esc(tr(s.weight?.text))}</p></div><div class="chips" role="group" aria-label="${u().tools}">${[['load', u().wl], ['setup', u().wd], ['disk', u().wk], ['ram', u().wr]].map(([k, n], i) => `<button class="chip" data-w="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div><div id="bars"></div></div></section>` : ''}
  ${s.sections.kit !== false ? `<section class="sec kit" id="kit"><div class="wrap"><div class="head"><h2>${esc(tr(s.kit.title))}</h2><p>${esc(tr(s.kit.text))}</p></div><div class="kitgrid" id="kitg"><div><ol class="steps">${s.kitSteps.map(k => `<li><div><h3>${esc(tr(k.t))}</h3><p>${esc(tr(k.d))}</p></div></li>`).join('')}</ol><a class="btn" href="${esc(dl(s.launcher))}">${u().get}</a></div>${s.kit.image ? shot({ src: s.kit.image, cap: { pt: 'ShowKit', en: 'ShowKit' } }) : ''}</div></div></section>` : ''}`;
  stage(A); if ($('#list')) list(A); if ($('#board')) board(A); cards(A); if ($('#net')) net(A); if ($('#bars')) bars(A);
  const tk = $('.ticker div'); if (tk && !calm.matches) onS((y, h) => { const r = tk.parentNode.getBoundingClientRect(); if (r.bottom > 0 && r.top < h) tk.style.transform = `translate3d(${-(y * .55) % (tk.scrollWidth / 2)}px,0,0)`; });
  const ks = $('#kitg .shot'); if (ks && !calm.matches) onS((y, h) => { const k = enter(ks, h, 1, .25); ks.parentNode.style.setProperty('--kk', (1 - k).toFixed(3)); });
}

function stage(A) {
  const st = $('#stage'), wall = new Wall($('canvas', st), { app: KIT(), fit: innerWidth < 760 ? 1.02 : .93, onLight: (a, b) => { st.style.setProperty('--l1', a.join(' ')); st.style.setProperty('--l2', b.join(' ')); } });
  window.__wall = wall; cleanup.push(() => wall.destroy());
  let i = -1, auto, held = false; const go = $('#go'), keys = $$('.key');
  const label = a => { go.href = href(a.id); go.dataset.nav = a.id; go.innerHTML = `${u().see}<b>${esc(full(a))}</b>`; };
  const cut = (n, user) => { i = (n + A.length) % A.length; wall.show(A[i]); keys.forEach((k, j) => k.setAttribute('aria-pressed', j === i)); label(A[i]); const k = keys[i], p = k.parentNode; if (p.scrollWidth > p.clientWidth) p.scrollTo({ left: k.offsetLeft - p.clientWidth / 2 + 32, behavior: calm.matches ? 'auto' : 'smooth' }); if (user) { held = true; clearInterval(auto); } };
  if (!A.length) { go.remove(); return; } label(A[0]);
  keys.forEach((k, j) => { k.onclick = () => cut(j, true); k.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = (j + d + keys.length) % keys.length; keys[n].focus({ preventScroll: true }); cut(n, true); } }; });
  if (!calm.matches) { auto = setInterval(() => { if (!document.hidden && !held && wall.on && !busy) cut(i + 1); }, 4600); cleanup.push(() => clearInterval(auto)); }
}

function list(A) {
  const box = $('#list'), row = a => `<a class="row" href="${href(a.id)}" data-nav="${esc(a.id)}" data-shot="${esc(a.gallery?.[0]?.src || '')}" style="--a:${hex(a.color)};--o:${ink(a.color)};view-transition-name:r-${esc(a.id)}"><img src="${esc(url(a.icon))}" alt="" width="56" height="56" loading="lazy"><b>${esc(full(a))}${badge(a)}</b><span>${esc(tr(a.tagline))}</span></a>`;
  const show = d => { const [k, v] = d.split(':'), L = A.filter(a => !d || (k === 'd' ? a.dept.includes(v) : a.phase === v)); box.innerHTML = L.map(row).join('') || `<p>${u().none}</p>`; seen($$('.row', box), r => r.classList.add('on'), .3); };
  show('');
  $$('.chip').forEach(c => c.onclick = () => { $$('.chip').forEach(x => x.setAttribute('aria-pressed', x === c)); const f = () => show(c.dataset.d); document.startViewTransition && !calm.matches ? document.startViewTransition(f) : f(); });
  if (!matchMedia('(hover:hover) and (min-width:1001px)').matches) return;
  const pk = document.createElement('div'); pk.className = 'peek'; pk.innerHTML = '<img alt="">'; document.body.append(pk); let x = 0, y = 0, tx = 0, ty = 0, raf = 0, cur = '';
  const mv = () => { x += (tx - x) * .16; y += (ty - y) * .16; pk.style.transform = `translate(${x}px,${y}px) rotate(${(tx - x) * .02}deg)`; raf = Math.abs(tx - x) + Math.abs(ty - y) > .4 ? requestAnimationFrame(mv) : 0; };
  const hide = () => { pk.classList.remove('on'); cur = ''; };
  box.onpointermove = e => { const r = e.target.closest('.row'), s = r?.dataset.shot; if (!s) return hide(); tx = Math.min(innerWidth - pk.offsetWidth - 20, e.clientX + 34); ty = Math.max(80, Math.min(innerHeight - pk.offsetHeight - 14, e.clientY - pk.offsetHeight * .5)); if (s !== cur) { if (!cur) { x = tx; y = ty + 30; } cur = s; $('img', pk).src = url(s); pk.classList.add('on'); } if (!raf) raf = requestAnimationFrame(mv); };
  box.onpointerleave = hide; addEventListener('scroll', hide, { passive: true }); cleanup.push(() => { pk.remove(); cancelAnimationFrame(raf); removeEventListener('scroll', hide); });
}

function board(A) {
  const s = D.site, b = $('#board'), used = new Set(A.flatMap(a => a.links.map(l => l.id)));
  b.innerHTML = `<div class="jacks">${s.groups.map(g => { const P = s.protocols.filter(p => p.group === g.id && used.has(p.id)); return P.length ? `<section><h3>${esc(tr(g.name))}</h3><div>${P.map(p => `<button class="jack" data-p="${esc(p.id)}" aria-pressed="false">${esc(tr(p.name))}</button>`).join('')}</div></section>` : ''; }).join('')}</div><div class="ins" aria-live="polite">${A.map(a => `<a class="in" href="${href(a.id)}" data-nav="${esc(a.id)}" data-i="${esc(a.id)}"><img src="${esc(url(a.icon))}" alt="" width="36" height="36" loading="lazy"><b>${esc(full(a))}</b><small></small></a>`).join('')}</div><svg aria-hidden="true"></svg>`;
  const svg = $('svg', b); let cur;
  const cables = anim => { const R = b.getBoundingClientRect(), j = $('.jack[aria-pressed=true]', b); if (!j || innerWidth <= 760) return svg.innerHTML = ''; const q = j.getBoundingClientRect(), x1 = q.right - R.left - 4, y1 = q.top - R.top + q.height / 2;
    svg.innerHTML = $$('.in.on', b).map(n => { const r = n.getBoundingClientRect(), x2 = r.left - R.left + 2, y2 = r.top - R.top + r.height / 2, g = 40 + Math.abs(x2 - x1) * .18, c = hex(A.find(a => a.id === n.dataset.i).color); return `<path pathLength="1" d="M${x1} ${y1}C${x1 + (x2 - x1) * .35} ${y1 + g},${x2 - (x2 - x1) * .35} ${y2 + g},${x2} ${y2}" stroke="${lum(c) > .6 ? '#8a7a00' : c}"/>`; }).join('');
    if (anim && !calm.matches) $$('path', svg).forEach((p, i) => p.animate([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }], { duration: 700, delay: i * 55, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' })); };
  const pick = id => { cur = id; $$('.jack', b).forEach(j => j.setAttribute('aria-pressed', j.dataset.p === id)); $$('.in', b).forEach(n => { const l = A.find(a => a.id === n.dataset.i).links.find(l => l.id === id); n.classList.toggle('on', !!l); $('small', n).textContent = l ? tr(l.how) : ''; }); cables(true); };
  $$('.jack', b).forEach(j => j.onclick = () => pick(j.dataset.p)); if (used.size) pick(used.has('companion') ? 'companion' : [...used][0]);
  const ro = new ResizeObserver(() => cables()); ro.observe(b); cleanup.push(() => ro.disconnect());
}

// Apps em destaque: painéis de cor que se empilham ao deslizar
function cards(A) {
  const C = $$('.card'); if (!C.length) return; const F = A.filter(a => a.featured), fit = () => C.forEach((c, i) => { const h = $('h2', c); h.__k = new DOMMatrix(getComputedStyle($('.cin', c)).transform).a || 1; fitName(h, F[i], Math.min(h.clientWidth * .19, innerHeight * .27, 240)); }); fit(); let w = innerWidth; const ro = new ResizeObserver(() => { if (innerWidth !== w) { w = innerWidth; fit(); } }); ro.observe(document.body); cleanup.push(() => ro.disconnect());
  if (!calm.matches) onS((y, h) => C.forEach((c, i) => { const n = C[i + 1], r = c.getBoundingClientRect(); if (r.top > h * 1.2 || r.bottom < -h) return; const over = n ? cl(1 - n.getBoundingClientRect().top / h) : 0, k = cl(1 - r.top / h); c.firstChild.style.transform = `scale(${1 - over * .09})`; c.firstChild.style.setProperty('--shade', (over * .55).toFixed(3)); const im = $('.cimg', c); if (im) im.style.transform = `perspective(1600px) translateY(${(1 - k) * 46}%) rotateX(${(1 - k) * 26}deg)`; $$('li', c).forEach((l, j) => l.style.setProperty('--k', cl(k * 2.1 - .9 - j * .1).toFixed(3))); }));
}
// Páginas na rede: o telemóvel muda à medida que deslizas
function netHTML(s, A) { const L = s.phones.filter(p => A.some(a => a.id === p.app)); return L.length ? `<section class="pin" id="net" style="--n:${L.length}"><div class="sticky"><div class="wrap netg"><div><h2>${esc(tr(s.net?.title))}</h2><p class="intro">${esc(tr(s.net?.text))}</p><div class="netl">${L.map((p, i) => { const a = A.find(x => x.id === p.app); return `<button data-i="${i}" style="--a:${hex(a.color)};--o:${ink(a.color)}"><b>${esc(full(a))}</b><code>${esc(p.addr)}</code><span>${esc(tr(p.d))}</span></button>`; }).join('')}</div><p class="tip">${esc(tr(s.netTip))}</p></div><div class="phone">${L.map((p, i) => `<img src="${esc(url(p.img))}" alt="${esc(tr(p.d))}" data-i="${i}" loading="lazy">`).join('')}</div></div></div></section>` : ''; }
function net() {
  const s = $('#net'), B = $$('.netl button', s), I = $$('.phone img', s), n = B.length; let cur = -1; const set = i => { if (i === cur) return; cur = i; B.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); I.forEach((m, j) => { m.style.transform = `translateY(${(j - i) * 101}%)`; m.setAttribute('aria-hidden', j !== i); }); };
  set(0); onS((y, h) => set(Math.min(n - 1, Math.floor(through(s, h) * n)))); B.forEach((b, i) => b.onclick = () => { const r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (i + .5) / n * (r.height - innerHeight), behavior: calm.matches ? 'auto' : 'smooth' }); });
}
function bars(A) {
  const box = $('#bars'), L = A.filter(a => a.weight?.load); let key = 'load';
  const draw = anim => { const v = a => a.weight[key] || 0, S = [...L].sort((a, b) => v(b) - v(a)), top = S.map(v), max = key === 'load' ? 5 : top[0] > top[1] * 4 ? top[1] * 1.12 : top[0]; box.innerHTML = S.map(a => { const x = v(a), cut = x > max; return `<a class="wb ${cut ? 'cut' : ''}" href="${href(a.id)}" data-nav="${esc(a.id)}" style="--a:${hex(a.color)};view-transition-name:w-${esc(a.id)}"><b>${esc(full(a))}</b><i><u style="width:${anim ? 0 : cl(x / max) * 100}%"></u></i><span>${key === 'load' ? u().W[x] : x ? (cut ? u().upto : '') + fmtMB(x) : u().nw}</span></a>`; }).join(''); if (anim) seen($$('.wb', box), e => { const a = L.find(q => href(q.id) === e.getAttribute('href')); $('u', e).style.width = cl(v(a) / max) * 100 + '%'; }, .4); };
  draw(!calm.matches); $$('[data-w]').forEach(b => b.onclick = () => { key = b.dataset.w; $$('[data-w]').forEach(x => x.setAttribute('aria-pressed', x === b)); document.startViewTransition && !calm.matches ? document.startViewTransition(() => draw(false)) : draw(false); });
}
// Cena presa ao scroll, com um passo de texto de cada vez
function scene(a, id, key) {
  const s = $(id), f = scenes[key], cv = $('canvas', s), c = cv.getContext('2d'), P = $$('.st', s), D = $$('.dots button', s), n = P.length; let k = 0, want = 0, on = false, raf = 0, last = -1;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(cv.clientWidth * d); cv.height = Math.round(cv.clientHeight * d); }; size(); const ro = new ResizeObserver(size); ro.observe(cv);
  const loop = t => { raf = 0; if (!on) return; k += (want - k) * (calm.matches ? 1 : .14); const z = Math.min(cv.width / SW, cv.height / SH); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(z, 0, 0, z, (cv.width - SW * z) / 2, (cv.height - SH * z) / 2); c.globalAlpha = 1; try { f(c, k, calm.matches ? 7.3 : t / 1000, { pt: lang === 'pt', color: hex(a.color) }); } catch (e) { console.error(e); on = false; return; } raf = requestAnimationFrame(loop); };
  onS((y, h) => { want = .35 + through(s, h) * (n - .35); const i = Math.min(n - 1, Math.floor(want)); if (i !== last) { last = i; P.forEach((p, j) => { p.classList.toggle('on', j === i); p.classList.toggle('past', j < i); }); D.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'step' : 'false')); } D.forEach((b, j) => b.style.setProperty('--k', cl(want - j))); });
  D.forEach((b, i) => b.onclick = () => { const r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (i + .72) / n * (r.height - innerHeight), behavior: calm.matches ? 'auto' : 'smooth' }); });
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(loop); }); io.observe(s); cleanup.push(() => { on = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); });
}
const sceneHTML = (L, key, id) => scenes[key] && L?.length ? `<section class="pin scene" id="${id}" style="--n:${L.length}"><div class="sticky"><div class="wrap sg"><div class="sts"><h2 class="vh">${u().how}</h2>${L.map(x => `<div class="st"><h3>${esc(tr(x.t))}</h3><p>${esc(tr(x.d))}</p></div>`).join('')}<div class="dots">${L.map(x => `<button aria-label="${esc(tr(x.t))}"></button>`).join('')}</div></div><canvas role="img" aria-label="${u().how}"></canvas></div></div></section>` : '';
// Folhas de um documento: passam de lado à medida que deslizas
const sheetsHTML = a => a.sheets?.list?.length ? `<section class="pin sheets" id="sheets" style="--n:${Math.max(2, a.sheets.list.length * .62)}"><div class="sticky"><div class="shead wrap"><h2>${esc(tr(a.sheets.title))}</h2><p>${esc(tr(a.sheets.text))}</p></div><div class="track" tabindex="0">${a.sheets.list.map(g => `<figure>${shot(g)}<figcaption>${esc(tr(g.cap))}</figcaption></figure>`).join('')}</div></div></section>` : '';
function sheets() { const s = $('#sheets'), t = $('.track', s), F = $$('figure', t); if (calm.matches) return; onS((y, h) => { const r = s.getBoundingClientRect(); if (r.bottom < -50 || r.top > h + 50) return; const k = through(s, h), W = innerWidth, e = enter(s, h, 1, .1); t.style.transform = `translate3d(${-k * (t.scrollWidth - W) + (1 - e) * W * .35}px,0,0)`; F.forEach(f => { const q = f.getBoundingClientRect(), d = cl((q.left + q.width / 2 - W / 2) / W, -1, 1); f.style.transform = `perspective(1500px) rotateY(${(-d * 26).toFixed(2)}deg) rotate(${(d * 2).toFixed(2)}deg)`; }); }); }
const compare = x => `<div class="cmp" style="--p:50%"><img src="${esc(url(x.img2))}" alt="${esc(tr(x.cap2))}"><div class="top1"><img src="${esc(url(x.img))}" alt="${esc(tr(x.cap1))}"></div><em>${esc(tr(x.cap1))}</em><em>${esc(tr(x.cap2))}</em><i></i><input type="range" min="0" max="100" value="50" aria-label="${u().cmp}"></div>`;

const shot = g => `<button class="shot" data-zoom="${esc(g.src)}" data-cap="${esc(tr(g.cap))}" aria-label="${u().zoom}: ${esc(tr(g.cap))}"><img src="${esc(url(g.src))}" alt="${esc(tr(g.cap))}" loading="lazy"></button>`;

function page(a) {
  const A = live(), nx = A[(A.indexOf(a) + 1) % A.length], r = rel(a), v = (r.version || a.version || '').replace(/^v/, ''), used = new Set(a.features.flatMap(f => [f.img, f.img2]).filter(Boolean)), more = a.gallery.filter(g => !used.has(g.src)), G = a.features.reduce((L, f) => { const n = tr(f.group), o = L.at(-1); if (o && (!n || o.n === n)) o.l.push(f); else L.push({ n, l: [f] }); return L; }, []), P = Object.fromEntries(D.site.protocols.map(p => [p.id, p]));
  document.title = `${full(a)} | ${tr(a.category) || D.site.name}`;
  const date = r.date ? new Date(r.date).toLocaleDateString(lang === 'pt' ? 'pt-PT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  $('#view').innerHTML = `<section class="hero ${ink(a.color) === '#ffffff' ? 'onw' : ''}"><div class="wrap"><h1 aria-label="${esc(full(a))}"></h1>
   <div><p class="lead">${esc(tr(a.tagline))}</p><div class="acts">${a.status === 'soon' ? `<span class="btn dark">${u().soon}</span>` : dl(a) ? `<a class="btn dark" href="${esc(dl(a))}">${u().down}</a>` : ''}${a.repo ? `<a class="btn line" href="https://github.com/${esc(a.repo)}">${u().code}</a>` : ''}</div>
   <div class="facts">${a.weight?.load ? `<span>${u().weight}: ${u().W[a.weight.load].toLowerCase()}</span>` : ''}${v ? `<span>${u().version} ${esc(v)}${a.status === 'beta' ? ', ' + u().beta : ''}${date ? ', ' + date : ''}</span>` : ''}<span>${esc(tr(a.reqs[0]))}</span></div></div><div class="screen"><canvas aria-hidden="true"></canvas></div></div></section>
  ${a.uses.length ? `<section class="sec"><div class="wrap"><h2 class="vh">${u().uses}</h2><ul class="uses">${a.uses.map(x => `<li>${esc(tr(x))}</li>`).join('')}</ul></div></section>` : ''}
  ${sceneHTML(a.scene, a.demo, 'scene')}
  ${demos[a.demo] ? `<section class="sec demowrap"><div class="wrap"><div class="demohead"><h2 class="sh" style="margin:0">${u().demo}</h2><p>${u().demoNote}</p></div><div class="demo" id="demo"></div></div></section>` : ''}
  ${tr(a.about) ? `<section class="sec" ${a.features.length ? 'style="padding-bottom:0"' : ''}><div class="wrap two"><h2>${u().about}</h2><div class="about">${tr(a.about).split('\n').map(p => `<p>${esc(p)}</p>`).join('')}</div></div></section>` : ''}
  ${G.map((g, i) => `${i === G.length - 1 && G.length > 1 ? sceneHTML(a.scene2, a.demo + '-2', 'scene2') : ''}<section class="sec" id="g${i}"><div class="wrap"><h2 class="sh">${esc(g.n || u().feats)}</h2>${!i && G.length > 1 ? `<div class="chips">${G.map((q, j) => j ? `<button class="chip" data-grp="${j}">${esc(q.n)}</button>` : '').join('')}</div>` : ''}${g.l.filter(f => f.img).map(f => `<div class="feat"><div><h3>${esc(tr(f.t))}</h3><p>${esc(tr(f.d))}</p></div>${f.img2 ? `<div class="led">${compare(f)}</div>` : `<div class="led">${shot({ src: f.img, cap: f.t })}</div>`}</div>`).join('')}<div class="minis">${g.l.filter(f => !f.img).map(f => `<div class="mini"><h3>${esc(tr(f.t))}</h3><p>${esc(tr(f.d))}</p></div>`).join('')}</div></div></section>${i === Math.max(0, G.length - 2) ? sheetsHTML(a) : ''}`).join('')}
  ${more.length ? `<section class="sec" style="padding-top:0"><div class="wrap"><h2 class="sh">${u().shots}</h2><div class="strip" tabindex="0">${more.map(g => `<figure>${shot(g)}<figcaption>${esc(tr(g.cap))}</figcaption></figure>`).join('')}</div></div></section>` : ''}
  ${a.net?.length ? `<section class="sec netsec"><div class="wrap"><h2 class="sh">${u().net}</h2><ul class="nets">${a.net.map(x => `<li><code data-type="${esc(x.addr)}">${esc(x.addr)}</code><p>${esc(tr(x.d))}</p></li>`).join('')}</ul></div></section>` : ''}
  ${a.weight?.load ? weightHTML(a, A) : ''}
  <section class="sec spec"><div class="wrap"><div>${a.links.length ? `<h2>${u().links}</h2><ul class="links">${a.links.filter(l => P[l.id]).map(l => `<li><b>${esc(tr(P[l.id].name))}</b><span>${esc(tr(l.how))}</span></li>`).join('')}</ul>` : ''}${r.notes ? `<h2>${u().news} ${esc(v)}</h2><div class="news" tabindex="0">${esc(r.notes)}</div>` : ''}</div>
   <div>${a.reqs.length ? `<h2>${u().reqs}</h2><ul class="reqs">${a.reqs.map(x => `<li>${esc(tr(x))}</li>`).join('')}</ul>` : ''}${a.keys.length ? `<h2>${u().keys}</h2><ul class="kbd">${a.keys.map(k => `<li><span>${esc(tr(k.d))}</span><kbd>${esc(k.k)}</kbd></li>`).join('')}</ul>` : ''}</div></div></section>
  ${nx && nx !== a ? `<a class="next" href="${href(nx.id)}" data-nav="${esc(nx.id)}" style="--acc:${hex(nx.color)};--on:${ink(nx.color)}"><div class="wrap"><p>${u().next}</p><b>${esc(full(nx))}</b></div></a>` : ''}`;
  const w = new Wall($('.screen canvas'), { app: a, floor: false, curve: .3, fit: .79, power: 1.4 }); window.__wall = w; cleanup.push(() => w.destroy());
  const h = $('.hero h1');
  const fit = () => fitName(h, a, Math.min((h.clientWidth - 2) * .215, 250, innerHeight * .3));
  const Q = fit(); if (!calm.matches) $$('span', h).forEach((sp, i) => sp.animate([{ fontStretch: '50%', fontWeight: 300 }, { fontStretch: Q[i] + '%', fontWeight: 900 }], { duration: 1100, delay: 180 + i * 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  let lw = h.clientWidth; const ro = new ResizeObserver(() => { if (h.clientWidth !== lw) { lw = h.clientWidth; fit(); } }); ro.observe(h); cleanup.push(() => ro.disconnect());
  if ($('#scene')) scene(a, '#scene', a.demo); if ($('#scene2')) scene(a, '#scene2', a.demo + '-2'); if ($('#sheets')) sheets();
  $$('[data-grp]').forEach(b => b.onclick = () => $('#g' + b.dataset.grp)?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }));
  if (!calm.matches) { const hero = $('.hero'), nm = $('.hero h1'); onS((y, h) => { if (y < h * 1.2) { const k = cl(y / h); w.zoom = 1 + k * .55; nm.style.transform = `translate3d(0,${k * 90}px,0)`; } });
    $$('.uses li').forEach(li => { li.innerHTML = li.textContent.split(' ').map(q => `<span>${esc(q)}</span>`).join(' '); const S = $$('span', li); onS((y, h) => { const k = enter(li, h, .92, .42); S.forEach((q, i) => q.style.opacity = (.14 + .86 * cl(k * (S.length + 4) - i, 0, 4) / 4).toFixed(2)); }); });
    const nx2 = $('.next b'); if (nx2) onS((y, h) => { nx2.style.fontStretch = 54 + enter(nx2, h, 1, .45) * 30 + '%'; });
    seen($$('[data-type]'), el => { const t = el.dataset.type; let i = 0; const f = () => { el.textContent = t.slice(0, ++i) + (i < t.length ? '▮' : ''); if (i < t.length && el.isConnected) setTimeout(f, 26); }; f(); }, .6); }
  seen($$('.wr'), r => { $('u', r).style.width = $('u', r).dataset.w + '%'; const b = $('b', r); count(b, +b.dataset.c, b.dataset.pre); }, .5); seen($$('.lvl'), l => l.classList.add('on'), .5);
  $$('.cmp').forEach(c => { const r = $('input', c), set = v => c.style.setProperty('--p', v + '%'); r.oninput = () => { c.dataset.t = 1; set(r.value); }; if (!calm.matches) seen([c], () => { const t0 = performance.now() + 900, f = () => { if (c.dataset.t || !c.isConnected) return; const k = (performance.now() - t0) / 2600; if (k > 1) return; if (k > 0) { const v = 50 + Math.sin(k * 6.283) * 36; r.value = v; set(v); } requestAnimationFrame(f); }; f(); }, .5); });
  if (demos[a.demo]) { try { const end = demos[a.demo]($('#demo'), { pt: lang === 'pt', app: a, color: hex(a.color), esc }); if (end) cleanup.push(end); } catch (e) { console.error(e); $('.demowrap').remove(); } }
}

function weightHTML(a, A) { const w = a.weight, R = [['setup', u().wd], ['disk', u().wk], ['ram', u().wr]].filter(([k]) => w[k]), L = A.filter(x => x.weight?.load);
  return `<section class="sec wsec"><div class="wrap"><div class="wg"><div><h2 class="sh">${u().weight}</h2><div class="lvl" data-l="${w.load}">${[5, 4, 3, 2, 1].map(i => `<i class="${i <= w.load ? 'f' : ''}" style="--d:${i}"></i>`).join('')}<b>${u().W[w.load]}</b></div></div><div><p class="wnote">${esc(tr(w.note))}</p>${R.map(([k, n]) => { const o = L.map(x => x.weight[k] || 0).filter(Boolean).sort((x, y) => y - x), m = o[0] > o[1] * 4 ? o[1] * 1.12 : o[0]; return `<div class="wr"><span>${n}</span><i>${L.filter(x => x !== a && x.weight[k]).map(x => `<s style="left:${cl(x.weight[k] / m) * 100}%" title="${esc(full(x))}"></s>`).join('')}<u data-w="${cl(w[k] / m) * 100}"></u></i><b data-c="${w[k]}" data-pre="${w[k] > m ? u().upto : ''}"></b></div>`; }).join('')}${R.length ? `<p class="tip">${u().marks}</p>` : ''}</div></div></div></section>`; }
function missing() { $('#view').innerHTML = `<section class="empty wrap"><h1>${u().nf}</h1><p>${u().nft}</p><a class="btn" href="${href('')}" data-nav="">${u().home}</a></section>`; document.title = D.site.name; }

/* ───────── rotas e transição ───────── */
const where = () => { if (PV && window.__pid !== undefined) return window.__pid; if (HASH) { const m = location.hash.match(/^#app-([a-z0-9-]+)$/); return m ? m[1] : ''; } const m = location.pathname.match(/^\/app\/([a-z0-9-]+)\/?$/); return m ? m[1] : location.pathname === '/' || location.pathname === '/index.html' ? '' : '?'; };
function render(id = where()) {
  SC = []; cleanup.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } }); const a = live().find(x => x.id === id);
  const root = document.documentElement.style; root.setProperty('--acc', a ? hex(a.color) : '#ff8a1f'); root.setProperty('--on', a ? ink(a.color) : '#101113');
  chrome(); id === '' ? home() : a ? page(a) : missing(); $('#top').classList.toggle('onacc', !!a); head();
shots(); ask();
}
// A LED wall avança para ti: os painéis acendem a partir do clique, trocam a página e apagam-se.
async function take(app, at, swap) {
  if (calm.matches || document.hidden) return swap(); busy = true;
  const cv = $('#take'), c = cv.getContext('2d'), d = Math.min(devicePixelRatio || 1, 1.5), w = cv.width = innerWidth * d, h = cv.height = innerHeight * d; cv.style.display = 'block';
  const nx = w > h ? 14 : 7, s = w / nx, ny = Math.ceil(h / s), src = document.createElement('canvas'); src.width = W; src.height = H; const sc = src.getContext('2d');
  const px = w / (w > h ? 168 : 84), dot = document.createElement('canvas'); dot.width = dot.height = Math.max(2, Math.round(px)); const dc = dot.getContext('2d'); dc.fillStyle = '#000'; dc.fillRect(0, 0, 99, 99); dc.globalCompositeOperation = 'destination-out'; dc.beginPath(); dc.arc(dot.width / 2, dot.width / 2, dot.width * .46, 0, 7); dc.fill(); const pat = c.createPattern(dot, 'repeat');
  const far = Math.hypot(Math.max(at[0], innerWidth - at[0]), Math.max(at[1], innerHeight - at[1])) * d, D0 = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D0.push([x, y, Math.hypot(x * s + s / 2 - at[0] * d, y * s + s / 2 - at[1] * d) / far * .72 + Math.random() * .28]);
  const scale = Math.max(w / W, h / H), sw = w / scale, sh = h / scale, T0 = performance.now(), wall = window.__wall;
  const run = (ms, out) => new Promise(done => { const t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / ms); sc.imageSmoothingEnabled = true; draw(sc, (performance.now() - T0) / 1000 + 1.2, app); c.clearRect(0, 0, w, h); c.imageSmoothingEnabled = false; if (!out && wall) wall.zoom = 1 + k * k * .5;
    for (const [x, y, r] of D0) { const p = Math.max(0, Math.min(1, (k * 1.35 - r) / .35)); const on = out ? 1 - p : p; if (on <= 0) continue; const e = on * on * (3 - 2 * on), z = s * e, X = x * s + (s - z) / 2, Y = y * s + (s - z) / 2; c.drawImage(src, (W - sw) / 2 + x * s / scale, (H - sh) / 2 + y * s / scale, s / scale, s / scale, X, Y, z + .6, z + .6); if (e < 1) { c.fillStyle = `rgba(255,255,255,${(1 - e) * .85})`; c.fillRect(X, Y, z, z); } }
    c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = pat; c.fillRect(0, 0, w, h); c.restore(); k < 1 ? requestAnimationFrame(f) : done(); }; f(); });
  await run(620, false); swap(); await new Promise(r => setTimeout(r, 190)); await run(640, true); cv.style.display = 'none'; busy = false;
}
const pos = new Map(); let key = history.state?.k || 0;
function go(id, at, sec) {
  if (busy) return; const same = id === where(); pos.set(key, scrollY);
  if (same) { const t = sec && document.getElementById(sec); t ? t.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }) : scrollTo({ top: 0, behavior: 'smooth' }); return; }
  take(live().find(a => a.id === id) || KIT(), at, () => { if (PV) window.__pid = id; else history.pushState({ k: ++key }, '', href(id)); render(id); const t = sec && document.getElementById(sec); t ? t.scrollIntoView() : scrollTo(0, 0); $('#view').focus({ preventScroll: true }); });
}
document.addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]'); if (z) return zoom(z);
  const a = e.target.closest('a[data-nav],a[data-sec]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault();
  const r = a.getBoundingClientRect(), at = e.clientX || e.clientY ? [e.clientX, e.clientY] : [r.left + r.width / 2, r.top + r.height / 2]; go(a.dataset.sec ? '' : a.dataset.nav, at, a.dataset.sec);
});
addEventListener('popstate', e => { if (HASH && !/^#?(app-|inicio|$)/.test(location.hash)) return; pos.set(key, scrollY); key = e.state?.k || 0; const id = where(), y = pos.get(key) || 0; busy = false; take(live().find(a => a.id === id) || KIT(), [innerWidth / 2, innerHeight / 2], () => { render(id); scrollTo(0, y); }); });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
let ly = 0; const head = () => { const y = scrollY, t = $('#top'); t.classList.toggle('solid', y > 60); if (Math.abs(y - ly) > 2) { t.classList.toggle('hide', y > 400 && y > ly); ly = y; } const b = $('.strip-led b'); if (b) b.style.transform = `scaleX(${cl(y / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`; }; addEventListener('scroll', head, { passive: true });

function zoom(el) {
  const all = $$('[data-zoom]'); let i = all.indexOf(el); const dlg = document.createElement('dialog'); dlg.className = 'box'; document.body.append(dlg);
  const img = () => $('img', dlg), set = () => { img().src = url(all[i].dataset.zoom); img().alt = all[i].dataset.cap; $('p', dlg).textContent = all[i].dataset.cap; };
  dlg.innerHTML = `<img><p></p><div class="boxbar">${all.length > 1 ? `<button class="d" data-s="-1">${u().prev}</button><button class="d" data-s="1">${u().nxt}</button>` : ''}<button class="d" data-s="0">${u().close}</button></div>`;
  const vt = (f, a, b) => { if (!document.startViewTransition || calm.matches) return f(); const A = a(); if (A) A.style.viewTransitionName = 'shot'; const t = document.startViewTransition(() => { if (A) A.style.viewTransitionName = ''; f(); const B = b(); if (B) B.style.viewTransitionName = 'shot'; }); t.finished.finally(() => { const B = b(); if (B) B.style.viewTransitionName = ''; }); };
  const th = () => $('img', all[i]), close = () => vt(() => { dlg.close(); dlg.remove(); all[i].focus({ preventScroll: true }); }, img, th), step = n => { i = (i + n + all.length) % all.length; set(); };
  set(); vt(() => dlg.showModal(), th, img);
  dlg.onclick = e => { const b = e.target.closest('[data-s]'); if (b) +b.dataset.s ? step(+b.dataset.s) : close(); else if (e.target === dlg) close(); }; dlg.oncancel = e => { e.preventDefault(); close(); }; dlg.onkeydown = e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
}

/* ───────── arranque ───────── */
const PV = new URLSearchParams(location.search).has('preview') && parent !== window;
addEventListener('message', e => { if (!PV || e.source !== parent || e.origin !== location.origin || e.data?.type !== 'showkit-preview') return; D = e.data.content; if (e.data.lang) lang = e.data.lang; const id = e.data.id ?? where(), y = scrollY, same = id === window.__pid; window.__pid = id; render(id); scrollTo(0, same ? y : 0); });
(async () => {
  const el = $('#data'); const j = el ? JSON.parse(el.textContent) : await (await fetch(site('content.json'))).json(); D = j; REL = j.releases || {};
  await Promise.race([document.fonts.load('900 40px Anybody'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  render(); const h = location.hash.slice(1); if (h && !h.startsWith('app-')) document.getElementById(h)?.scrollIntoView();
  if (PV) parent.postMessage({ type: 'showkit-ready' }, location.origin === 'null' ? '*' : location.origin);
})();
