// Normaliza o conteúdo: só passam os campos conhecidos, com tamanhos e endereços válidos.
export const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const s = (v, n = 300) => typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v) : '';
const t = (v, n) => typeof v === 'string' ? { pt: s(v, n), en: '' } : { pt: s(v?.pt, n), en: s(v?.en, n) };
const arr = (v, f, n = 60) => (Array.isArray(v) ? v : []).slice(0, n).map(f).filter(Boolean);
const web = v => /^https?:\/\/[^\s"'<>]+$/i.test(v || '') ? s(v, 600) : '';
const img = v => /^media\/[a-z0-9][a-z0-9._-]*$/.test(v || '') ? v : '';
const hex = (v, d = '#ff8a1f') => /^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : d;
const repo = v => /^[\w.-]+\/[\w.-]+$/.test(v || '') ? v : '';
const asset = v => { try { new RegExp(v); return s(v, 200); } catch { return ''; } };
const named = x => ({ id: slug(x?.id).slice(0, 40), name: t(x?.name, 80) });
const uniq = (l, what) => { const seen = new Set(); for (const x of l) { if (!x.id) throw Error(`Há ${what} sem identificador.`); if (seen.has(x.id)) throw Error(`Há dois ${what} com o identificador "${x.id}".`); seen.add(x.id); } return l; };
const block = (x, f = {}) => ({ title: t(x?.title, 200), text: t(x?.text, 800), ...f });
export function clean(c) {
  if (!c || typeof c !== 'object' || !c.site || !Array.isArray(c.apps)) throw Error('O conteúdo não está no formato certo.');
  const z = c.site, L = z.launcher || {}, sec = z.sections || {};
  const site = { name: s(z.name, 60) || 'ShowKit', author: s(z.author, 80), github: web(z.github), email: /^[^\s@<>"']+@[^\s@<>"']+$/.test(z.email || '') ? s(z.email, 120) : '', seo: t(z.seo, 300),
    hero: block(z.hero), apps: block(z.apps), patch: block(z.patch), kit: block(z.kit, { image: img(z.kit?.image) }), kitSteps: arr(z.kitSteps, x => ({ t: t(x?.t, 120), d: t(x?.d, 400) }), 8),
    sections: { apps: sec.apps !== false, patch: sec.patch !== false, kit: sec.kit !== false }, launcher: { repo: repo(L.repo), asset: asset(L.asset), version: s(L.version, 30), icon: img(L.icon), download: web(L.download) },
    phases: uniq(arr(z.phases, named, 12), 'momentos'), depts: uniq(arr(z.depts, named, 20), 'departamentos'), groups: uniq(arr(z.groups, named, 12), 'grupos'), protocols: uniq(arr(z.protocols, x => ({ ...named(x), group: slug(x?.group) }), 150), 'equipamentos ou formatos') };
  if (!site.phases.length) throw Error('Tem de existir pelo menos um momento do evento.');
  const has = (l, id) => l.some(x => x.id === id);
  const apps = uniq(arr(c.apps, a => { const n = s(a?.name, 40), n2 = s(a?.name2, 40); return { id: slug(a?.id || n + n2).slice(0, 50), name: n, name2: n2, color: hex(a?.color), icon: img(a?.icon), visible: a?.visible !== false, status: ['available', 'beta', 'soon'].includes(a?.status) ? a.status : 'available',
    phase: has(site.phases, a?.phase) ? a.phase : site.phases[0].id, dept: arr(a?.dept, d => has(site.depts, d) ? d : null, 20), category: t(a?.category, 120), tagline: t(a?.tagline, 240), about: t(a?.about, 3000), uses: arr(a?.uses, x => t(x, 300), 12),
    features: arr(a?.features, x => ({ t: t(x?.t, 140), d: t(x?.d, 700), img: img(x?.img) }), 30), links: arr(a?.links, x => has(site.protocols, x?.id) ? { id: x.id, how: t(x.how, 200) } : null, 60), reqs: arr(a?.reqs, x => t(x, 200), 20), keys: arr(a?.keys, x => ({ k: s(x?.k, 40), d: t(x?.d, 120) }), 40),
    gallery: arr(a?.gallery, x => img(x?.src) ? { src: x.src, cap: t(x.cap, 200) } : null, 40), demo: slug(a?.demo), wallImage: img(a?.wallImage), repo: repo(a?.repo), asset: asset(a?.asset), download: web(a?.download), version: s(a?.version, 30) }; }, 200), 'apps');
  for (const a of apps) if (!a.name.trim()) throw Error(`A app "${a.id}" não tem nome.`);
  return { schema: 1, site, apps };
}
