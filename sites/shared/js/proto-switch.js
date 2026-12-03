/**
 * proto-switch.js — petit sélecteur « Prototype A · B · C » affiché pendant
 * la phase de comparaison. Ne fait PAS partie du design final : retirer la
 * balise <script> correspondante dans index.html pour le faire disparaître.
 */
const VERSIONS = [
  { id: 'a', path: 'version_a', fr: 'Minimaliste', en: 'Minimalist' },
  { id: 'b', path: 'version_b', fr: 'Expérientiel 3D', en: '3D experience' },
  { id: 'c', path: 'version_c', fr: 'Ludique', en: 'Playful' },
];
const base = new URL('../../', import.meta.url).href; // …/sites/
const current = VERSIONS.find((v) => location.pathname.includes(`/${v.path}/`));
const lang = () => (document.documentElement.lang || 'fr').slice(0, 2);

const host = document.createElement('div');
host.setAttribute('data-proto-switch', '');
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = `
<style>
  :host { position: fixed; left: 12px; bottom: 12px; z-index: 2147483000; font: 500 11px/1 "Graphik", "Helvetica Neue", Arial, sans-serif; letter-spacing: .02em; }
  nav { display: flex; align-items: center; gap: 2px; padding: 3px; background: rgba(11,11,11,.88); color: #fff; border-radius: 999px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); box-shadow: 0 1px 8px rgba(0,0,0,.18); }
  a, button { all: unset; cursor: pointer; display: grid; place-items: center; min-width: 24px; height: 24px; padding: 0 7px; border-radius: 999px; box-sizing: border-box; color: rgba(255,255,255,.7); }
  a:hover, button:hover { color: #fff; }
  a:focus-visible, button:focus-visible { outline: 2px solid #d69e3d; outline-offset: 1px; }
  a[aria-current="page"] { background: #fff; color: #0b0b0b; }
  .label { padding: 0 6px 0 9px; color: rgba(255,255,255,.55); white-space: nowrap; }
  .name { padding: 0 9px 0 4px; white-space: nowrap; color: #fff; }
  nav[data-min] .label, nav[data-min] .name, nav[data-min] a:not([aria-current]) { display: none; }
  @media (max-width: 520px) { .label, .name { display: none; } }
  @media print { :host { display: none; } }
</style>
<nav aria-label="Prototypes">
  <a class="label" href="${base}../index.html" title="Retour au choix des prototypes">Prototypes</a>
  ${VERSIONS.map((v) => `<a href="${base}${v.path}/" data-id="${v.id}" ${current?.id === v.id ? 'aria-current="page"' : ''}>${v.id.toUpperCase()}</a>`).join('')}
  <span class="name"></span>
  <button type="button" aria-label="Réduire" title="Réduire / déployer">×</button>
</nav>`;
const nav = root.querySelector('nav');
const name = root.querySelector('.name');
const btn = root.querySelector('button');
const paint = () => {
  name.textContent = current ? current[lang()] ?? current.fr : '';
  for (const a of root.querySelectorAll('a[data-id]')) {
    const v = VERSIONS.find((x) => x.id === a.dataset.id);
    a.title = `Prototype ${v.id.toUpperCase()} — ${v[lang()] ?? v.fr}`;
  }
};
paint();
new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
btn.addEventListener('click', () => {
  const min = nav.toggleAttribute('data-min');
  btn.textContent = min ? '+' : '×';
  try { sessionStorage.setItem('lt-proto-min', min ? '1' : ''); } catch { /* ignore */ }
});
try { if (sessionStorage.getItem('lt-proto-min')) btn.click(); } catch { /* ignore */ }
(document.body ?? document.documentElement).appendChild(host);
