// Animações: segue a preferência do sistema, a não ser que a pessoa escolha outra coisa no site.
const sys = matchMedia('(prefers-reduced-motion:reduce)'), KEY = 'sk.motion'; let own = null;
try { own = localStorage.getItem(KEY); } catch { /* sem armazenamento */ }
export const calm = { get matches() { return own ? own === 'off' : sys.matches; }, get system() { return sys.matches; } };
const paint = () => document.documentElement.classList.toggle('calm', calm.matches);
export function setMotion(on) { own = on ? 'on' : 'off'; try { localStorage.setItem(KEY, own); } catch { /* sem armazenamento */ } paint(); }
sys.addEventListener('change', paint); paint();
