import { Wall } from './wall.js';
import { draw, W, H } from './programs.js';
import { demos } from './demos.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const UI = {
  pt: { apps: 'Apps', patch: 'Compatibilidade', kit: 'Como instalar', get: 'Descarregar o ShowKit', see: 'Abrir a página', all: 'Todos', uses: 'Para que serve', about: 'O que faz', demo: 'Experimenta aqui', demoNote: 'Demonstração simplificada no browser, com dados de exemplo.', feats: 'Funções principais', shots: 'Mais imagens', links: 'Funciona com', reqs: 'Precisas de', keys: 'Atalhos', news: 'Novidades da versão', down: 'Descarregar', code: 'Ver no GitHub', version: 'Versão', next: 'A seguir', soon: 'Em breve', beta: 'Beta', made: 'Feito por', other: 'English', otherL: 'Mudar para inglês', bus: 'Escolher a app que passa na LED wall', close: 'Fechar', prev: 'Anterior', nxt: 'Seguinte', zoom: 'Ampliar', none: 'Nenhuma app para este departamento.', nf: 'Esta página não está no ar', nft: 'A app pode ter mudado de nome ou saído do site.', home: 'Ver todas as apps', compat: n => n === 1 ? '1 app' : n + ' apps' },
  en: { apps: 'Apps', patch: 'Compatibility', kit: 'How to install', get: 'Download ShowKit', see: 'Open the page', all: 'All', uses: 'What it is for', about: 'What it does', demo: 'Try it here', demoNote: 'A simplified browser demo with sample data.', feats: 'Main features', shots: 'More images', links: 'Works with', reqs: 'You need', keys: 'Shortcuts', news: 'What is new', down: 'Download', code: 'View on GitHub', version: 'Version', next: 'Up next', soon: 'Coming soon', beta: 'Beta', made: 'Made by', other: 'Português', otherL: 'Switch to Portuguese', bus: 'Choose the app shown on the LED wall', close: 'Close', prev: 'Previous', nxt: 'Next', zoom: 'Enlarge', none: 'No apps for this department.', nf: 'This page is off air', nft: 'The app may have been renamed or removed from the site.', home: 'See every app', compat: n => n === 1 ? '1 app' : n + ' apps' },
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

/* ───────── estrutura ───────── */
function chrome() {
  const s = D.site; document.documentElement.lang = lang === 'pt' ? 'pt-PT' : 'en';
  const nav = [['apps', u().apps], ['patch', u().patch], ['kit', u().kit]].filter(([k]) => s.sections[k] !== false);
  $('#top').innerHTML = `<a class="logo" href="${href('')}" data-nav=""><span class="mark"><i></i><i></i><i></i><i></i></span>${esc(s.name)}</a>
   <nav aria-label="Menu">${nav.map(([k, n]) => `<a href="${HASH ? '#' + k : '/#' + k}" data-sec="${k}">${n}</a>`).join('')}</nav>
   <button class="lang" id="lang" aria-label="${u().otherL}">${u().other}</button><a class="btn small" href="${esc(dl(s.launcher))}">${u().get}</a>`;
  $('#foot').innerHTML = `<div class="wrap"><p>${u().made} ${esc(s.author)}</p><a href="${esc(safe(s.github))}">GitHub</a>${s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : ''}</div>`;
  $('#lang').onclick = () => { lang = lang === 'pt' ? 'en' : 'pt'; store.set('sk.lang', lang); const y = scrollY; render(); scrollTo(0, y); };
}
const badge = a => a.status === 'soon' ? `<em>${u().soon}</em>` : a.status === 'beta' ? `<em>${u().beta}</em>` : '';

function home() {
  const s = D.site, A = live(); document.title = `${s.name} | ${tr(s.hero.title)}`;
  $('#view').innerHTML = `<section class="stage" id="stage"><canvas aria-hidden="true"></canvas><div class="stagefoot wrap" style="width:100%">
    <div class="say"><h1>${esc(tr(s.hero.title))}</h1><div><p>${esc(tr(s.hero.text))}</p></div></div>
    <div class="bus"><div class="keys" role="group" aria-label="${u().bus}">${A.map(a => `<button class="key" data-k="${esc(a.id)}" aria-pressed="false" aria-label="${esc(full(a))}" title="${esc(full(a))}"><img src="${esc(url(a.icon))}" alt="" width="36" height="36"></button>`).join('')}</div><a class="take" id="go" href="#"></a></div></div></section>
  ${s.sections.apps !== false ? `<section class="sec" id="apps"><div class="wrap"><div class="head"><h2>${esc(tr(s.apps.title))}</h2><p>${esc(tr(s.apps.text))}</p></div>
    <div class="chips" role="group">${[{ id: '', name: u().all }, ...s.depts].map(d => `<button class="chip" data-d="${esc(d.id)}" aria-pressed="${!d.id}">${esc(tr(d.name))}</button>`).join('')}</div><div id="list"></div></div></section>` : ''}
  ${s.sections.patch !== false ? `<section class="sec patch" id="patch"><div class="wrap"><div class="head"><h2>${esc(tr(s.patch.title))}</h2><p>${esc(tr(s.patch.text))}</p></div><div class="board" id="board"></div></div></section>` : ''}
  ${s.sections.kit !== false ? `<section class="sec kit" id="kit"><div class="wrap"><div class="head"><h2>${esc(tr(s.kit.title))}</h2><p>${esc(tr(s.kit.text))}</p></div><div class="kitgrid"><div><ol class="steps">${s.kitSteps.map(k => `<li><div><h3>${esc(tr(k.t))}</h3><p>${esc(tr(k.d))}</p></div></li>`).join('')}</ol><a class="btn" href="${esc(dl(s.launcher))}">${u().get}</a></div>${s.kit.image ? shot({ src: s.kit.image, cap: { pt: 'ShowKit', en: 'ShowKit' } }) : ''}</div></div></section>` : ''}`;
  stage(A); if ($('#list')) list(A); if ($('#board')) board(A);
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
  const show = d => { const L = A.filter(a => !d || a.dept.includes(d)); box.innerHTML = D.site.phases.map(p => { const r = L.filter(a => a.phase === p.id); return r.length ? `<div class="phase"><h3>${esc(tr(p.name))}</h3><div>${r.map(row).join('')}</div></div>` : ''; }).join('') || `<p>${u().none}</p>`; };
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

const shot = g => `<button class="shot" data-zoom="${esc(g.src)}" data-cap="${esc(tr(g.cap))}" aria-label="${u().zoom}: ${esc(tr(g.cap))}"><img src="${esc(url(g.src))}" alt="${esc(tr(g.cap))}" loading="lazy"></button>`;

function page(a) {
  const A = live(), nx = A[(A.indexOf(a) + 1) % A.length], r = rel(a), v = (r.version || a.version || '').replace(/^v/, ''), used = new Set(a.features.map(f => f.img).filter(Boolean)), more = a.gallery.filter(g => !used.has(g.src)), big = a.features.filter(f => f.img), small = a.features.filter(f => !f.img), P = Object.fromEntries(D.site.protocols.map(p => [p.id, p]));
  document.title = `${full(a)} | ${tr(a.category) || D.site.name}`;
  const date = r.date ? new Date(r.date).toLocaleDateString(lang === 'pt' ? 'pt-PT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  $('#view').innerHTML = `<section class="hero ${ink(a.color) === '#ffffff' ? 'onw' : ''}"><div class="wrap"><h1 aria-label="${esc(full(a))}"></h1>
   <div><p class="lead">${esc(tr(a.tagline))}</p><div class="acts">${a.status === 'soon' ? `<span class="btn dark">${u().soon}</span>` : dl(a) ? `<a class="btn dark" href="${esc(dl(a))}">${u().down}</a>` : ''}${a.repo ? `<a class="btn line" href="https://github.com/${esc(a.repo)}">${u().code}</a>` : ''}</div>
   <div class="facts">${v ? `<span>${u().version} ${esc(v)}${a.status === 'beta' ? ', ' + u().beta : ''}${date ? ', ' + date : ''}</span>` : ''}<span>${esc(tr(a.reqs[0]))}</span></div></div><div class="screen"><canvas aria-hidden="true"></canvas></div></div></section>
  ${a.uses.length ? `<section class="sec"><div class="wrap"><h2 class="vh">${u().uses}</h2><ul class="uses">${a.uses.map(x => `<li>${esc(tr(x))}</li>`).join('')}</ul></div></section>` : ''}
  ${demos[a.demo] ? `<section class="sec demowrap"><div class="wrap"><div class="demohead"><h2 class="sh" style="margin:0">${u().demo}</h2><p>${u().demoNote}</p></div><div class="demo" id="demo"></div></div></section>` : ''}
  ${tr(a.about) ? `<section class="sec" ${a.features.length ? 'style="padding-bottom:0"' : ''}><div class="wrap two"><h2>${u().about}</h2><div class="about">${tr(a.about).split('\n').map(p => `<p>${esc(p)}</p>`).join('')}</div></div></section>` : ''}
  ${a.features.length ? `<section class="sec"><div class="wrap"><h2 class="sh">${u().feats}</h2>${big.map(f => `<div class="feat"><div><h3>${esc(tr(f.t))}</h3><p>${esc(tr(f.d))}</p></div><div class="reveal">${shot({ src: f.img, cap: f.t })}</div></div>`).join('')}<div class="minis">${small.map(f => `<div class="mini"><h3>${esc(tr(f.t))}</h3><p>${esc(tr(f.d))}</p></div>`).join('')}</div></div></section>` : ''}
  ${more.length ? `<section class="sec" style="padding-top:0"><div class="wrap"><h2 class="sh">${u().shots}</h2><div class="strip" tabindex="0">${more.map(g => `<figure>${shot(g)}<figcaption>${esc(tr(g.cap))}</figcaption></figure>`).join('')}</div></div></section>` : ''}
  <section class="sec spec"><div class="wrap"><div>${a.links.length ? `<h2>${u().links}</h2><ul class="links">${a.links.filter(l => P[l.id]).map(l => `<li><b>${esc(tr(P[l.id].name))}</b><span>${esc(tr(l.how))}</span></li>`).join('')}</ul>` : ''}${r.notes ? `<h2>${u().news} ${esc(v)}</h2><div class="news" tabindex="0">${esc(r.notes)}</div>` : ''}</div>
   <div>${a.reqs.length ? `<h2>${u().reqs}</h2><ul class="reqs">${a.reqs.map(x => `<li>${esc(tr(x))}</li>`).join('')}</ul>` : ''}${a.keys.length ? `<h2>${u().keys}</h2><ul class="kbd">${a.keys.map(k => `<li><span>${esc(tr(k.d))}</span><kbd>${esc(k.k)}</kbd></li>`).join('')}</ul>` : ''}</div></div></section>
  ${nx && nx !== a ? `<a class="next" href="${href(nx.id)}" data-nav="${esc(nx.id)}" style="--acc:${hex(nx.color)};--on:${ink(nx.color)}"><div class="wrap"><p>${u().next}</p><b>${esc(full(nx))}</b></div></a>` : ''}`;
  const w = new Wall($('.screen canvas'), { app: a, floor: false, curve: .3, fit: .79, power: 1.4 }); window.__wall = w; cleanup.push(() => w.destroy());
  const h = $('.hero h1');
  // O nome ocupa sempre a largura toda: ajusta a largura da letra; se não couber legível, parte em duas linhas.
  const fit = () => { const max = h.clientWidth - 2, name = full(a), size = Math.min(max * .215, 250, innerHeight * .3), wide = (sp, q) => { sp.style.fontStretch = q + '%'; return sp.getBoundingClientRect().width; };
    h.style.fontSize = size + 'px'; h.innerHTML = `<span aria-hidden="true">${esc(name)}</span>`; let S = [h.firstChild]; const one = wide(S[0], 64);
    if (one > max) { const w = (a.name2 || '').trim() ? [a.name.trim(), a.name2.trim()] : name.split(' '); if (w.length > 1 && one > max * 1.25) { h.innerHTML = w.map(x => `<span aria-hidden="true">${esc(x)}</span>`).join(''); S = $$('span', h); } const m = Math.max(...S.map(x => wide(x, 64))); if (m > max) h.style.fontSize = size * max / m + 'px'; }
    return S.map(sp => { let lo = 64, hi = 150; if (wide(sp, 150) <= max) return 150; for (let i = 0; i < 9; i++) { const q = (lo + hi) / 2; wide(sp, q) > max ? hi = q : lo = q; } sp.style.fontStretch = lo + '%'; return lo; }); };
  const Q = fit(); if (!calm.matches) $$('span', h).forEach((sp, i) => sp.animate([{ fontStretch: '50%', fontWeight: 300 }, { fontStretch: Q[i] + '%', fontWeight: 900 }], { duration: 1100, delay: 180 + i * 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  let lw = h.clientWidth; const ro = new ResizeObserver(() => { if (h.clientWidth !== lw) { lw = h.clientWidth; fit(); } }); ro.observe(h); cleanup.push(() => ro.disconnect());
  if (demos[a.demo]) { try { const end = demos[a.demo]($('#demo'), { pt: lang === 'pt', app: a, color: hex(a.color), esc }); if (end) cleanup.push(end); } catch (e) { console.error(e); $('.demowrap').remove(); } }
}

function missing() { $('#view').innerHTML = `<section class="empty wrap"><h1>${u().nf}</h1><p>${u().nft}</p><a class="btn" href="${href('')}" data-nav="">${u().home}</a></section>`; document.title = D.site.name; }

/* ───────── rotas e transição ───────── */
const where = () => { if (PV && window.__pid !== undefined) return window.__pid; if (HASH) { const m = location.hash.match(/^#app-([a-z0-9-]+)$/); return m ? m[1] : ''; } const m = location.pathname.match(/^\/app\/([a-z0-9-]+)\/?$/); return m ? m[1] : location.pathname === '/' || location.pathname === '/index.html' ? '' : '?'; };
function render(id = where()) {
  cleanup.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } }); const a = live().find(x => x.id === id);
  const root = document.documentElement.style; root.setProperty('--acc', a ? hex(a.color) : '#ff8a1f'); root.setProperty('--on', a ? ink(a.color) : '#101113');
  chrome(); id === '' ? home() : a ? page(a) : missing(); $('#top').classList.toggle('onacc', !!a); head();
  $$('.reveal').forEach(x => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { x.classList.add('open'); o.disconnect(); } }, { threshold: 0 }); o.observe(x.parentNode); cleanup.push(() => o.disconnect()); });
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
let ly = 0; const head = () => { const y = scrollY, t = $('#top'); t.classList.toggle('solid', y > 60); t.classList.toggle('hide', y > 400 && y > ly + 2); ly = y; }; addEventListener('scroll', head, { passive: true });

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
