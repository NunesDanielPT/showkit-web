// LED wall em WebGL2: píxeis, cabinets, curvatura, reflexo no chão e corte por painéis.
import { W, H, draw } from './programs.js';
const still = matchMedia('(prefers-reduced-motion:reduce)');
const VS = `#version 300 es
in vec2 p; uniform mat4 m; uniform float curve, asp, flip, wave; out vec2 uv;
void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); float a=p.x*curve; float r=curve>.001?1./curve:0.;
 vec3 v=curve>.001?vec3(sin(a)*r*asp,p.y,(1.-cos(a))*r*asp):vec3(p.x*asp,p.y,0.);
 if(flip>.5) v.y=-2.06-v.y; gl_Position=m*vec4(v,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D a,b; uniform float k,flip,power; uniform vec2 res,cabs;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 S(vec2 q,float l,float s){ return s>.5?textureLod(b,q,l).rgb:textureLod(a,q,l).rgb; }
void main(){ vec2 cab=floor(uv*cabs); float r=h(cab)*.8+.1; float s=step(r,k); float hit=smoothstep(.12,0.,abs(k-r))*step(.001,k)*step(k,.999);
 if(flip>.5){ float f=pow(clamp(uv.y*1.0-.2,0.,1.),1.5)*.8; vec3 c=mix(textureLod(a,uv,2.6).rgb,textureLod(b,uv,2.6).rgb,k); o=vec4(c*f*power,0.); return; }
 vec2 g=uv*res, id=floor(g), f=fract(g)-.5; vec3 c=S((id+.5)/res,0.,s); c=mix(c,vec3(1.),hit*.7);
 vec2 fw=fwidth(g); float w=max(fw.x,fw.y); float d=length(f); float dot_=smoothstep(.47,.47-max(w*.8,.06),d);
 float cover=.62; float m=mix(dot_,cover,smoothstep(.45,.95,w));
 vec3 glow=S(uv,2.,s)*.2+S(uv,4.,s)*.1; vec2 ce=abs(fract(uv*cabs)-.5); vec2 cw=fwidth(uv*cabs); float seam=1.-.55*max(smoothstep(.5-cw.x*1.3,.5,ce.x),smoothstep(.5-cw.y*1.3,.5,ce.y));
 vec3 q=pow(c,vec3(.92))*m*1.28+glow; o=vec4((vec3(.012)+q*power)*seam,1.); }`;
const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
export class Wall {
  constructor(canvas, o = {}) {
    this.cv = canvas; this.o = { curve: .42, floor: true, fit: .9, y: 0, ...o }; this.mx = this.my = this.tx = this.ty = 0; this.k = 1; this.zoom = 1; this.power = this.o.power || 1; this.on = true; this.t0 = performance.now();
    this.A = this.buf(); this.B = this.buf(); this.app = this.prev = o.app; this.lit = o.onLight; this.lc = new OffscreenCanvas(2, 1).getContext('2d', { willReadFrequently: true });
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (gl) this.setup(); else this.flat = canvas.getContext('2d');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.setup(); this.lost = false; this.kick(); });
    this.mv = e => { this.tx = e.clientX / innerWidth * 2 - 1; this.ty = e.clientY / innerHeight * 2 - 1; }; addEventListener('pointermove', this.mv, { passive: true });
    this.io = new IntersectionObserver(([e]) => { this.on = e.isIntersecting; this.kick(); }); this.io.observe(canvas);
    this.ro = new ResizeObserver(() => { this.size(); this.frame(true); }); this.ro.observe(canvas); this.size(); this.kick();
  }
  buf() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); }
  setup() {
    const gl = this.gl, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    const v = []; const N = 48; for (let i = 0; i <= N; i++) v.push(i / N * 2 - 1, -1, i / N * 2 - 1, 1); this.n = v.length / 2;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    this.u = n => gl.getUniformLocation(p, n); this.U = Object.fromEntries(['m', 'curve', 'asp', 'flip', 'a', 'b', 'k', 'res', 'cabs', 'power'].map(n => [n, this.u(n)]));
    this.T = [0, 1].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; });
    gl.uniform1i(this.U.a, 0); gl.uniform1i(this.U.b, 1); gl.uniform2f(this.U.res, W, H); gl.uniform2f(this.U.cabs, 12, 5); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  size() { const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); this.w = Math.max(1, Math.round(this.cv.clientWidth * d)); this.h = Math.max(1, Math.round(this.cv.clientHeight * d)); if (this.cv.width !== this.w || this.cv.height !== this.h) { this.cv.width = this.w; this.cv.height = this.h; } }
  show(app) { if (app === this.app) return; this.prev = this.app; this.app = app; this.k = still.matches ? 1 : 0; this.kick(); if (still.matches) this.frame(true); }
  time() { return (performance.now() - this.t0) / 1000 + 1.2; }
  kick() { if (this.raf || !this.on || this.dead) return; const loop = () => { this.raf = 0; if (!this.on || this.dead) return; if (!document.hidden) this.frame(); if (!still.matches) this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  frame(force) {
    if (this.dead || this.lost || !this.app) return; const now = performance.now(), dt = Math.min(.05, (now - (this.last || now)) / 1000); this.last = now; const t = still.matches ? 2.4 : this.time();
    this.k = Math.min(1, this.k + dt / .55); this.mx += (this.tx - this.mx) * .06; this.my += (this.ty - this.my) * .06;
    draw(this.B, t, this.app); if (this.k < 1 && this.prev) draw(this.A, t, this.prev); else if (this.k >= 1) this.prev = null;
    if (this.lit && (!this.lt || now - this.lt > 90 || force)) { this.lt = now; this.lc.drawImage(this.B.canvas, 0, 0, 2, 1); const d = this.lc.getImageData(0, 0, 2, 1).data; this.lit([...d.slice(0, 3)], [...d.slice(4, 7)]); }
    if (this.flat) { const f = this.flat; f.imageSmoothingEnabled = false; f.clearRect(0, 0, this.w, this.h); const s = this.o.floor ? Math.min(this.w * .92 / W, this.h * .62 / H) : Math.min(this.w / W, this.h / H) * .92; f.drawImage(this.B.canvas, (this.w - W * s) / 2, (this.h - H * s) * (this.o.floor ? .3 : .5), W * s, H * s); return; }
    const gl = this.gl, U = this.U; gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    [[this.k < 1 ? this.A : this.B, 0], [this.B, 1]].forEach(([c, i]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.T[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas); gl.generateMipmap(gl.TEXTURE_2D); });
    const A = W / H, va = this.w / this.h, fl = this.o.floor, fov = 1.9, hh = fl ? 1.72 : 1.05, dist = Math.max(A * 1.0 / (va * this.o.fit), hh / this.o.fit) * fov / this.zoom;
    const P = new Float32Array([fov / va, 0, 0, 0, 0, fov, 0, 0, 0, 0, -1.01, -1, 0, 0, -.1, 0]); const ry = this.mx * .16, rx = this.my * .05 + (fl ? .02 : 0), cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const R = mul(new Float32Array([1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]), new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]));
    const T = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, (fl ? .56 : 0) / this.zoom + this.o.y, -dist, 1]);
    gl.uniformMatrix4fv(U.m, false, mul(P, mul(T, R))); gl.uniform1f(U.curve, this.o.curve); gl.uniform1f(U.asp, A); gl.uniform1f(U.k, this.k); gl.uniform1f(U.power, this.power);
    if (fl) { gl.uniform1f(U.flip, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.n); } gl.uniform1f(U.flip, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.n);
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.io.disconnect(); this.ro.disconnect(); removeEventListener('pointermove', this.mv); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
}
