/**
 * table.js — « la table de travail ».
 * Deux états : DÉSORDRE (tirages éparpillés qu'on déplace, lance, empile)
 * et ORDRE (grille rangée, groupée et filtrable). On passe de l'un à l'autre
 * par une transition FLIP : chaque tirage vole de sa place à l'autre.
 */
import { projects, content, t, te, ui, imgTag, coverOf, workLine } from '../../shared/js/lt.js';
import { c } from './copy.js';
import { D } from './doodles.js';
import { Mover, rng, clamp } from './drag.js';

const KEY = 'lt-c-table';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPRING = 'cubic-bezier(.3,1.22,.5,1)';

/** Lettres légèrement de travers (décoratif ; le mot lisible est fourni à part). */
function jumble(word, seed) {
  const rand = rng(seed);
  return [...word].map((ch, i) => `<span style="--r:${((i % 2 ? 1 : -1) * (4 + rand() * 9)).toFixed(1)}deg;--y:${((rand() * 2 - 1) * 0.08).toFixed(3)}em;--i:${i}">${ch}</span>`).join('');
}

export function createTable(section, { announce = () => {} } = {}) {
  /* ---------------- données ---------------- */
  const groups = [
    { key: 'expositions', discipline: 'expositions', label: () => te(ui.expositions) },
    { key: 'produits', discipline: 'produits', label: () => te(ui.produits) },
    ...content.art.series.map((s) => ({ key: `art:${s.slug}`, discipline: 'art', series: s, label: () => `${te(ui.art)} <span class="it">${te(s.title)}</span>` })),
  ];
  for (const g of groups) {
    g.items = g.series
      ? g.series.works.map((w, i) => ({
          id: `w:${g.series.slug}:${i + 1}`, kind: 'work', discipline: 'art', href: `#/oeuvre/${g.series.slug}/${i + 1}`, im: w,
          title: () => w.title,
          meta: () => (w.medium || w.note ? workLine(w) : t(g.series.title)),
        }))
      : projects.filter((p) => p.discipline === g.discipline).map((p) => ({
          id: `p:${p.slug}`, kind: 'project', discipline: p.discipline, href: `#/projet/${p.slug}`, im: coverOf(p),
          title: () => t(p.title),
          meta: () => [t(p.client), p.year].filter(Boolean).join(' · '),
        }));
  }
  const items = groups.flatMap((g) => g.items);
  const count = (f) => (f === 'all' ? items.length : items.filter((i) => i.discipline === f).length);

  /* ---------------- état ---------------- */
  let stored = {};
  try { stored = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch { /* ignore */ }
  const roomy = () => matchMedia('(min-width: 800px) and (pointer: fine)').matches;
  let chosen = ['ordre', 'desordre'].includes(stored.mode); // l'ordre ou le désordre a-t-il été choisi par la personne ?
  let mode = chosen ? stored.mode : roomy() && !reduced() ? 'desordre' : 'ordre';
  let filter = ['all', 'expositions', 'produits', 'art'].includes(stored.filter) ? stored.filter : 'all';
  let seed = 20261202;
  let z = 1000;
  let lastW = 0;
  const persist = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ mode: chosen ? mode : undefined, filter })); } catch { /* ignore */ } };
  const visible = () => items.filter((i) => i.visible);

  /* ---------------- squelette ---------------- */
  section.innerHTML = `
    <div class="work-head"></div>
    <div class="tools"></div>
    <p class="sr-only" id="table-hint"></p>
    <div class="table" id="table" aria-describedby="table-hint"></div>
    <div class="work-exit"></div>`;
  const headEl = section.querySelector('.work-head');
  const toolsEl = section.querySelector('.tools');
  const hintEl = section.querySelector('#table-hint');
  const tableEl = section.querySelector('.table');
  const exitEl = section.querySelector('.work-exit');

  for (const g of groups) {
    g.el = document.createElement('h3');
    g.el.className = 'group-label';
    tableEl.append(g.el);
    for (const it of g.items) {
      const a = document.createElement('a');
      a.className = `print print--${it.discipline}`;
      a.href = it.href;
      a.draggable = false;
      a.dataset.id = it.id;
      it.ar = clamp(it.im.w / it.im.h, 0.62, 1.9);
      a.style.setProperty('--ar', it.ar.toFixed(3));
      a.innerHTML = `<span class="print-img">${imgTag(it.im, { sizes: '(max-width: 700px) 46vw, 260px' })}</span><span class="print-cap"><span class="print-title"></span><span class="print-meta"></span></span>`;
      it.el = a;
      it.visible = true;
      it.mover = new Mover(a, {
        container: tableEl, maxR: 24, overhang: 0.16,
        isEnabled: () => mode === 'desordre',
        onGrab: () => { a.style.zIndex = String(++z); },
      });
      tableEl.append(a);
    }
  }

  /* ---------------- textes ---------------- */
  function renderHead() {
    const n = visible().length;
    headEl.innerHTML = `
      <div>
        <p class="kicker">${D.sparkle()}<span>${te(c.tableKicker)}</span></p>
        <h2 class="work-title" id="work-title">
          ${te(ui.projects)}<sup aria-hidden="true">${n}</sup><br>
          ${te(c.inWord)} <span class="it"><span class="sr-only" data-word></span><span aria-hidden="true"><span class="pre jumble">${jumble(t(c.desordre).slice(0, 3), 7)}</span><span class="jumble">${jumble(t(c.ordre), 11)}</span></span></span>
        </h2>
      </div>
      <p class="work-intro">${te(c.tableIntro)}</p>`;
    section.setAttribute('aria-labelledby', 'work-title');
    syncWord();
  }
  const syncWord = () => { const w = headEl.querySelector('[data-word]'); if (w) w.textContent = t(mode === 'ordre' ? c.ordre : c.desordre); };
  function renderTools() {
    const chip = (f, label) => `<button type="button" class="pill chip" data-act="filter" data-f="${f}">${label} <sup>${count(f)}</sup></button>`;
    toolsEl.innerHTML = `
      <div class="switch" role="group" aria-label="${te(c.layout)}">
        <button type="button" data-act="mode" data-mode="ordre">${te(c.Ordre)}</button>
        <button type="button" data-act="mode" data-mode="desordre"><span class="sr-only">${te(c.Desordre)}</span><span class="jumble" aria-hidden="true">${jumble(t(c.Desordre), 3)}</span></button>
      </div>
      <button type="button" class="pill pill--accent shuffle-btn" data-act="shuffle">${D.shuffle()}${te(c.shuffle)}</button>
      <div class="chips" role="group" aria-label="${te(c.filter)}">
        ${chip('all', te(ui.all))}${chip('expositions', te(ui.expositions))}${chip('produits', te(ui.produits))}${chip('art', te(ui.art))}
      </div>`;
    exitEl.innerHTML = `<span class="hint">${te(c.kbdHint)}</span><a class="pill" href="#bonjour">${te(c.keepGoing)}${D.arrowDown()}</a>`;
    hintEl.textContent = t(c.kbdHint);
  }
  function syncUI() {
    section.dataset.mode = mode;
    section.classList.toggle('is-tidy', mode === 'ordre');
    tableEl.dataset.mode = mode;
    toolsEl.querySelector('.switch').dataset.mode = mode;
    for (const b of toolsEl.querySelectorAll('[data-act="mode"]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    for (const b of toolsEl.querySelectorAll('[data-act="filter"]')) b.setAttribute('aria-pressed', String(b.dataset.f === filter));
    toolsEl.querySelector('.shuffle-btn').hidden = mode !== 'desordre';
    const sup = headEl.querySelector('.work-title sup');
    if (sup) sup.textContent = String(visible().length);
    syncWord();
  }
  function relabel() {
    for (const g of groups) {
      g.el.innerHTML = `${g.label()}<sup>${g.items.length}</sup>`;
      for (const it of g.items) {
        it.el.querySelector('.print-title').textContent = it.title();
        it.el.querySelector('.print-meta').textContent = it.meta();
      }
    }
    tableEl.setAttribute('role', 'group');
    tableEl.setAttribute('aria-label', t(c.tableLabel));
    renderHead();
    renderTools();
    syncUI();
  }

  /* ---------------- désordre : éparpiller ---------------- */
  function tableSize() {
    const W = tableEl.clientWidth;
    const vh = window.innerHeight;
    const n = visible().length;
    // sur petit écran la table reste plus basse que la fenêtre : on peut toujours faire défiler la page
    let H = W < 700 ? clamp(vh * 0.68, 400, 600) : n > 40 ? clamp(vh * 1.04, 640, 1080) : clamp(vh * 0.84, 520, 900);
    // au doigt, un tirage touché ne fait pas défiler la page : la table laisse toujours une marge pour en sortir
    if (matchMedia('(pointer: coarse)').matches) H = Math.min(H, Math.max(280, vh * 0.72));
    return { W, H: Math.round(H) };
  }
  function layoutPile({ animate = false } = {}) {
    const { W, H } = tableSize();
    lastW = W;
    tableEl.style.setProperty('--table-h', `${H}px`);
    const vis = visible();
    const n = vis.length;
    if (!n) return;
    const rand = rng(seed);
    const innerH = H - 4;
    const onlyArt = vis.every((i) => i.kind === 'work');
    const base = Math.sqrt((W * innerH) / n);
    const few = n <= 14;
    const wProj = clamp(base * (few ? 0.9 : 1.02), 112, few ? 300 : 250);
    const wArt = onlyArt ? clamp(base * 0.9, 84, 200) : clamp(base * 0.74, 72, 150);
    const cols = Math.max(1, Math.round(Math.sqrt((n * W) / innerH)));
    const rows = Math.ceil(n / cols);
    const cells = Array.from({ length: cols * rows }, (_, k) => [rand(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    vis.forEach((it, k) => {
      const w = Math.round(it.kind === 'project' ? wProj : wArt);
      it.el.style.setProperty('--w', `${w}px`);
      it.el.classList.toggle('is-small', w < 124);
      const h = w / it.ar + (w < 124 ? 30 : 46);
      const cell = cells[k];
      const jit = few ? 0.4 : 0.85;
      const cx = ((cell % cols) + 0.5 + (rand() - 0.5) * jit) * (W / cols);
      const cy = (Math.floor(cell / cols) + 0.5 + (rand() - 0.5) * jit) * (innerH / rows);
      const x = clamp(cx - w / 2, 8, Math.max(8, W - w - 8));
      const y = clamp(cy - h / 2, 8, Math.max(8, innerH - h - 10));
      const r = (rand() * 2 - 1) * 11;
      // les projets reposent sur le dessus de la pile
      it.el.style.zIndex = String((it.kind === 'project' ? n : 0) + 1 + Math.floor(rand() * n));
      if (animate && !reduced()) it.mover.moveTo(x, y, r, { delay: Math.min(280, k * 5) });
      else it.mover.place(x, y, r);
    });
    z = 2 * n + 10;
  }
  function clearPile() {
    tableEl.style.removeProperty('--table-h');
    for (const it of items) {
      it.mover.clear();
      it.el.style.zIndex = '';
      it.el.style.removeProperty('--w');
      it.el.classList.remove('is-small', 'is-dragging');
    }
  }

  /* ---------------- ordre <-> désordre (FLIP) ---------------- */
  function measure() {
    const m = new Map();
    for (const it of items) {
      if (!it.visible) continue;
      const el = it.el, w = el.offsetWidth, h = el.offsetHeight;
      if (mode === 'desordre') m.set(it.id, { cx: it.mover.x + w / 2, cy: it.mover.y + h / 2, w, r: it.mover.r });
      else m.set(it.id, { cx: el.offsetLeft + w / 2, cy: el.offsetTop + h / 2, w, r: 0 });
    }
    return m;
  }
  function keepInView() {
    const topH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top-h')) || 64;
    const sticky = getComputedStyle(toolsEl).position === 'sticky';
    const limit = topH + (sticky ? toolsEl.offsetHeight : 0) + 10;
    const top = tableEl.getBoundingClientRect().top;
    if (top < limit) window.scrollTo({ top: window.scrollY + top - limit, behavior: 'instant' });
  }
  function setMode(next, { animate = true } = {}) {
    if (next === mode || !['ordre', 'desordre'].includes(next)) return;
    const fly = animate && !reduced();
    const first = fly ? measure() : null;
    for (const it of items) { it.mover.stop(); it.el.getAnimations().forEach((a) => a.cancel()); it.el.classList.remove('pop-in'); }
    mode = next;
    syncUI();
    if (mode === 'desordre') layoutPile(); else clearPile();
    keepInView();
    if (fly) {
      const last = measure();
      let k = 0;
      for (const it of items) {
        const f = first.get(it.id), l = last.get(it.id);
        if (!f || !l) continue;
        const el = it.el;
        let from, to;
        if (mode === 'desordre') {
          const w1 = el.offsetWidth, h1 = el.offsetHeight;
          from = `translate3d(${(f.cx - w1 / 2).toFixed(1)}px, ${(f.cy - h1 / 2).toFixed(1)}px, 0) rotate(0deg) scale(${(f.w / w1).toFixed(4)})`;
          to = `${it.mover.transform} scale(1)`;
        } else {
          from = `translate3d(${(f.cx - l.cx).toFixed(1)}px, ${(f.cy - l.cy).toFixed(1)}px, 0) rotate(${f.r.toFixed(2)}deg) scale(${(f.w / l.w).toFixed(4)})`;
          to = 'translate3d(0px, 0px, 0) rotate(0deg) scale(1)';
        }
        el.animate([{ transform: from }, { transform: to }], { duration: 760, delay: Math.min(300, k * 4), easing: SPRING, fill: 'backwards' });
        k++;
      }
    }
    persist();
    announce(t(mode === 'ordre' ? c.tidied : c.messed));
  }

  function setFilter(next) {
    if (next === filter) return;
    filter = next;
    for (const it of items) {
      const was = it.visible;
      it.visible = filter === 'all' || it.discipline === filter;
      it.el.classList.toggle('is-out', !it.visible);
      it.el.inert = !it.visible;
      if (mode === 'ordre' && it.visible && !was && !reduced()) {
        it.el.classList.remove('pop-in');
        void it.el.offsetWidth;
        it.el.classList.add('pop-in');
      }
    }
    for (const g of groups) g.el.classList.toggle('is-out', !(filter === 'all' || g.discipline === filter));
    if (mode === 'desordre') { seed++; layoutPile({ animate: true }); }
    syncUI();
    keepInView();
    persist();
    announce(`${visible().length} ${t(c.shown)}`);
  }

  /* ---------------- événements ---------------- */
  section.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !section.contains(b)) return;
    if (b.dataset.act === 'mode') { chosen = true; setMode(b.dataset.mode); }
    else if (b.dataset.act === 'filter') setFilter(b.dataset.f);
    else if (b.dataset.act === 'shuffle') { seed++; layoutPile({ animate: true }); announce(t(c.shuffled)); }
  });
  tableEl.addEventListener('animationend', (e) => { if (e.animationName === 'pop') e.target.classList.remove('pop-in'); });
  // clavier : un tirage qui reçoit le focus passe sur le dessus ; les flèches le déplacent
  tableEl.addEventListener('focusin', (e) => {
    const a = e.target.closest('.print');
    if (a && mode === 'desordre') a.style.zIndex = String(++z);
  });
  tableEl.addEventListener('keydown', (e) => {
    if (mode !== 'desordre' || e.altKey || e.ctrlKey || e.metaKey) return;
    const a = e.target.closest('.print');
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!a || !d) return;
    e.preventDefault();
    const it = items.find((i) => i.el === a);
    const step = e.shiftKey ? 96 : 28;
    it.mover.nudge(d[0] * step, d[1] * step);
  });
  // la table suit la largeur de la fenêtre
  let rt = 0;
  new ResizeObserver(() => {
    if (mode !== 'desordre' || Math.abs(tableEl.clientWidth - lastW) < 2) return;
    clearTimeout(rt);
    rt = setTimeout(() => layoutPile(), 120);
  }).observe(tableEl);

  /* ---------------- départ ---------------- */
  for (const it of items) {
    it.visible = filter === 'all' || it.discipline === filter;
    it.el.classList.toggle('is-out', !it.visible);
    it.el.inert = !it.visible;
  }
  for (const g of groups) g.el.classList.toggle('is-out', !(filter === 'all' || g.discipline === filter));
  relabel();
  if (mode === 'desordre') layoutPile();

  return {
    relabel,
    setMode,
    /** Navigation au clavier détectée : sans choix explicite, on range (ordre de lecture = ordre visuel). */
    preferOrder() { if (!chosen && mode === 'desordre') setMode('ordre', { animate: false }); },
    setFilter,
    get mode() { return mode; },
    get filter() { return filter; },
    /** Élément (tirage) correspondant à une route, pour y ramener le focus. */
    printFor: (href) => items.find((i) => i.href === href)?.el ?? null,
  };
}
