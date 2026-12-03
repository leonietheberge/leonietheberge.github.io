/**
 * overlays.js — la fiche projet (une feuille qui glisse du bas) et la visionneuse.
 *
 *  - La feuille et la visionneuse d'œuvres sont pilotées par la route (#/projet/…, #/oeuvre/…),
 *    donc partageables, et le bouton Précédent du navigateur les referme.
 *  - La visionneuse des images d'un projet s'ouvre par-dessus la feuille, sans changer de route.
 *  - Pendant qu'un panneau est ouvert, le reste de la page est `inert` : le focus y reste.
 */
import { content, t, te, esc, ui, asset, imgTag, neighbour, coverOf, projectMeta, workLine, allWorks, disciplineLabel, otherLang } from '../../shared/js/lt.js';
import { c } from './copy.js';
import { D } from './doodles.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad2 = (n) => String(n).padStart(2, '0');

/** Toutes les œuvres, à plat, avec leur route. */
export const works = allWorks().map((w) => {
  const k = w.series.works.findIndex((x) => x.src === w.src) + 1;
  return { ...w, k, href: `#/oeuvre/${w.series.slug}/${k}` };
});

export function createOverlays({ go, closeRoute }) {
  const root = document.createElement('div');
  root.className = 'overlays';
  root.innerHTML = `
    <div class="sheet-wrap" hidden>
      <div class="sheet-backdrop" data-act="close-sheet"></div>
      <article class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1"></article>
    </div>
    <div class="lightbox" role="dialog" aria-modal="true" tabindex="-1" hidden></div>`;
  document.body.append(root);
  const wrap = root.querySelector('.sheet-wrap');
  const sheetEl = root.querySelector('.sheet');
  const lbEl = root.querySelector('.lightbox');
  const background = () => document.querySelectorAll('.top, main, .foot');

  let project = null; // projet affiché dans la feuille
  let lb = null; // { kind: 'art' | 'project', items, index, opener, project? }
  let sheetTimer = 0, lbTimer = 0;

  function sync() {
    const any = !!project || !!lb;
    const html = document.documentElement;
    if (any && !html.classList.contains('is-locked')) html.style.setProperty('--sbw', `${Math.max(0, window.innerWidth - html.clientWidth)}px`);
    html.classList.toggle('is-locked', any);
    for (const el of background()) el.inert = any;
    wrap.inert = !!lb;
  }

  /* ============================ feuille projet ============================ */
  function sheetHTML(p) {
    const meta = projectMeta(p);
    const client = meta.find((m) => m.key === 'client' || m.key === 'partner');
    const title = t(p.title);
    const n = p.images.length;
    const prev = neighbour(p.slug, -1), next = neighbour(p.slug, 1);
    const paras = p.description ?? [];
    const prose = `${paras.map((d, i) => `<p${i === 0 ? ' class="first"' : ''}>${te(d)}</p>`).join('')}${p.objectives ? `<h3>${D.sparkle()}${te(ui.objectives)}</h3><p>${te(p.objectives)}</p>` : ''}`;
    const shot = (im, i) => {
      const ar = im.w / im.h;
      const cap = t(im.caption);
      return `<figure class="shot" style="--ar:${ar.toFixed(4)}">
        <button type="button" class="shot-btn" data-act="zoom" data-i="${i}" aria-label="${te(c.enlarge)} ${i + 1}">${imgTag(im, { sizes: `min(84vw, ${Math.round(58 * ar)}vh)`, eager: i < 2, alt: cap || `${title} — ${t(c.image).toLowerCase()} ${i + 1}` })}</button>
        <figcaption><span class="num">${pad2(i + 1)}</span>${cap ? `<span>${esc(cap)}</span>` : ''}</figcaption>
      </figure>`;
    };
    const navCard = (q, label, icon) => `
      <a href="#/projet/${q.slug}" data-replace>
        ${imgTag(coverOf(q), { sizes: '110px' })}
        <span><small>${icon}${esc(label)}</small><b>${te(q.title)}</b></span>
      </a>`;
    return `
      <div class="sheet-top">
        <span class="tag">${esc(disciplineLabel(p.discipline, true))}</span>
        <span class="tag tag--ghost">${esc(p.year)}</span>
        <button type="button" class="pill pill--ink sheet-lang" data-act="lang" lang="${otherLang()}" aria-label="${te(ui.switchLang)}">${otherLang().toUpperCase()}</button>
        <button type="button" class="pill sheet-close" data-act="close-sheet">${te(ui.close)}${D.close()}</button>
      </div>
      <div class="sheet-content">
        <header class="sheet-head">
          <h2 class="sheet-title" id="sheet-title">${esc(title)}</h2>
          ${client ? `<p class="sheet-client">${esc(client.value)}</p>` : ''}
        </header>
        <div class="strip-wrap">
          <div class="rail"></div>
          <div class="strip" tabindex="0" role="group" aria-label="${te(c.gallery)}">${p.images.map(shot).join('')}</div>
          <div class="strip-nav">
            <button type="button" class="pill strip-btn" data-act="strip" data-dir="-1" aria-label="${te(c.prevImage)}">${D.arrow('flip')}</button>
            <button type="button" class="pill strip-btn" data-act="strip" data-dir="1" aria-label="${te(c.nextImage)}">${D.arrow()}</button>
            <span class="count">${n} ${n > 1 ? 'images' : 'image'}</span>
            <span class="hint">${te(c.dragHint)}</span>
          </div>
        </div>
        <div class="sheet-body${prose ? '' : ' is-solo'}">
          <dl class="meta">${meta.map((m) => `<div${m.key === 'distinction' ? ' class="is-award"' : ''}><dt>${esc(m.label)}</dt><dd>${esc(m.value)}</dd></div>`).join('')}</dl>
          ${prose ? `<div class="prose">${prose}</div>` : ''}
        </div>
        <nav class="sheet-nav" aria-label="${te(ui.projects)}">
          ${navCard(prev, t(c.prevProject), D.arrow('flip'))}
          ${navCard(next, t(c.nextProject), D.arrow())}
        </nav>
      </div>`;
  }
  function syncStripNav() {
    const strip = sheetEl.querySelector('.strip');
    if (!strip) return;
    const scrollable = strip.scrollWidth > strip.clientWidth + 4;
    for (const b of sheetEl.querySelectorAll('.strip-btn')) b.hidden = !scrollable;
    sheetEl.querySelector('.strip-nav .hint').hidden = !scrollable;
    strip.style.cursor = scrollable ? '' : 'default';
  }
  function renderSheet() {
    sheetEl.className = `sheet sheet--${project.discipline}`;
    sheetEl.innerHTML = sheetHTML(project);
    if (!wrap.hidden) syncStripNav();
  }
  function showProject(p) {
    const fresh = !project;
    clearTimeout(sheetTimer);
    project = p;
    renderSheet();
    sheetEl.scrollTop = 0;
    if (fresh) {
      wrap.hidden = false;
      syncStripNav();
      void wrap.offsetWidth; // la transition part de l'état fermé
      wrap.classList.add('is-open');
    }
    sync();
    sheetEl.querySelector('.sheet-close').focus({ preventScroll: true });
  }
  function hideProject() {
    if (!project) return;
    project = null;
    wrap.classList.remove('is-open');
    sync();
    clearTimeout(sheetTimer);
    sheetTimer = setTimeout(() => { wrap.hidden = true; sheetEl.innerHTML = ''; }, reduced() ? 0 : 560);
  }
  function stripStep(dir) {
    const strip = sheetEl.querySelector('.strip');
    const padL = parseFloat(getComputedStyle(strip).paddingLeft) || 0;
    const lefts = [...strip.querySelectorAll('.shot')].map((s) => s.offsetLeft - padL);
    const x = strip.scrollLeft;
    const target = dir > 0 ? lefts.find((l) => l > x + 8) ?? strip.scrollWidth : [...lefts].reverse().find((l) => l < x - 8) ?? 0;
    strip.scrollTo({ left: target, behavior: reduced() ? 'auto' : 'smooth' });
  }
  // glisser la cimaise à la souris (au doigt, le défilement natif suffit)
  let grab = null, swallowClick = false;
  sheetEl.addEventListener('pointerdown', (e) => {
    const strip = e.target.closest('.strip');
    if (!strip || e.pointerType !== 'mouse' || e.button !== 0) return;
    grab = { strip, id: e.pointerId, x: e.clientX, left: strip.scrollLeft, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const dx = e.clientX - grab.x;
    if (!grab.moved) {
      if (Math.abs(dx) < 6) return;
      grab.moved = true;
      grab.strip.classList.add('is-grabbing');
    }
    grab.strip.scrollLeft = grab.left - dx;
  });
  const endGrab = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab;
    grab = null;
    if (!g.moved) return;
    g.strip.classList.remove('is-grabbing');
    swallowClick = true;
    setTimeout(() => { swallowClick = false; }, 60);
  };
  window.addEventListener('pointerup', endGrab);
  window.addEventListener('pointercancel', endGrab);
  sheetEl.addEventListener('click', (e) => {
    if (swallowClick) { swallowClick = false; e.preventDefault(); e.stopPropagation(); }
  }, true);
  sheetEl.addEventListener('dragstart', (e) => e.preventDefault());
  window.addEventListener('resize', syncStripNav);

  /* ============================== visionneuse ============================== */
  function lightboxHTML() {
    const { kind, items, index } = lb;
    const it = items[index];
    let top, title, line, count, alt;
    if (kind === 'art') {
      title = it.title;
      line = workLine(it);
      count = `${t(it.series.title)} · ${it.k} / ${it.series.works.length}`;
      alt = [title, line].filter(Boolean).join(' — ');
      top = `<div class="lb-series" role="group" aria-label="${te(c.series)}">${content.art.series.map((s) => `<button type="button" class="pill" data-act="lb-series" data-s="${s.slug}" aria-current="${s === it.series}">${te(s.title)}</button>`).join('')}</div>`;
    } else {
      const pt = t(lb.project.title);
      title = '';
      line = t(it.caption);
      count = `${index + 1} / ${items.length}`;
      alt = line || `${pt} — ${t(c.image).toLowerCase()} ${index + 1}`;
      top = `<span class="tag">${esc(pt)}</span>`;
    }
    const many = items.length > 1;
    const ph = it.thumb !== it.src ? ` style="background-image:url('${asset(it.thumb)}')"` : '';
    return `
      <div class="lb-top">${top}<button type="button" class="pill lb-close" data-act="lb-close">${te(ui.close)}${D.close()}</button></div>
      <figure class="lb-fig">
        <img src="${asset(it.src)}" width="${it.w}" height="${it.h}" alt="${esc(alt)}" decoding="async"${ph}>
        <figcaption>${title ? `<b>${esc(title)}</b>` : ''}${line ? `<span>${esc(line)}</span>` : ''}<span class="count">${esc(count)}</span></figcaption>
        ${many ? `<button type="button" class="lb-arrow lb-prev" data-act="lb-step" data-dir="-1" aria-label="${te(kind === 'art' ? ui.prev : c.prevImage)}">${D.arrow()}</button>
        <button type="button" class="lb-arrow lb-next" data-act="lb-step" data-dir="1" aria-label="${te(kind === 'art' ? ui.next : c.nextImage)}">${D.arrow()}</button>` : ''}
      </figure>`;
  }
  function renderLightbox() {
    // on garde le focus sur la commande utilisée (flèche, série…)
    const a = lbEl.contains(document.activeElement) ? document.activeElement : null;
    const key = a ? (a.dataset.act === 'lb-step' ? `[data-act="lb-step"][data-dir="${a.dataset.dir}"]` : a.dataset.act === 'lb-series' ? `[data-act="lb-series"][data-s="${a.dataset.s}"]` : '.lb-close') : null;
    lbEl.innerHTML = lightboxHTML();
    lbEl.setAttribute('aria-label', t(c.viewer));
    (key && lbEl.querySelector(key))?.focus({ preventScroll: true });
    lbEl.querySelector('.lb-series [aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    // les voisines se chargent d'avance
    const n = lb.items.length;
    for (const d of [1, -1]) { const im = lb.items[(lb.index + d + n) % n]; if (n > 1 && im) new Image().src = asset(im.src); }
  }
  function openLightbox(state) {
    const fresh = !lb;
    clearTimeout(lbTimer);
    lb = { ...state, opener: fresh ? document.activeElement : lb.opener };
    if (fresh) lbEl.hidden = false; // affiché avant le rendu : la série active peut défiler en vue
    renderLightbox();
    if (fresh) {
      void lbEl.offsetWidth;
      lbEl.classList.add('is-open');
    }
    sync();
    if (fresh) lbEl.querySelector('.lb-close').focus({ preventScroll: true });
  }
  function hideLightbox({ restore = false } = {}) {
    if (!lb) return;
    const was = lb;
    lb = null;
    lbEl.classList.remove('is-open');
    sync();
    clearTimeout(lbTimer);
    lbTimer = setTimeout(() => { lbEl.hidden = true; lbEl.innerHTML = ''; }, reduced() ? 0 : 320);
    if (restore && was.kind === 'project') {
      const btn = sheetEl.querySelectorAll('.shot-btn')[was.index];
      (btn ?? sheetEl.querySelector('.sheet-close'))?.focus({ preventScroll: true });
      btn?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'auto' });
    }
  }
  const showWork = (index) => openLightbox({ kind: 'art', items: works, index });
  function stepLightbox(dir) {
    if (!lb || lb.items.length < 2) return;
    const n = lb.items.length;
    const i = (lb.index + dir + n) % n;
    if (lb.kind === 'art') go(works[i].href, { replace: true });
    else { lb.index = i; renderLightbox(); }
  }
  const requestCloseLightbox = () => { if (lb?.kind === 'art') closeRoute(); else hideLightbox({ restore: true }); };

  // balayage horizontal (tactile)
  let swipe = null;
  lbEl.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && e.isPrimary) swipe = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  lbEl.addEventListener('pointerup', (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) stepLightbox(dx < 0 ? 1 : -1);
  });
  lbEl.addEventListener('pointercancel', () => { swipe = null; });

  /* ============================== événements ============================== */
  root.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-replace]');
    if (link) { e.preventDefault(); go(link.getAttribute('href'), { replace: true }); return; }
    if (lb && e.target.classList.contains('lb-fig')) { requestCloseLightbox(); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    switch (b.dataset.act) {
      case 'close-sheet': closeRoute(); break;
      case 'strip': stripStep(Number(b.dataset.dir)); break;
      case 'zoom': openLightbox({ kind: 'project', items: project.images, index: Number(b.dataset.i), project }); break;
      case 'lb-close': requestCloseLightbox(); break;
      case 'lb-step': stepLightbox(Number(b.dataset.dir)); break;
      case 'lb-series': { const i = works.findIndex((w) => w.series.slug === b.dataset.s); if (i >= 0) go(works[i].href, { replace: true }); break; }
      default:
    }
  });

  return {
    showProject,
    showWork,
    /** Ferme tout (changement de route). */
    closeAll() { hideLightbox(); hideProject(); },
    hideLightbox,
    isOpen: () => !!project || !!lb,
    /** Reconstruit les panneaux ouverts (changement de langue), sans perdre sa place. */
    rerender() {
      if (project) {
        const y = sheetEl.scrollTop, x = sheetEl.querySelector('.strip')?.scrollLeft ?? 0;
        const hadFocus = sheetEl.contains(document.activeElement);
        const onLang = hadFocus && document.activeElement.dataset.act === 'lang';
        renderSheet();
        sheetEl.scrollTop = y;
        const strip = sheetEl.querySelector('.strip');
        if (strip) strip.scrollLeft = x;
        if (hadFocus) sheetEl.querySelector(onLang ? '.sheet-lang' : '.sheet-close').focus({ preventScroll: true });
      }
      if (lb) renderLightbox();
    },
    /** Clavier : retourne true si la touche a été prise en charge. */
    handleKey(e) {
      if (!project && !lb) return false;
      if (e.key === 'Escape') { if (lb) requestCloseLightbox(); else closeRoute(); return true; }
      if (lb && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { stepLightbox(e.key === 'ArrowRight' ? 1 : -1); return true; }
      return false;
    },
  };
}
