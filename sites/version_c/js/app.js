/**
 * Version C — « ludique ». Point d'entrée.
 *
 *   héro      : le nom, une feuille où tracer des lignes, les blocs L et T à déplacer
 *   table     : les projets en ORDRE (grille) ou en DÉSORDRE (tirages à déplacer)   → table.js
 *   bonjour   : portrait, bio, parcours, côté atelier                                → sections.js
 *   panneaux  : fiche projet (#/projet/<slug>) et visionneuse (#/oeuvre/<série>/<n>) → overlays.js
 *   humeurs   : cinq thèmes de couleur — bouton ou barre d'espace
 *
 * Français par défaut ; la bascule de langue re-rend tout sur place, sans rechargement.
 */
import { content, t, te, esc, ui, otherLang, toggleLang, onLang, projectBySlug } from '../../shared/js/lt.js';
import { c } from './copy.js';
import { D, LT } from './doodles.js';
import { Mover } from './drag.js';
import { initScribble } from './scribble.js';
import { createTable } from './table.js';
import { createOverlays, works } from './overlays.js';
import { aboutHTML, contactHTML, footHTML } from './sections.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;

/* ------------------------------ annonces (lecteurs d'écran) ------------------------------ */
const live = $('#live');
let liveTimer = 0;
function announce(msg) {
  clearTimeout(liveTimer);
  live.textContent = '';
  liveTimer = setTimeout(() => { live.textContent = msg; }, 80);
}

/* ------------------------------ squelette ------------------------------ */
$('#app').innerHTML = `
  <header class="top"></header>
  <main id="main">
    <section class="hero" id="top" aria-labelledby="hero-title">
      <canvas class="scribble"></canvas>
      <div class="hero-inner"></div>
      <div class="hero-tools"></div>
      <button type="button" class="block block-l">${LT.l}</button>
      <button type="button" class="block block-t">${LT.t}</button>
      <a class="badge" href="#projets"></a>
      <div class="marquee" aria-hidden="true"></div>
    </section>
    <section class="work" id="projets"></section>
    <section class="about" id="bonjour" aria-labelledby="about-title"></section>
    <section class="contact" id="contact" aria-labelledby="contact-title"></section>
  </main>
  <footer class="foot"></footer>`;
const topEl = $('.top'), hero = $('.hero'), aboutEl = $('.about'), contactEl = $('.contact');

/* ------------------------------ humeurs ------------------------------ */
const MOODS = ['sable', 'rose', 'moutarde', 'vermillon', 'nuit'];
const MOOD_KEY = 'lt-c-mood';
let mood = MOODS.includes(root.dataset.mood) ? root.dataset.mood : 'sable';
root.dataset.mood = mood;
const cssVar = (name) => getComputedStyle(root).getPropertyValue(name).trim();

function syncMood() {
  $('meta[name="theme-color"]').content = cssVar('--ground');
  const b = $('.mood-btn');
  if (!b) return;
  b.querySelector('.mood-name').textContent = t(c.moods[mood]);
  b.setAttribute('aria-label', `${t(c.moodChange)} (${t(c.mood).toLowerCase()} : ${t(c.moods[mood])})`);
}
function setMood(next, origin) {
  if (!MOODS.includes(next)) return;
  mood = next;
  try { localStorage.setItem(MOOD_KEY, mood); } catch { /* stockage indisponible */ }
  const apply = () => { root.dataset.mood = mood; syncMood(); scribble.redraw(); };
  if (!document.startViewTransition || reduced()) apply();
  else {
    // la nouvelle couleur s'étale en cercle depuis le bouton (ou le centre de l'écran)
    const x = origin?.x ?? innerWidth / 2, y = origin?.y ?? innerHeight / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('is-mooding');
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${Math.ceil(r)}px at ${x}px ${y}px)`] },
        { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => {});
    vt.finished.catch(() => {}).finally(() => root.classList.remove('is-mooding'));
  }
  announce(`${t(c.mood)} : ${t(c.moods[mood])}`);
}
const nextMood = (origin) => setMood(MOODS[(MOODS.indexOf(mood) + 1) % MOODS.length], origin);

/* ------------------------------ barre du haut ------------------------------ */
function renderTop() {
  const hadFocus = topEl.contains(document.activeElement) ? document.activeElement.dataset.act : null;
  topEl.innerHTML = `
    <a class="top-logo" href="#top" aria-label="${te(c.home)}">${LT.full}</a>
    <nav class="top-nav" aria-label="${te(c.mainNav)}">
      <a class="pill" href="#projets">${te(ui.projects)}</a>
      <a class="pill" href="#bonjour">${te(c.navAbout)}</a>
      <a class="pill" href="#contact">${te(ui.contact)}</a>
    </nav>
    <div class="top-tools">
      <button type="button" class="pill mood-btn" data-act="mood">
        <span class="swatch" aria-hidden="true"></span><span class="mood-label">${te(c.mood)}</span><span class="mood-name"></span><kbd aria-hidden="true">${te(c.moodKey)}</kbd>
      </button>
      <button type="button" class="pill pill--ink lang-btn" data-act="lang" lang="${otherLang()}" aria-label="${te(ui.switchLang)}">${otherLang().toUpperCase()}</button>
    </div>`;
  syncMood();
  if (hadFocus) $(`[data-act="${hadFocus}"]`, topEl)?.focus({ preventScroll: true });
}
// sur petit écran, la barre s'éclipse quand on descend et revient quand on remonte
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  if (Math.abs(y - lastY) < 8) return;
  topEl.classList.toggle('is-away', y > lastY && y > 160);
  lastY = y;
}, { passive: true });

/* ------------------------------ héro ------------------------------ */
const scribble = initScribble($('.scribble'), {
  color: () => cssVar('--accent'),
  onChange: (n) => { const b = $('.erase-btn'); if (b) b.hidden = n === 0; },
});

function renderHero() {
  const a = content.about;
  const [first, ...rest] = a.name.split(' ');
  $('.hero-inner').innerHTML = `
    <p class="hello">${D.wave()}<span>${te(c.hello)}</span></p>
    <h1 class="wordmark" id="hero-title"><span>${esc(first)}</span> <span>${esc(rest.join(' '))}</span></h1>
    <p class="sr-only">${a.roles.map(te).join(', ')}.</p>`;
  const tools = $('.hero-tools');
  const hadFocus = tools.contains(document.activeElement) ? document.activeElement.dataset.act : null;
  tools.innerHTML = `
    <p class="prompt"><span>${te(c.drawPrompt)}</span>${D.arrowCurve()}</p>
    <button type="button" class="pill draw-btn" data-act="draw" aria-pressed="${scribble.touchMode}">${D.pencil()}<span>${te(scribble.touchMode ? c.drawDone : c.draw)}</span></button>
    <button type="button" class="pill erase-btn" data-act="erase"${scribble.count() ? '' : ' hidden'}>${D.close()}${te(c.erase)}</button>`;
  if (hadFocus) $(`[data-act="${hadFocus}"]`, tools)?.focus({ preventScroll: true });
  $('.scribble').setAttribute('aria-label', t(c.canvasLabel));
  $('.scribble').setAttribute('role', 'img');
  for (const b of blocks) b.el.setAttribute('aria-label', t(b.label));
  const badge = $('.badge');
  badge.setAttribute('aria-label', t(c.badgeLabel));
  badge.innerHTML = `
    <svg class="badge-ring" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><defs><path id="badge-path" d="M60 60m-47 0a47 47 0 1 1 94 0a47 47 0 1 1-94 0"/></defs><text><textPath href="#badge-path" textLength="284" lengthAdjust="spacing">${te(c.badge).trim()}</textPath></text></svg>
    <span class="badge-core">${D.arrowDown()}</span>`;
  const group = (rep) => a.roles.map((r, i) => `<span class="m-item${i % 2 ? ' it' : ''}${rep ? ' is-repeat' : ''}">${te(r)}</span>${D.star(rep ? 'is-repeat' : '')}`).join('');
  const g = group(false) + group(true);
  $('.marquee').innerHTML = `<div class="marquee-track"><div class="marquee-group">${g}</div><div class="marquee-group" aria-hidden="true">${g}</div></div>`;
}
/** Où tracer le trait d'invitation : dans le prolongement de l'invite, sinon juste dessous. */
function seedPose() {
  const hr = hero.getBoundingClientRect();
  const tools = $('.hero-tools');
  const tr = tools.getBoundingClientRect();
  const kids = [...tools.children].filter((k) => k.offsetParent !== null);
  const right = Math.max(...kids.map((k) => k.getBoundingClientRect().right)) - hr.left + 124; // + place du bouton « Effacer »
  const room = $('.badge').getBoundingClientRect().left - hr.left - right - 60;
  if (room > 240) return { x: right + 30, y: tr.top - hr.top + tr.height / 2 + 16, len: Math.min(room, 600), loops: room > 430 ? 4 : 3 };
  return { x: hr.width * 0.1, y: tr.bottom - hr.top + 62, len: hr.width * 0.56, loops: 3 };
}
function setDrawMode(on) {
  scribble.setTouchMode(on);
  const b = $('.draw-btn');
  if (!b) return;
  b.setAttribute('aria-pressed', String(on));
  b.classList.toggle('pill--accent', on);
  b.querySelector('span').textContent = t(on ? c.drawDone : c.draw);
}
// si on quitte le héro, le doigt retrouve son rôle habituel : faire défiler
new IntersectionObserver(([e]) => { if (!e.isIntersecting && scribble.touchMode) setDrawMode(false); }, { threshold: 0.15 }).observe(hero);

/* --- les blocs L et T du monogramme : on les déplace, on les lance, on les fait pivoter --- */
const blocks = [
  { el: $('.block-l'), label: c.blockL },
  { el: $('.block-t'), label: c.blockT },
];
/** Pose de départ [x, y, rotation] du centre de chaque bloc : à droite du prénom s'il y a la place, sinon sous l'invite. */
function blockPoses() {
  const hr = hero.getBoundingClientRect();
  const bh = blocks[0].el.offsetHeight;
  const line = $('.wordmark span');
  const lb = line.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(line);
  const x1 = range.getBoundingClientRect().right - hr.left;
  const free = hr.width - x1 - parseFloat(getComputedStyle(hero).paddingRight);
  if (free > bh * 1.9) {
    const top = lb.top - hr.top;
    return [[x1 + free * 0.44, top + lb.height * 0.2, -9], [x1 + free * 0.735, top + lb.height * 0.875, 11]];
  }
  const tb = $('.hero-tools').getBoundingClientRect().bottom - hr.top;
  return [[hr.width * 0.27, tb + bh * 1.3, -9], [hr.width * 0.5, tb + bh * 2.1, 11]];
}
let heroSize = { w: 0, h: 0 };
for (const b of blocks) {
  b.mover = new Mover(b.el, { container: hero, maxR: 1e6, overhang: 0.25 });
  b.el.addEventListener('click', () => b.mover.moveTo(b.mover.x, b.mover.y, b.mover.r + 90, { duration: 620 }));
  b.el.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    b.mover.nudge(d[0] * (e.shiftKey ? 80 : 24), d[1] * (e.shiftKey ? 80 : 24));
  });
}
function placeBlocks({ intro = false } = {}) {
  const W = hero.clientWidth, H = hero.clientHeight;
  if (!W || !H) return;
  const poses = blocks.every((b) => b.placed) ? null : blockPoses();
  blocks.forEach((b, i) => {
    const w = b.el.offsetWidth, h = b.el.offsetHeight;
    let cx, cy, r = b.mover.r;
    // déjà placé : on garde sa position relative dans le héro (redimensionnement)
    if (heroSize.w && b.placed) { cx = ((b.mover.x + w / 2) / heroSize.w) * W; cy = ((b.mover.y + h / 2) / heroSize.h) * H; }
    else [cx, cy, r] = poses[i];
    b.placed = true;
    const x = cx - w / 2, y = cy - h / 2;
    if (intro && !reduced()) {
      b.mover.place(x, -h * 1.6, r - 50);
      b.mover.moveTo(x, y, r, { duration: 950, delay: 250 + i * 140 });
    } else {
      b.mover.place(x, y, r);
      b.mover.constrain();
      b.mover.apply();
    }
  });
  heroSize = { w: W, h: H };
}
let heroRT = 0;
new ResizeObserver(() => {
  if (!heroSize.w) return;
  if (Math.abs(hero.clientWidth - heroSize.w) < 2 && Math.abs(hero.clientHeight - heroSize.h) < 2) return;
  clearTimeout(heroRT);
  heroRT = setTimeout(() => placeBlocks(), 100);
}).observe(hero);

/* ------------------------------ sections ------------------------------ */
const table = createTable($('#projets'), { announce });

const openDetails = new Set(matchMedia('(min-width: 901px)').matches ? ['practice', 'education'] : ['practice']);
function renderAbout() {
  if (aboutEl.childElementCount) {
    openDetails.clear();
    for (const d of aboutEl.querySelectorAll('details[data-k]')) if (d.open) openDetails.add(d.dataset.k);
  }
  aboutEl.innerHTML = aboutHTML(openDetails);
}
function renderContact() {
  contactEl.innerHTML = contactHTML();
  $('.foot').innerHTML = footHTML();
}
function renderMeta() {
  document.title = t(c.title);
  $('meta[name="description"]').content = t(content.about.presentation[0]);
  $('.skip').textContent = t(c.skip);
}

/* ------------------------------ routes ------------------------------ */
function parseRoute() {
  let h = location.hash;
  try { h = decodeURIComponent(h); } catch { /* hash mal formé */ }
  let m = h.match(/^#\/projet\/([\w-]+)\/?$/);
  if (m) {
    const p = projectBySlug(m[1]);
    if (p) return { kind: 'project', p, href: `#/projet/${p.slug}` };
  }
  m = h.match(/^#\/oeuvre\/([\w-]+)\/(\d+)\/?$/);
  if (m) {
    const index = works.findIndex((w) => w.series.slug === m[1] && w.k === Number(m[2]));
    if (index >= 0) return { kind: 'work', index, href: works[index].href };
  }
  return null;
}
let current = null; // route affichée
let viaApp = false; // ouverte depuis la page (le bouton Précédent la refermera)
let opener = null; // élément qui avait le focus à l'ouverture

function applyRoute({ initial = false } = {}) {
  const r = parseRoute();
  const was = current;
  current = r;
  if (!r) {
    if (was) {
      overlays.closeAll();
      // le focus revient au tirage consulté en dernier (ou à l'élément d'origine)
      const print = table.printFor(was.href);
      const fromTable = !opener || opener === document.body || opener.classList?.contains('print');
      const target = fromTable && print && !print.inert ? print : opener;
      if (target?.isConnected) target.focus({ preventScroll: true });
    }
    viaApp = false;
    opener = null;
    return;
  }
  if (!was) { viaApp = !initial; opener = document.activeElement; }
  if (r.kind === 'project') { overlays.hideLightbox(); overlays.showProject(r.p); }
  else overlays.showWork(r.index);
}
function go(hash, { replace = false } = {}) {
  if (replace) { history.replaceState(history.state, '', hash); applyRoute(); }
  else location.hash = hash;
}
function closeRoute() {
  if (!current) return;
  if (viaApp) history.back(); // retour à l'endroit exact d'où l'on vient
  else {
    // arrivée par un lien direct : on atterrit sur la table
    history.replaceState(history.state, '', '#projets');
    applyRoute();
    $('#projets').scrollIntoView({ behavior: 'auto' });
  }
}
const overlays = createOverlays({ go, closeRoute });
addEventListener('hashchange', () => applyRoute());

/* ------------------------------ événements ------------------------------ */
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  switch (b.dataset.act) {
    case 'mood': {
      const r = b.getBoundingClientRect();
      nextMood(e.detail === 0 ? undefined : { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      break;
    }
    case 'lang': toggleLang(); break;
    case 'draw': setDrawMode(!scribble.touchMode); break;
    case 'erase': scribble.clear(); announce(t(c.erased)); $('.draw-btn')?.focus({ preventScroll: true }); break;
    case 'see-art': table.setFilter('art'); break;
    case 'copy-mail':
      try {
        await navigator.clipboard.writeText(content.about.email);
        b.textContent = t(c.copied);
        announce(t(c.copied));
        setTimeout(() => { if (b.isConnected) b.textContent = t(c.copyMail); }, 1800);
      } catch { location.href = `mailto:${content.about.email}`; }
      break;
    default:
  }
});
// qui commence par la touche Tab navigue au clavier : la table se range d'elle-même
let pointerSeen = false;
addEventListener('pointerdown', () => { pointerSeen = true; }, { capture: true, once: true });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !pointerSeen) table.preferOrder();
  if (e.defaultPrevented) return;
  if (overlays.handleKey(e)) { e.preventDefault(); return; }
  // barre d'espace : on change d'humeur — sauf si le focus est dans une commande
  if (e.code !== 'Space' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || overlays.isOpen()) return;
  const el = document.activeElement;
  if (el && el !== document.body && el.closest('a[href], button, input, textarea, select, summary, [contenteditable], [tabindex]:not([tabindex="-1"])')) return;
  e.preventDefault();
  nextMood();
});

/* ------------------------------ langue ------------------------------ */
function renderAll() {
  renderMeta();
  renderTop();
  renderHero();
  renderAbout();
  renderContact();
}
onLang(() => {
  renderAll();
  table.relabel();
  overlays.rerender();
});

/* ------------------------------ départ ------------------------------ */
renderAll();
applyRoute({ initial: true });
requestAnimationFrame(() => {
  placeBlocks({ intro: !current });
  scribble.resize();
  // un premier trait se dessine tout seul : l'invitation est lancée
  if (!current && scrollY < 80) setTimeout(() => { if (!scribble.count()) scribble.seed(seedPose()); }, reduced() ? 0 : 700);
});
