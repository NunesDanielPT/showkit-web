// O que passa na LED wall: um "programa" por app, desenhado a 288×120 píxeis.
export const W = 288, H = 120;
const F = (c, px, wt = 900) => { c.font = `${wt} ${px}px Anybody, sans-serif`; };
const txt = (c, s, x, y, px, col = '#fff', al = 'left', wt) => { F(c, px, wt); c.fillStyle = col; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
const fit = (c, s, max, px, wt) => { F(c, px, wt); const m = c.measureText(s).width; return m > max ? px * max / m : px; };
const bg = (c, col) => { c.fillStyle = col; c.fillRect(0, 0, W, H); };
const rnd = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 4);
const pad = n => String(n).padStart(2, '0');

const P = {
  showkit(c, t) {
    bg(c, '#000');
    const cols = ['#ff8a1f', '#e9e9f2', '#e9e9f2', '#1ec8f0'];
    for (let i = 0; i < 40; i++) { const x = ((i * 53 + t * (14 + i % 5 * 6)) % (W + 60)) - 30, y = (i * 37) % H; c.globalAlpha = .35; c.fillStyle = cols[i % 4]; c.fillRect(x, y, 14 + i % 3 * 10, 3); }
    c.globalAlpha = 1;
    const z = 24, g = 8, ox = 26, oy = 32;
    for (let i = 0; i < 4; i++) { const x = ox + (i % 2) * (z + g), y = oy + (i >> 1) * (z + g), on = Math.floor(t * 1.6) % 4 === i || i === 0 || i === 3;
      c.strokeStyle = c.fillStyle = cols[i]; c.lineWidth = 4; c.beginPath(); c.roundRect(x + 2, y + 2, z - 4, z - 4, 5); (i === 0 || i === 3) && on ? c.fill() : c.stroke(); }
    const s = fit(c, 'SHOWKIT', 168, 60); txt(c, 'SHOWKIT', 98, 60 + s * .36, s);
  },
  'videohost-player'(c, t) {
    const d = 30 - (t * 1) % 30, col = d < 10 ? '#ff463c' : '#ff8a1f';
    bg(c, '#000'); const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#3a1a00'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    txt(c, '-00:' + pad(Math.ceil(d)), W / 2, 80, 78, col, 'center');
    c.fillStyle = '#4a2a10'; c.fillRect(20, 98, W - 40, 7); c.fillStyle = col; c.fillRect(20, 98, (W - 40) * (1 - d / 30), 7);
  },
  playerslice(c, t) {
    bg(c, '#05070f');
    const S = [[8, 14, 62, 92], [78, 8, 132, 60], [78, 76, 132, 36], [218, 14, 62, 92]], C = ['#3b6cff', '#ff2e63', '#ffd84a', '#1fd66b'];
    S.forEach(([x, y, w, h], i) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.fillStyle = C[i]; c.globalAlpha = .28; c.fillRect(x, y, w, h); c.globalAlpha = 1;
      for (let k = -4; k < 14; k++) { c.fillStyle = k % 2 ? C[i] : '#fff'; c.globalAlpha = k % 2 ? 1 : .9; const px = x + ((k * 34 + t * (30 + i * 9)) % 240) - 60; c.beginPath(); c.moveTo(px, y + h); c.lineTo(px + 12, y + h); c.lineTo(px + 12 + h * .5, y); c.lineTo(px + h * .5, y); c.fill(); }
      c.restore(); c.globalAlpha = 1; });
    txt(c, String(1 + Math.floor(t / 2) % 4), W / 2 - 66 + 66, 58, 46, '#05070f', 'center');
  },
  mapsim(c, t) {
    bg(c, '#02060a'); const k = (t * .22) % 1, sx = 30 + k * (W - 60);
    const win = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) win.push([48 + i * 25, 30 + r * 26, 14, 17]);
    c.fillStyle = '#0c2630'; c.fillRect(38, 18, W - 76, 102); c.beginPath(); c.moveTo(30, 18); c.lineTo(W / 2, 2); c.lineTo(W - 30, 18); c.fill();
    c.fillStyle = '#1ec8f0'; c.globalAlpha = .75; c.fillRect(38, 18, Math.max(0, sx - 38), 102); c.globalAlpha = 1;
    win.forEach(([x, y, w, h], i) => { const on = x < sx; c.fillStyle = on ? (Math.floor(t * 3 + i * 1.7) % 4 ? '#fff' : '#ff8a1f') : '#02060a'; c.fillRect(x, y, w, h); });
    c.fillStyle = '#fff'; c.fillRect(sx - 1.5, 0, 3, H);
  },
  renderpro(c, t) {
    bg(c, '#0b0210');
    for (let i = 0; i < 5; i++) { const p = Math.min(1, ((t * (.16 + i * .03) + i * .21) % 1.25)), y = 12 + i * 20, done = p >= 1;
      c.fillStyle = '#34103a'; c.fillRect(14, y, W - 28, 14); const g = c.createLinearGradient(14, 0, W - 14, 0); g.addColorStop(0, '#a03cff'); g.addColorStop(1, '#ff4fa3'); c.fillStyle = done ? '#2fd06a' : g; c.fillRect(14, y, (W - 28) * p, 14); }
  },
  loopgen(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12002e'); g.addColorStop(.52, '#ff2e63'); g.addColorStop(.53, '#0a0018'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const s = c.createLinearGradient(0, 14, 0, 64); s.addColorStop(0, '#ffe14a'); s.addColorStop(1, '#ff4fa3'); c.fillStyle = s; c.beginPath(); c.arc(W / 2, 60, 42, Math.PI, 0); c.fill();
    c.fillStyle = '#b01c66'; for (let i = 0; i < 4; i++) c.fillRect(90, 40 + i * 6, 110, 1 + i * .8);
    c.strokeStyle = '#39d7ff'; c.lineWidth = 1.6; c.beginPath(); for (let i = -14; i <= 14; i++) { c.moveTo(W / 2 + i * 7, 63); c.lineTo(W / 2 + i * 46, H); }
    const o = (t * .8) % 1; for (let i = 0; i < 9; i++) { const z = (i + o) / 9, y = 63 + z * z * 60; c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    c.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { c.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 2 + i)); c.fillRect(rnd(i) * W, rnd(i + 50) * 44, 2, 2); } c.globalAlpha = 1;
  },
  ytdownloader(c, t) {
    bg(c, '#180002'); const p = (t * .3) % 1;
    const b = Math.abs(Math.sin(t * 2.4)) * 10; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(130, 2 + b); c.lineTo(158, 2 + b); c.lineTo(158, 34 + b); c.lineTo(182, 34 + b); c.lineTo(144, 72 + b); c.lineTo(106, 34 + b); c.lineTo(130, 34 + b); c.fill();
    c.fillStyle = '#5a1013'; c.fillRect(24, 92, W - 48, 12); c.fillStyle = '#fff'; c.fillRect(24, 92, (W - 48) * p, 12);
    c.fillStyle = '#ff2b2b'; for (let i = 0; i < 9; i++) { const x = i < 5 ? 10 + i * 17 : 200 + (i - 5) * 20, y = ((t * 40 + i * 31) % 120) - 14; c.fillRect(x, y, 7, 12); }
  },
  ipscout(c, t) {
    bg(c, '#00100e'); const x = W / 2, y = H / 2, a = t * 1.5;
    c.strokeStyle = '#0f5b50'; c.lineWidth = 2; for (let r = 24; r < 170; r += 28) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
    for (let i = 0; i < 26; i++) { c.globalAlpha = (1 - i / 26) * .5; c.fillStyle = '#2fe0c8'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 170, a - i * .045, a - i * .045 + .05); c.fill(); } c.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const q = rnd(i + 3) * 6.283, r = 26 + rnd(i + 9) * 105, d = ((a - q) % 6.283 + 6.283) % 6.283; c.globalAlpha = Math.max(.18, 1 - d / 4); c.fillStyle = i % 4 ? '#dffff9' : '#ff8a1f'; c.beginPath(); c.arc(x + Math.cos(q) * r, y + Math.sin(q) * Math.min(r, 52), 4.5, 0, 7); c.fill(); } c.globalAlpha = 1;
  },
  studioclock(c, t) {
    bg(c, '#000'); const d = new Date(), s = d.getSeconds(), x = 62, y = 60;
    for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283 - 1.571; c.fillStyle = i <= s ? '#ff2a1f' : '#3a0a08'; c.beginPath(); c.arc(x + Math.cos(a) * 51, y + Math.sin(a) * 51, 1.9, 0, 7); c.fill(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.fillStyle = '#2fd06a'; c.beginPath(); c.arc(x + Math.cos(a) * 41, y + Math.sin(a) * 41, 2.4, 0, 7); c.fill(); }
    txt(c, pad(s), x, y + 11, 32, '#ff2a1f', 'center'); txt(c, pad(d.getHours()) + ':' + pad(d.getMinutes()), 124, 78, 54, '#ff2a1f');
    for (let k = 0; k < 2; k++) { const v = .55 + .3 * Math.sin(t * 5 + k) * Math.sin(t * 2.3); for (let i = 0; i < 18; i++) if (i / 18 < v) { c.fillStyle = i > 15 ? '#ff2a1f' : i > 12 ? '#ff8a1f' : '#ffe14a'; c.fillRect(124 + i * 8.6, 92 + k * 10, 6, 7); } }
  },
  showcaller(c, t) {
    const n = 17 + Math.floor(t / 4) % 8, p = (t % 4) / 4, fl = p < .05;
    bg(c, fl ? '#fff' : '#120000'); c.fillStyle = '#ff3b3b'; c.fillRect(0, 0, 112, H);
    txt(c, String(n), 56, 92, 88, '#fff', 'center');
    txt(c, p > .78 ? 'STANDBY' : 'GO', 126, 62, p > .78 ? 30 : 60, p > .78 ? (Math.floor(t * 5) % 2 ? '#ffb020' : '#5a3a00') : '#2fd06a');
    c.fillStyle = '#3a1010'; c.fillRect(126, 82, 148, 10); c.fillStyle = '#fff'; c.fillRect(126, 82, 148 * p, 10);
    ['#4fa3ff', '#2ecc71', '#ff8a1f', '#ffd84a', '#a066ff'].forEach((k, i) => { c.fillStyle = k; c.fillRect(126 + i * 30, 102, 26, 8); });
  },
  audioplayer(c, t) {
    bg(c, '#020a14'); const n = 58;
    for (let i = 0; i < n; i++) { const e = .25 + .75 * Math.abs(Math.sin(i * .21 + t * .35) * Math.sin(i * .07 + t * .2)), h = 8 + e * 96 * (.65 + .35 * Math.sin(t * 8 + i * 1.7)), on = i / n < (t * .08) % 1; c.fillStyle = on ? '#fff' : '#3da5f4'; c.fillRect(i * 5, 60 - h / 2, 3.4, h); }
  },
  'keyfill-play'(c, t) {
    const p = t % 6, a = ease(p / .9) - ease((p - 4.6) / .7), b = ease((p - .35) / .9) - ease((p - 4.4) / .7);
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2a1466'); g.addColorStop(1, '#09031c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#4a2a9c'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc((i * 61 + t * 7) % 340 - 26, 30 + i % 3 * 24, 13, 0, 7); c.fill(); }
    c.fillStyle = '#a066ff'; c.fillRect(16, 58, 10 * a, 50); c.save(); c.beginPath(); c.rect(28, 58, 236 * b, 50); c.clip(); c.fillStyle = '#fff'; c.fillRect(28, 58, 236, 30); txt(c, 'ANA MARTINS', 36, 81, 24, '#150a30'); c.fillStyle = '#a066ff'; c.fillRect(28, 88, 180, 20); txt(c, 'DIRETORA', 36, 104, 16, '#fff'); c.restore();
  },
  broadsport(c, t) {
    bg(c, '#1b6b3a'); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#1f7a43' : '#1b6b3a'; c.fillRect(i * 36, 0, 36, H); }
    c.strokeStyle = '#e8fff0'; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, 92, 30, 0, 7); c.moveTo(W / 2, 46); c.lineTo(W / 2, H); c.moveTo(0, 46); c.lineTo(W, 46); c.stroke();
    const g = Math.floor(t / 5) % 2; c.fillStyle = '#0a1c33'; c.fillRect(10, 8, 268, 34); c.fillStyle = '#d4ff3a'; c.fillRect(104, 8, 80, 34);
    txt(c, 'AEX', 18, 34, 26); txt(c, 'UDM', 270, 34, 26, '#fff', 'right'); txt(c, (1 + g) + '–0', 144, 34, 28, '#0a1c33', 'center');
    const x = W / 2 + Math.sin(t * 1.4) * 120, y = 92 - Math.abs(Math.sin(t * 3)) * 26; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
  },
  pdfshow(c, t) {
    bg(c, '#140402'); const n = Math.floor(t / 2.4), p = ease((t % 2.4) / .6), C = ['#fff', '#ffd9cf', '#ffe9b8', '#d8ecff'];
    const slide = (x, k, w) => { c.fillStyle = C[k % 4]; c.fillRect(x, 10, w, w * .5625); c.fillStyle = '#e0452b'; c.fillRect(x + w * .08, 10 + w * .07, w * (.3 + rnd(k) * .3), w * .07); c.fillStyle = '#3a3a40'; for (let i = 0; i < 3; i++) c.fillRect(x + w * .08, 10 + w * (.2 + i * .07), w * (.4 + rnd(k + i) * .2), w * .03); for (let i = 0; i < 4; i++) { const h = w * (.08 + rnd(k * 3 + i) * .28); c.fillStyle = '#e0452b'; c.fillRect(x + w * (.64 + i * .075), 10 + w * .5 - h, w * .05, h); } };
    slide(12, n, 176); c.globalAlpha = p; slide(200, n + 1, 78); c.globalAlpha = 1; txt(c, pad(n % 24 + 1), 239, 102, 36, '#e0452b', 'center');
  },
  promptshow(c, t) {
    bg(c, '#000'); const L = ['BOA NOITE E', 'BEM-VINDOS AO', 'GRANDE FINAL', 'DA TEMPORADA.', 'TEMOS TRÊS', 'CONVIDADOS E', 'MUITA MÚSICA', 'AO VIVO.'], lh = 26, y0 = 46 - (t * 22) % (lh * L.length);
    for (let r2 = 0; r2 < 2; r2++) L.forEach((s, i) => { const y = y0 + (i + r2 * L.length) * lh; if (y > -10 && y < H + 24) txt(c, s, 40, y, 22, Math.abs(y - 46) < lh / 2 ? '#fff' : '#8a8f99', 'left', 800); });
    c.fillStyle = '#ff4d6d'; c.fillRect(30, 0, 3, H); c.fillStyle = '#ffb020'; c.beginPath(); c.moveTo(8, 30); c.lineTo(24, 39); c.lineTo(8, 48); c.fill();
  },
  capshow(c, t) {
    bg(c, '#1c1c1e'); const A = ['BOM DIA A TODOS', 'E BEM-VINDOS'], B = ['GOOD MORNING', 'EVERYONE'], p = t % 7, n = Math.floor(p * 9);
    for (let i = 0; i < 24; i++) { const h = 4 + 20 * Math.abs(Math.sin(t * 6 + i * .9) * Math.sin(i * .5 + t)); c.fillStyle = '#fff'; c.fillRect(W / 2 - 70 + i * 6, 18 - h / 2, 3.5, h); }
    A.forEach((s, i) => txt(c, s.slice(0, Math.max(0, n - i * 15)), W / 2, 56 + i * 21, 22, '#fff', 'center')); if (p > 3.2) B.forEach((s, i) => txt(c, i ? '' : 'GOOD MORNING', W / 2, 106, 24, '#ffd84a', 'center'));
  },
};
const imgs = new Map();
function generic(c, t, app) {
  const src = app.wallImage || app.icon; bg(c, '#000');
  let im = imgs.get(src); if (!im) { im = new Image(); if (src) im.src = /^(https?:|data:|blob:)/.test(src) ? src : new URL('../../' + src, import.meta.url); imgs.set(src, im); }
  if (app.wallImage && im.naturalWidth) { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight); c.drawImage(im, (W - im.naturalWidth * s) / 2, (H - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); return; }
  for (let i = 0; i < 12; i++) { c.globalAlpha = .5; c.fillStyle = app.color; c.fillRect(((i * 47 + t * 20) % 340) - 40, i * 10, 40, 6); } c.globalAlpha = 1;
  if (im.naturalWidth) c.drawImage(im, W / 2 - 45, 15, 90, 90); else { const n = ((app.name || '') + (app.name2 || '')).toUpperCase(), s = fit(c, n, 250, 70); txt(c, n, W / 2, 60 + s * .36, s, '#fff', 'center'); }
}
export function draw(c, t, app) { c.save(); try { (!app.wallImage && P[app.demo || app.id] || generic)(c, t, app); } catch { /* um programa com erro nunca pára o site */ } c.restore(); }
export const programs = Object.keys(P).filter(k => k !== 'showkit');
