/**
 * ui.js — tout ce qui est HTML par-dessus la scène : salles, repères numérotés
 * (comme sur une élévation annotée), plan de salle, cartel, index et visionneuse.
 * Fonctionne aussi sans WebGL (l'index et les cartels restent accessibles).
 */
import * as THREE from 'three';
import {
  content, t, te, esc, ui as L, getLang, otherLang, toggleLang, asset, imgTag, projectMeta, workLine, yearsLabel,
  mailto, projectsOf, projectBySlug, disciplineLabel, coverOf,
} from '../../shared/js/lt.js';

const $ = (s, el = document) => el.querySelector(s);
const TXT = {
  index: { fr: 'Index', en: 'Index' },
  rooms: { fr: 'Salles', en: 'Rooms' },
  hint: { fr: 'Défiler pour visiter · choisir un cadre pour s’en approcher', en: 'Scroll to visit · pick a frame to step closer' },
  plan: { fr: 'Plan de salle', en: 'Floor plan' },
  works: { fr: 'œuvres', en: 'works' },
  seeProject: { fr: 'Voir le projet', en: 'View project' },
  enlarge: { fr: 'Agrandir', en: 'Enlarge' },
  indexTitle: { fr: 'Index de l’exposition', en: 'Exhibition index' },
  noWebgl: { fr: 'La visite en 3D n’est pas disponible sur cet appareil. Tout le contenu reste accessible dans l’index.', en: 'The 3D visit is not available on this device. All content remains accessible in the index.' },
  texts: { fr: 'Textes', en: 'Texts' },
  visit: { fr: 'Visite', en: 'Visit' },
  bio: { fr: 'Biographie', en: 'Biography' },
  presentation: { fr: 'Présentation', en: 'Introduction' },
  location: { fr: 'Lieu', en: 'Location' },
  entrance: { fr: 'Seuil', en: 'Entry' },
};
const ARROW = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
const CROSS = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
const quote = (v) => `${t({ fr: '« ', en: '“' })}${te(v)}${t({ fr: ' »', en: '”' })}`;

/** Catalogue de secours (sans scène 3D) : mêmes identifiants que world.js. */
function fallbackStations() {
  const out = [];
  const about = content.about;
  const push = (o) => { o.index = out.length; o.no = String(out.length + 1).padStart(2, '0'); out.push(o); return o; };
  const room = (key, label) => ({ key, label, stations: [] });
  const rooms = [room('seuil', TXT.entrance), room('expositions', L.expositions), room('produits', L.produits), room('art', L.art), room('a-propos', L.about)];
  const add = (r, o) => { o.room = r; r.stations.push(push(o)); };
  add(rooms[0], { id: 'seuil', kind: 'text', title: () => t({ fr: 'Énoncé', en: 'Statement' }), sub: () => 'Design' });
  for (const [i, d] of ['expositions', 'produits'].entries()) for (const p of projectsOf(d)) add(rooms[i + 1], { id: `projet/${p.slug}`, kind: 'project', project: p, title: () => t(p.title), sub: () => [t(p.client), p.year].filter(Boolean).join(', ') });
  const A = content.art;
  add(rooms[3], { id: 'demarche', kind: 'text', title: () => t(A.statement.title), sub: () => t(TXT.texts) });
  for (const s of A.series) add(rooms[3], { id: `art/${s.slug}`, kind: 'series', series: s, title: () => t(s.title), sub: () => `${s.works.length} ${t(TXT.works)}` });
  add(rooms[3], { id: 'manifeste', kind: 'text', title: () => t(A.manifesto.title), sub: () => t(A.manifesto.subtitle) });
  add(rooms[4], { id: 'a-propos', kind: 'text', title: () => t(TXT.bio), sub: () => about.name });
  add(rooms[4], { id: 'cv', kind: 'text', title: () => 'CV', sub: () => '' });
  add(rooms[4], { id: 'contact', kind: 'text', title: () => t(L.contact), sub: () => about.email });
  rooms.forEach((r, i) => { r.index = i; });
  return { stations: out, rooms };
}

export function createUI({ world, view, onOpen, onClose, onRoom, onStep }) {
  const { stations, rooms } = world ?? fallbackStations();
  const about = content.about;
  const el = {
    nav: $('#rooms'), lang: $('#btn-lang'), indexBtn: $('#btn-index'), intro: $('#intro'), where: $('#where'), tags: $('#tags'),
    plan: $('#plan'), cartel: $('#cartel'), cartelBody: $('#cartel-body'), cartelNo: $('#cartel-no'), index: $('#index'), indexBody: $('#index-body'),
    lightbox: $('#lightbox'), mark: $('#mark'),
  };
  let current = null;      // élément dont le cartel est ouvert
  let roomNow = null;
  let lastFocusEl = null;
  let gallery = [];        // images de la visionneuse
  let lbIndex = 0;

  /* ------------------------------ repères ------------------------------ */
  const tagEls = new Map();
  for (const st of stations) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tag'; b.hidden = true; b.dataset.id = st.id;
    b.addEventListener('click', () => onOpen(st));
    el.tags.appendChild(b);
    tagEls.set(st, b);
  }
  function renderTags() {
    for (const [st, b] of tagEls) {
      const sub = st.sub();
      b.innerHTML = `<span class="tag-no">${st.no}</span><span class="tag-tx"><b>${esc(st.title())}</b>${sub ? `<i>${esc(sub)}</i>` : ''}</span>`;
      b.setAttribute('aria-label', `${st.no} — ${st.title()}${sub ? `, ${sub}` : ''}`);
    }
  }

  /* ------------------------------ navigation des salles ------------------------------ */
  function renderNav() {
    el.nav.innerHTML = rooms.filter((r) => r.index > 0).map((r) => `<a href="#/salle/${r.key}" data-room="${r.key}"><span class="n">${String(r.index).padStart(2, '0')}</span>${te(r.label)}</a>`).join('')
      + `<a href="#/contact" data-room="contact"><span class="n">${String(rooms.length).padStart(2, '0')}</span>${te(L.contact)}</a>`;
    el.lang.textContent = otherLang().toUpperCase();
    el.lang.setAttribute('aria-label', t(L.switchLang));
    el.lang.lang = otherLang();
    el.indexBtn.textContent = t(TXT.index);
    el.mark.setAttribute('aria-label', `${about.name} — ${t(TXT.entrance)}`);
    el.intro.innerHTML = `<p class="lead">${te(about.presentation[0])}</p><p class="hint"><span class="hint-line" aria-hidden="true"></span>${te(TXT.hint)}</p>`;
    document.title = `${about.name} — ${about.roles.map((r) => t(r)).join(', ')}`;
    roomNow = null;
  }
  el.nav.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-room]');
    if (!a) return;
    const room = rooms.find((r) => r.key === a.dataset.room);
    if (room && world) { e.preventDefault(); history.replaceState(null, '', location.pathname + location.search); onRoom(room); }
  });
  el.mark.addEventListener('click', (e) => { if (world) { e.preventDefault(); history.replaceState(null, '', location.pathname + location.search); onRoom(rooms[0]); } });
  el.lang.addEventListener('click', toggleLang);
  el.indexBtn.addEventListener('click', () => (el.index.hidden ? openIndex() : closeIndex()));

  /* ------------------------------ plan de salle ------------------------------ */
  let planCam = null, planW = 0, planX0 = 0;
  function renderPlan() {
    if (!world) { el.plan.hidden = true; return; }
    const D = { DEPTH: 9, PATH_Z: 4.4, ARCH_W: 2.9 };
    const x0 = -6.5, x1 = world.X_END + 0.6, z1 = D.DEPTH + 1.4;
    planX0 = x0; planW = x1 - x0;
    const az0 = D.PATH_Z - D.ARCH_W / 2, az1 = D.PATH_Z + D.ARCH_W / 2;
    let g = `<line class="pw bold" x1="-6" y1="0" x2="${world.X_END}" y2="0"/><line class="pw" x1="-6" y1="0" x2="-6" y2="${D.DEPTH}"/><line class="pw" x1="${world.X_END}" y1="0" x2="${world.X_END}" y2="${D.DEPTH + 1}"/>`;
    for (const r of rooms.slice(0, -1)) g += `<line class="pw" x1="${r.x1}" y1="0" x2="${r.x1}" y2="${az0}"/><line class="pw" x1="${r.x1}" y1="${az1}" x2="${r.x1}" y2="${D.DEPTH}"/>`;
    for (const f of world.frames) g += `<line class="pf" x1="${(f.cx - f.ow / 2).toFixed(2)}" y1="0.75" x2="${(f.cx + f.ow / 2).toFixed(2)}" y2="0.75"/>`;
    g += `<line class="pp" x1="${world.path.x0}" y1="${D.PATH_Z}" x2="${world.path.x1}" y2="${D.PATH_Z}"/>`;
    g += `<g id="plan-cam"><path class="pc-cone" d="M0 0 L7 -4.6 L7 4.6 Z"/><circle class="pc-dot" r="1.1"/></g>`;
    const labels = rooms.map((r) => `<button type="button" class="plan-room" data-room="${r.key}" style="left:${(((r.x0 - x0) / planW) * 100).toFixed(2)}%;width:${(((r.x1 - r.x0) / planW) * 100).toFixed(2)}%"><span>${r.index ? String(r.index).padStart(2, '0') : ''} ${te(r.index ? r.label : TXT.entrance)}</span></button>`).join('');
    el.plan.innerHTML = `<div class="plan-in"><svg viewBox="${x0} -1 ${planW} ${z1 + 1}" preserveAspectRatio="none" aria-hidden="true">${g}</svg>${labels}</div>`;
    el.plan.setAttribute('aria-label', t(TXT.plan));
    planCam = $('#plan-cam', el.plan);
  }
  el.plan.addEventListener('click', (e) => {
    const b = e.target.closest('.plan-room');
    if (b) onRoom(rooms.find((r) => r.key === b.dataset.room));
  });

  /* ------------------------------ cartels ------------------------------ */
  const figure = (im, alt, i, caption) => `<figure><button type="button" class="zoom" data-i="${i}" aria-label="${esc(t(TXT.enlarge))} — ${esc(alt)}">${imgTag(im, { sizes: '(min-width: 760px) 430px, 92vw', alt })}</button>${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
  const rows = (items) => `<dl class="meta">${items.map(([k, v]) => `<div class="row"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

  function cartelHTML(st) {
    gallery = [];
    if (st.kind === 'project') {
      const p = st.project;
      gallery = p.images.map((im) => ({ im, caption: [t(p.title), t(im.caption)].filter(Boolean).join(' — ') }));
      const desc = (p.description ?? []).map((d) => `<p>${te(d)}</p>`).join('');
      return `<p class="eyebrow">${esc(disciplineLabel(p.discipline, true))}${p.year ? ` · ${esc(p.year)}` : ''}</p>
        <h2 id="cartel-title">${te(p.title)}</h2>
        ${rows(projectMeta(p).map((r) => [esc(r.label), esc(r.value)]))}
        ${desc ? `<div class="text">${desc}</div>` : ''}
        ${p.objectives ? `<div class="text"><h3>${te(L.objectives)}</h3><p>${te(p.objectives)}</p></div>` : ''}
        <div class="gallery">${p.images.map((im, i) => figure(im, gallery[i].caption, i, te(im.caption))).join('')}</div>`;
    }
    if (st.kind === 'series') {
      const s = st.series;
      gallery = s.works.map((w) => ({ im: w, caption: `${w.title} — ${workLine(w)}` }));
      return `<p class="eyebrow">${te(L.art)} · ${s.works.length} ${te(TXT.works)}</p>
        <h2 id="cartel-title">${te(s.title)}</h2>
        <div class="gallery works">${s.works.map((w, i) => figure(w, w.title, i, `<b>${esc(w.title)}</b><span>${esc(workLine(w))}</span>`)).join('')}</div>`;
    }
    const A = content.art, cv = content.cv;
    switch (st.id) {
      case 'seuil':
        return `<p class="eyebrow">${about.roles.map((r) => te(r)).join(' · ')}</p><h2 id="cartel-title">${esc(about.name)}</h2>
          <div class="text">${about.presentation.map((p) => `<p>${te(p)}</p>`).join('')}</div>
          <blockquote>${quote(about.statement)}</blockquote>
          <p class="more"><a href="#/salle/expositions">${te(TXT.visit)} ${ARROW}</a></p>`;
      case 'demarche':
        return `<p class="eyebrow">${te(L.art)}</p><h2 id="cartel-title">${te(A.statement.title)}</h2>
          <blockquote>${quote(A.statement.quote)}</blockquote><div class="text">${A.statement.paragraphs.map((p) => `<p>${te(p)}</p>`).join('')}</div>`;
      case 'manifeste':
        return `<p class="eyebrow">${te(A.manifesto.subtitle)}</p><h2 id="cartel-title">${te(A.manifesto.title)}</h2>
          <div class="text">${A.manifesto.paragraphs.map((p) => `<p>${te(p)}</p>`).join('')}</div><p class="sign">${A.manifesto.signatories.map(esc).join(' · ')}</p>`;
      case 'a-propos': {
        const P = about.portrait.main;
        if (P) gallery = [{ im: P, caption: about.name }];
        return `<p class="eyebrow">${te(L.about)}</p><h2 id="cartel-title">${esc(about.name)}</h2>
          ${P ? `<div class="gallery portrait">${figure(P, `${about.name} — portrait`, 0)}</div>` : ''}
          <div class="text">${about.bio.map((p) => `<p>${te(p)}</p>`).join('')}</div>
          <blockquote>${quote(about.statement)}</blockquote>
          <p class="more"><a href="#/cv">CV ${ARROW}</a></p>`;
      }
      case 'cv': {
        const sec = (key) => `<h3>${te(L[key])}</h3>${rows(cv[key].map((it) => [
          esc(yearsLabel(it.years) || '—'),
          `<b>${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">${te(it.title)}</a>` : te(it.title)}</b>${it.org ? `<span>${te(it.org)}</span>` : ''}${it.note ? `<span class="note">${te(it.note)}</span>` : ''}${(it.projects ?? []).map((slug) => { const p = projectBySlug(slug); return p ? `<a class="proj" href="#/projet/${slug}">${te(TXT.seeProject)} — ${te(p.title)} ${ARROW}</a>` : ''; }).join('')}`,
        ]))}`;
        return `<p class="eyebrow">${esc(about.name)}</p><h2 id="cartel-title">CV</h2>
          <div class="cv">${['practice', 'education', 'awards', 'exhibitions'].map(sec).join('')}</div>
          <p class="more"><a href="${asset(cv.pdf)}" target="_blank" rel="noopener">${te(L.cvPdf)} — ${te(cv.pdfDate)} ${ARROW}</a></p>`;
      }
      case 'contact':
        return `<p class="eyebrow">${te(about.location)} · ${te(about.coords)}</p><h2 id="cartel-title">${te(L.contact)}</h2>
          <p class="big"><a href="${mailto()}">${esc(about.email)}</a></p>
          ${rows([
            [te(L.email), `<a href="${mailto()}">${esc(about.email)}</a>`],
            ['LinkedIn', `<a href="${esc(about.links.linkedin)}" target="_blank" rel="noopener">Léonie Théberge ${ARROW}</a>`],
            ['Facebook', `<a href="${esc(about.links.facebook)}" target="_blank" rel="noopener">Théberge Art ${ARROW}</a>`],
            [te(TXT.location), `${te(about.location)}<span>${te(about.coords)}</span>`],
          ])}`;
      default: return '';
    }
  }

  function openCartel(st, { updateHash = true, keepScroll = false } = {}) {
    const wasOpen = !el.cartel.hidden;
    if (!wasOpen) lastFocusEl = document.activeElement;
    current = st;
    const top = el.cartelBody.scrollTop;
    el.cartelNo.textContent = `${st.no} / ${String(stations.length).padStart(2, '0')}`;
    el.cartelBody.innerHTML = cartelHTML(st);
    el.cartel.hidden = false;
    requestAnimationFrame(() => el.cartel.classList.add('is-open'));
    document.documentElement.classList.add('has-cartel');
    el.cartelBody.scrollTop = keepScroll ? top : 0;
    $('[data-act="prev"]', el.cartel).setAttribute('aria-label', t(L.prev));
    $('[data-act="next"]', el.cartel).setAttribute('aria-label', t(L.next));
    $('[data-act="close"]', el.cartel).setAttribute('aria-label', t(L.close));
    if (updateHash && location.hash !== `#/${st.id}`) location.hash = `#/${st.id}`;
    if (!keepScroll) el.cartelBody.focus({ preventScroll: true });
    if (world) closeIndex({ silent: true }); // sans WebGL, l'index reste la page de fond
  }
  function closeCartel({ updateHash = true } = {}) {
    if (el.cartel.hidden) return;
    const st = current;
    current = null;
    el.cartel.classList.remove('is-open');
    document.documentElement.classList.remove('has-cartel');
    setTimeout(() => { if (!current) el.cartel.hidden = true; }, 320);
    if (updateHash && location.hash.length > 2) history.replaceState(null, '', location.pathname + location.search);
    const back = (st && tagEls.get(st)) || lastFocusEl;
    if (back && !back.hidden && document.contains(back)) back.focus({ preventScroll: true });
  }
  el.cartel.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') onClose();
    else if (act === 'prev') (world ? onStep(-1) : stepFallback(-1));
    else if (act === 'next') (world ? onStep(1) : stepFallback(1));
    const z = e.target.closest('.zoom');
    if (z) openLightbox(Number(z.dataset.i));
  });
  function stepFallback(dir) { const i = current ? current.index : 0; onOpen(stations[(i + dir + stations.length) % stations.length]); }
  const cartelRect = () => (el.cartel.hidden ? null : { width: el.cartel.offsetWidth, height: el.cartel.offsetHeight });

  /* ------------------------------ index ------------------------------ */
  function renderIndex() {
    // l'énoncé du seuil est rangé avec « À propos » : une colonne par salle de contenu
    const cols = rooms.slice(1).map((r, i, all) => ({ r, list: i === all.length - 1 ? [...rooms[0].stations, ...r.stations] : r.stations }));
    const col = ({ r, list }) => `<section><h3><span class="n">${String(r.index).padStart(2, '0')}</span> ${te(r.label)}</h3><ul>${list.map((st) => `<li><a href="#/${st.id}"><span class="n">${st.no}</span><span class="tt">${esc(st.title())}</span><span class="sb">${esc(st.sub())}</span></a></li>`).join('')}</ul></section>`;
    el.indexBody.innerHTML = `<h2 id="index-title">${te(TXT.indexTitle)}</h2>${world ? '' : `<p class="warn">${te(TXT.noWebgl)}</p>`}<div class="cols">${cols.map(col).join('')}</div>`;
    $('[data-act="close-index"]', el.index).setAttribute('aria-label', t(L.close));
  }
  function openIndex() {
    renderIndex();
    el.index.hidden = false;
    document.documentElement.classList.add('has-index');
    el.indexBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => { el.index.classList.add('is-open'); $('a', el.indexBody)?.focus({ preventScroll: true }); });
  }
  function closeIndex({ silent = false } = {}) {
    if (el.index.hidden || !world) return false;
    el.index.classList.remove('is-open');
    document.documentElement.classList.remove('has-index');
    el.indexBtn.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!el.index.classList.contains('is-open')) el.index.hidden = true; }, 260);
    if (!silent) el.indexBtn.focus({ preventScroll: true });
    if (location.hash === '#/index') history.replaceState(null, '', location.pathname + location.search);
    return true;
  }
  el.index.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="close-index"]')) { closeIndex(); return; }
    const a = e.target.closest('a[href^="#/"]');
    if (a) {
      // même ancre que l'élément déjà ouvert : rouvrir quand même
      const st = stations.find((x) => `#/${x.id}` === a.getAttribute('href'));
      if (st && location.hash === a.getAttribute('href')) { e.preventDefault(); onOpen(st); }
      closeIndex({ silent: true });
    }
  });

  /* ------------------------------ visionneuse ------------------------------ */
  function openLightbox(i) {
    if (!gallery.length) return;
    lbIndex = (i + gallery.length) % gallery.length;
    const { im, caption } = gallery[lbIndex];
    el.lightbox.innerHTML = `<button type="button" class="lb-close" data-lb="close" aria-label="${esc(t(L.close))}">${CROSS}</button>
      ${gallery.length > 1 ? `<button type="button" class="lb-nav prev" data-lb="prev" aria-label="${esc(t(L.prev))}">${ARROW}</button><button type="button" class="lb-nav next" data-lb="next" aria-label="${esc(t(L.next))}">${ARROW}</button>` : ''}
      <figure><img src="${asset(im.src)}" width="${im.w}" height="${im.h}" alt="${esc(caption)}"><figcaption><span>${esc(caption)}</span><span>${lbIndex + 1} / ${gallery.length}</span></figcaption></figure>`;
    el.lightbox.hidden = false;
    $('.lb-close', el.lightbox).focus({ preventScroll: true });
  }
  function closeLightbox() {
    if (el.lightbox.hidden) return false;
    el.lightbox.hidden = true; el.lightbox.innerHTML = '';
    $(`.zoom[data-i="${lbIndex}"]`, el.cartelBody)?.focus({ preventScroll: true });
    return true;
  }
  el.lightbox.addEventListener('click', (e) => {
    const act = e.target.closest('[data-lb]')?.dataset.lb;
    if (act === 'prev') openLightbox(lbIndex - 1);
    else if (act === 'next') openLightbox(lbIndex + 1);
    else if (act === 'close' || e.target === el.lightbox || e.target.tagName === 'FIGURE') closeLightbox();
  });
  addEventListener('keydown', (e) => {
    if (el.lightbox.hidden) return;
    if (e.key === 'ArrowRight') { e.stopImmediatePropagation(); e.preventDefault(); openLightbox(lbIndex + 1); }
    if (e.key === 'ArrowLeft') { e.stopImmediatePropagation(); e.preventDefault(); openLightbox(lbIndex - 1); }
  }, true);

  /* ------------------------------ à chaque image rendue ------------------------------ */
  const anchor = new THREE.Vector3(), dir = new THREE.Vector3();
  function frame({ camera, s, focus, pos }) {
    const W = innerWidth, H = innerHeight;
    // salle courante
    const room = rooms.find((r) => pos.x < r.x1) ?? rooms[rooms.length - 1];
    const atEnd = s > world.path.length - 4;
    const key = atEnd ? 'contact' : room.key;
    if (`${key}/${room.key}` !== roomNow) {
      roomNow = `${key}/${room.key}`;
      const label = atEnd ? t(L.contact) : room.index ? t(room.label) : about.name;
      const n = atEnd ? rooms.length : room.index;
      el.where.innerHTML = `<span class="n">${String(n).padStart(2, '0')}</span><span class="nm">${esc(label)}</span>`;
      for (const a of el.nav.querySelectorAll('a')) a.toggleAttribute('aria-current', a.dataset.room === key);
      for (const b of el.plan.querySelectorAll('.plan-room')) b.classList.toggle('is-now', b.dataset.room === room.key);
    }
    el.intro.style.opacity = String(Math.max(0, 1 - s / 2.2));
    el.intro.style.visibility = s > 2.4 || focus ? 'hidden' : 'visible';

    // plan
    if (planCam) {
      camera.getWorldDirection(dir);
      planCam.setAttribute('transform', `translate(${pos.x.toFixed(2)} ${pos.z.toFixed(2)}) rotate(${(Math.atan2(dir.z, dir.x) * 180 / Math.PI).toFixed(1)})`);
    }

    // repères numérotés
    const range = view.portrait ? 9 : 11.5;
    for (const [st, b] of tagEls) {
      let show = !focus;
      if (show) {
        if (st.tagAt) anchor.copy(st.tagAt);
        else anchor.copy(st.center).addScaledVector(st.right, -st.w / 2).setY(st.center.y - st.h / 2 - 0.1);
        const d = Math.hypot(anchor.x - pos.x, anchor.z - pos.z);
        show = d < range;
        if (show) {
          dir.copy(anchor).project(camera);
          const x = (dir.x + 1) / 2 * W, y = (1 - dir.y) / 2 * H;
          show = dir.z < 1 && dir.z > -1 && x > -60 && x < W - 30 && y > 70 && y < H - 30;
          if (show) {
            b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            b.classList.toggle('is-far', d > (view.portrait ? 5.6 : 7.4));
          }
        }
      }
      if (b.hidden === show) b.hidden = !show;
    }
  }
  function setHover(st) {
    for (const [s2, b] of tagEls) b.classList.toggle('is-hover', s2 === st);
  }

  function render() { renderNav(); renderTags(); renderPlan(); if (!el.index.hidden) renderIndex(); }
  function escape() { return closeLightbox() || closeIndex(); }
  const stationById = (id) => stations.find((st) => st.id === id) ?? null;

  return { render, frame, openCartel, closeCartel, cartelRect, openIndex, closeIndex, escape, setHover, stationById, isOpen: () => current };
}
