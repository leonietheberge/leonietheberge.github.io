/**
 * Version A — minimaliste professionnel.
 * Petite application à routes « hash » (compatible GitHub Pages, sans étape de build) :
 *   #/                  accueil (déclaration + sélection)
 *   #/index[/discipline] index complet des projets
 *   #/projet/<slug>     fiche de projet
 *   #/art[/<série>]     pratique artistique
 *   #/a-propos          biographie, CV, contact   (#/contact = même page, section contact)
 * Tout le contenu vient de sites/shared/js/lt.js ; seule la microcopie du site est ici.
 */
import {
  content, t, te, esc, ui, projects, projectBySlug, featured, coverOf, neighbour, projectMeta,
  workLine, yearsLabel, imgTag, asset, mailto, onLang, toggleLang, getLang, otherLang,
  disciplineLabel, prefersReducedMotion,
} from '../../shared/js/lt.js';
import { openLightbox, setLightboxLabels } from './lightbox.js';

/* ------------------------------ microcopie ------------------------------ */
const plural = (n, fr, en) => ({ fr: `${n} ${fr}${n > 1 ? 's' : ''}`, en: `${n} ${en}${n > 1 ? 's' : ''}` });
const m = {
  skip: { fr: 'Aller au contenu', en: 'Skip to content' },
  home: { fr: 'Accueil', en: 'Home' },
  mainNav: { fr: 'Navigation principale', en: 'Main navigation' },
  view: { fr: 'Affichage des projets', en: 'Project view' },
  selection: { fr: 'Sélection', en: 'Selected' },
  index: { fr: 'Index', en: 'Index' },
  indexTitle: { fr: 'Index des projets', en: 'Project index' },
  filter: { fr: 'Filtrer par discipline', en: 'Filter by discipline' },
  colProject: { fr: 'Projet', en: 'Project' },
  colClient: { fr: 'Client / cadre', en: 'Client / context' },
  colDisc: { fr: 'Discipline', en: 'Discipline' },
  allProjects: { fr: 'Tous les projets', en: 'All projects' },
  prevProject: { fr: 'Projet précédent', en: 'Previous project' },
  nextProject: { fr: 'Projet suivant', en: 'Next project' },
  enlarge: { fr: 'Agrandir', en: 'Enlarge' },
  viewer: { fr: 'Visionneuse d’images', en: 'Image viewer' },
  readMore: { fr: 'Lire la suite', en: 'Read more' },
  readLess: { fr: 'Réduire', en: 'Show less' },
  series: { fr: 'Séries', en: 'Series' },
  portraitAlt: { fr: 'Portrait de Léonie Théberge', en: 'Portrait of Léonie Théberge' },
  notFound: { fr: 'Cette page est introuvable.', en: 'This page could not be found.' },
  backHome: { fr: 'Retour à l’accueil', en: 'Back to home' },
  footNav: { fr: 'Plan du site', en: 'Site map' },
};

/* ------------------------------ utilitaires ------------------------------ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lowerFirst = (s) => s.charAt(0).toLocaleLowerCase() + s.slice(1);
const pad2 = (n) => String(n).padStart(2, '0');
const ratio = (im) => im.w / im.h;
const hoverCapable = matchMedia('(hover: hover) and (pointer: fine)');

const ico = {
  ne: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12 12 4M5 4h7v7"/></svg>',
  right: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 8h11.5M9 3.5 13.5 8 9 12.5"/></svg>',
  left: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M14 8H2.5M7 3.5 2.5 8 7 12.5"/></svg>',
  down: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2v11.5M3.5 9 8 13.5 12.5 9"/></svg>',
};
const ext = (href, label) => `<a class="ext" href="${esc(href)}" target="_blank" rel="noopener"><span>${esc(label)}</span>${ico.ne}</a>`;

/** Image dans son cadre d'attente (évite tout saut de mise en page). */
const ph = (im, opts) => `<span class="ph">${imgTag(im, opts)}</span>`;

/** Figure agrandissable : numéro d'ordre + légende. */
function fig(im, { group, i, alt, caption = '', lbCaption = caption, sizes, cls = '', eager = false, numbered = true }) {
  const cap = numbered || caption
    ? `<figcaption>${numbered ? `<span class="n">${pad2(i + 1)}</span>` : ''}${caption ? `<span>${esc(caption)}</span>` : ''}</figcaption>`
    : '';
  return `<figure class="fig${cls ? ` ${cls}` : ''}" style="--r:${ratio(im).toFixed(4)};max-width:${Math.round(im.w * 1.2)}px">
    <a class="zoom ph" href="${asset(im.src)}" data-lb="${esc(group)}" data-i="${i}" data-w="${im.w}" data-h="${im.h}" data-cap="${esc(lbCaption)}" aria-label="${esc(`${t(m.enlarge)} — ${alt}`)}">${imgTag(im, { sizes, alt, eager })}</a>
    ${cap}
  </figure>`;
}

/* ------------------------------ vues ------------------------------ */
function switchNav(active, tail = '', top = false) {
  const link = (href, label, id) => `<a href="${href}"${active === id ? ' aria-current="page"' : ''}>${te(label)}</a>`;
  return `<div class="switch${top ? ' switch--top' : ''}">
    <nav class="switch-nav" aria-label="${te(m.view)}">${link('#/', m.selection, 'selection')}<span aria-hidden="true">/</span>${link('#/index', m.index, 'index')}</nav>
    ${tail}
  </div>`;
}

const SEL_SPANS = [8, 3, 4, 7, 6, 3, 5, 6];
function card(p, i) {
  const c = coverOf(p);
  const meta = [t(p.client) || t(p.context), p.year].filter(Boolean).join(' · ');
  const vw = Math.round((SEL_SPANS[i % 8] / 12) * 100);
  return `<a class="card" href="#/projet/${p.slug}">
    ${ph(c, { sizes: `(max-width: 640px) 100vw, (max-width: 960px) 60vw, ${vw}vw`, eager: i < 2 })}
    <span class="card-cap"><span class="card-title"><span>${te(p.title)}</span></span><span class="card-meta">${esc(meta)}</span></span>
  </a>`;
}

function viewHome() {
  const a = content.about;
  return {
    key: 'home', nav: null, title: null,
    html: `
      <h1 class="statement" tabindex="-1"><span class="name">${esc(a.name)}</span><span class="rest">, ${esc(lowerFirst(t(a.presentation[1])))}</span></h1>
      ${switchNav('selection')}
      <div class="sel">${featured().map(card).join('')}</div>
      <p class="more"><a class="arrow-link" href="#/index"><span>${te(m.allProjects)}</span>${ico.right}</a></p>`,
  };
}

function viewIndex(filter) {
  const list = projects.filter((p) => !filter || p.discipline === filter)
    .sort((a, b) => (b.yearSort ?? 0) - (a.yearSort ?? 0)); // tri stable : l'ordre éditorial départage les ex æquo
  const count = (d) => projects.filter((p) => !d || p.discipline === d).length;
  const f = (d, label) => `<a href="#/index${d ? `/${d}` : ''}"${filter === d ? ' aria-current="true"' : ''}>${te(label)}<sup>${count(d)}</sup></a>`;
  const filters = `<nav class="filters" aria-label="${te(m.filter)}">${f(null, ui.all)}${f('expositions', ui.expositions)}${f('produits', ui.produits)}</nav>`;
  const rows = list.map((p) => `<li><a class="row" href="#/projet/${p.slug}" data-slug="${p.slug}">
      <span class="c-year">${esc(p.year ?? '—')}</span>
      <span class="c-title">${te(p.title)}</span>
      <span class="c-client">${te(p.client) || te(p.context)}</span>
      <span class="c-disc">${esc(disciplineLabel(p.discipline, true))}</span>
    </a></li>`).join('');
  return {
    key: 'index', nav: 'index', soft: true, title: t(m.indexTitle),
    html: `
      <h1 class="vh" tabindex="-1">${te(m.indexTitle)}</h1>
      ${switchNav('index', filters, true)}
      <div class="index-head" aria-hidden="true"><span>${te(ui.year)}</span><span>${te(m.colProject)}</span><span>${te(m.colClient)}</span><span>${te(m.colDisc)}</span></div>
      <ol class="index">${rows}</ol>
      <p class="index-foot">${te(plural(list.length, 'projet', 'project'))}</p>`,
    after: () => initPeek(list),
  };
}

/** Répartit les images en rangées calmes : pleine largeur, paires, retraits. */
function galleryRows(list) {
  const rows = [];
  const pattern = ['pair', 'inset-r', 'pair', 'full', 'pair', 'inset-l', 'pair', 'full'];
  const r = (x) => ratio(x.im);
  let k = 0, slot = 0, alt = false;
  while (k < list.length) {
    const a = list[k], b = list[k + 1], c = list[k + 2];
    const want = pattern[slot % pattern.length];
    if (r(a) < 0.95) { // format vertical
      if (b && c && r(b) < 0.95 && r(c) < 0.95) { rows.push({ type: 'trio tall', items: [a, b, c] }); k += 3; }
      else if (b && r(b) <= 2.1) { rows.push({ type: `pair${r(b) < 0.95 ? ' tall' : ''}`, items: [a, b] }); k += 2; }
      else { rows.push({ type: `narrow${(alt = !alt) ? '' : ' alt'}`, items: [a] }); k += 1; }
    } else if (want === 'pair' && r(a) <= 2.1 && b && r(b) <= 2.1) {
      rows.push({ type: `pair${r(b) < 0.95 ? ' mixed' : ''}`, items: [a, b] }); k += 2;
    } else {
      rows.push({ type: r(a) > 2.1 || want === 'pair' ? 'full' : want, items: [a] }); k += 1;
    }
    slot++;
  }
  return rows;
}

function viewProject(slug) {
  const p = projectBySlug(slug);
  if (!p) return view404();
  const title = t(p.title);
  const group = `p-${p.slug}`;
  const altOf = (im) => [title, t(im.caption)].filter(Boolean).join(' — ');
  const figOf = (x, extra) => fig(x.im, { group, i: x.i, alt: altOf(x.im), caption: t(x.im.caption), ...extra });

  const all = p.images.map((im, i) => ({ im, i }));
  const cover = all[p.cover] ?? all[0];
  const rest = all.filter((x) => x !== cover);
  const rc = cover ? ratio(cover.im) : 1.5;
  const heroCls = rc < 0.95 ? 'is-tall' : rc < 1.3 ? 'is-mid' : '';
  const hero = cover ? figOf(cover, { cls: `p-hero ${heroCls}`.trim(), eager: true, sizes: `(max-width: 640px) 100vw, ${rc < 0.95 ? 41 : rc < 1.3 ? 66 : 100}vw` }) : '';

  const rows = galleryRows(rest).map((row) => {
    const sum = row.items.reduce((s, x) => s + ratio(x.im), 0);
    const base = row.type.startsWith('inset') ? 66 : row.type.startsWith('narrow') ? 41 : 100;
    return `<div class="g-row ${row.type}">${row.items.map((x) => figOf(x, { sizes: `(max-width: 640px) 100vw, ${Math.round((base * ratio(x.im)) / sum)}vw` })).join('')}</div>`;
  }).join('');

  const meta = projectMeta(p).map((r) => `<div class="meta-row"><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('');
  const desc = (p.description ?? []).map((d) => `<p class="lead">${te(d)}</p>`).join('');
  const obj = p.objectives ? `<h2 class="label">${te(ui.objectives)}</h2><p class="body">${te(p.objectives)}</p>` : '';
  const text = desc || obj ? `<div class="p-text">${desc}${obj}</div>` : '';

  const prev = neighbour(p.slug, -1), next = neighbour(p.slug, 1);
  return {
    key: `project:${p.slug}`, nav: 'index', title,
    html: `
      <article class="project">
        <p class="eyebrow"><a href="#/index/${p.discipline}">${esc(disciplineLabel(p.discipline))}</a>${p.year ? `<span class="tnum">${esc(p.year)}</span>` : ''}</p>
        <h1 class="p-title" tabindex="-1">${esc(title)}</h1>
        ${hero}
        <section class="p-info grid">
          <dl class="meta">${meta}</dl>
          ${text}
        </section>
        ${rows ? `<section class="p-gallery">${rows}</section>` : ''}
        <nav class="p-nav" aria-label="${te(ui.projects)}">
          <a href="#/projet/${prev.slug}" rel="prev"><span class="label">${ico.left}<span>${te(m.prevProject)}</span></span><span class="t">${te(prev.title)}</span></a>
          <a href="#/projet/${next.slug}" rel="next"><span class="label"><span>${te(m.nextProject)}</span>${ico.right}</span><span class="t">${te(next.title)}</span></a>
        </nav>
      </article>`,
  };
}

let statementOpen = false;
function viewArt(seriesSlug) {
  const { statement: st, manifesto: mf, series } = content.art;
  const [first, ...more] = st.paragraphs;
  const work = (s) => (w, i) => {
    const line = workLine(w);
    const cap = [w.title, line].filter(Boolean).join(' — ');
    return `<figure class="work" style="--r:${ratio(w).toFixed(4)};--w:${Math.round(w.w * 1.2)}px">
      <a class="zoom ph" href="${asset(w.src)}" data-lb="art-${s.slug}" data-i="${i}" data-w="${w.w}" data-h="${w.h}" data-cap="${esc(cap)}" aria-label="${esc(`${t(m.enlarge)} — ${cap}`)}">${imgTag(w, { sizes: '(max-width: 640px) 46vw, 24vw', alt: cap })}</a>
      <figcaption><span class="w-title">${esc(w.title)}</span>${line ? `<span class="w-line">${esc(line)}</span>` : ''}</figcaption>
    </figure>`;
  };
  const blocks = series.map((s) => `
    <section class="series grid" id="s-${s.slug}" tabindex="-1" aria-labelledby="h-${s.slug}">
      <header class="series-h"><h2 id="h-${s.slug}">${te(s.title)}</h2><p class="count">${te(plural(s.works.length, 'œuvre', 'work'))}</p></header>
      <div class="works">${s.works.map(work(s)).join('')}</div>
    </section>`).join('');
  return {
    key: 'art', nav: 'art', keep: true, title: t(ui.art),
    anchor: seriesSlug && series.some((s) => s.slug === seriesSlug) ? `s-${seriesSlug}` : null,
    html: `
      <h1 class="eyebrow" tabindex="-1">${te(ui.art)}</h1>
      <blockquote class="quote"><p>${te(st.quote)}</p></blockquote>
      <section class="st grid">
        <h2 class="label">${te(st.title)}</h2>
        <div class="st-body prose">
          <p class="lead">${te(first)}</p>
          <div class="st-more" id="st-more"${statementOpen ? '' : ' hidden'}>${more.map((x) => `<p>${te(x)}</p>`).join('')}</div>
          <button type="button" class="text-btn" data-more aria-expanded="${statementOpen}" aria-controls="st-more"><span>${te(statementOpen ? m.readLess : m.readMore)}</span><span class="pm" aria-hidden="true">${statementOpen ? '−' : '+'}</span></button>
        </div>
      </section>
      <nav class="series-nav" aria-label="${te(m.series)}"><span class="label">${te(m.series)}</span>${series.map((s) => `<a href="#/art/${s.slug}">${te(s.title)}</a>`).join('')}</nav>
      ${blocks}
      <section class="manifesto grid" aria-labelledby="h-manifeste">
        <header class="manifesto-h"><h2 id="h-manifeste">${te(mf.title)}</h2><p>${te(mf.subtitle)}</p></header>
        <div class="manifesto-body prose">
          ${mf.paragraphs.map((x, i) => `<p${i === 0 ? ' class="lead"' : ''}>${te(x)}</p>`).join('')}
          <p class="sign"><b>${mf.signatories.map(esc).join(' · ')}</b></p>
        </div>
      </section>`,
  };
}

function cvSection(key) {
  const items = content.cv[key];
  const noYears = items.every((it) => !it.years);
  const row = (it) => {
    const title = it.url ? ext(it.url, t(it.title)) : te(it.title);
    const links = (it.projects ?? []).map(projectBySlug).filter(Boolean)
      .map((p) => `<a href="#/projet/${p.slug}"><span>${te(p.title)}</span>${ico.right}</a>`).join('');
    return `<li class="cv-row">
      ${noYears ? '' : `<span class="cv-years">${esc(yearsLabel(it.years))}</span>`}
      <span class="cv-title">${title}</span>
      <span class="cv-org">${te(it.org)}${it.note ? `<span class="cv-note">${te(it.note)}</span>` : ''}${links ? `<span class="cv-links">${links}</span>` : ''}</span>
    </li>`;
  };
  return `<section class="cv-sec grid${noYears ? ' no-years' : ''}" aria-labelledby="cv-${key}">
    <h2 class="cv-h" id="cv-${key}">${te(ui[key])}</h2>
    <ol class="cv-list">${items.map(row).join('')}</ol>
  </section>`;
}

function viewAbout(anchor) {
  const a = content.about;
  const pm = a.portrait.main;
  const portrait = pm ? `<figure class="portrait"><span class="ph"><img src="${asset(pm.thumb)}" srcset="${asset(pm.thumb)} 640w, ${asset(pm.src)} ${pm.w}w" sizes="(max-width: 640px) 75vw, 41vw" width="${pm.w}" height="${pm.h}" alt="${te(m.portraitAlt)}" fetchpriority="high" decoding="async"></span></figure>` : '';
  return {
    key: 'about', nav: anchor === 'contact' ? 'contact' : 'about', keep: true, anchor, title: t(anchor === 'contact' ? ui.contact : ui.about),
    html: `
      <h1 class="eyebrow" tabindex="-1">${te(ui.about)}</h1>
      <blockquote class="quote"><p>${te(a.statement)}</p></blockquote>
      <section class="bio grid">
        ${portrait}
        <div class="bio-text prose">
          <p class="roles">${a.roles.map(te).join(' · ')}</p>
          ${a.bio.map((x, i) => `<p${i === 0 ? ' class="lead"' : ''}>${te(x)}</p>`).join('')}
        </div>
      </section>
      ${['practice', 'education', 'awards', 'exhibitions'].map(cvSection).join('')}
      <p class="cv-pdf"><a href="${asset(content.cv.pdf)}" target="_blank" rel="noopener"><span>${te(ui.cvPdf)}</span>${ico.down}</a><span class="grey">${te(content.cv.pdfDate)}</span></p>
      <section class="contact" id="contact" tabindex="-1" aria-labelledby="h-contact">
        <h2 class="label" id="h-contact">${te(ui.contact)}</h2>
        <a class="contact-mail" href="${mailto()}">${esc(a.email)}</a>
        <ul class="contact-links">
          ${a.links.linkedin ? `<li>${ext(a.links.linkedin, 'LinkedIn')}</li>` : ''}
          ${a.links.facebook ? `<li>${ext(a.links.facebook, 'Facebook')}</li>` : ''}
        </ul>
      </section>`,
  };
}

function view404() {
  return {
    key: '404', nav: null, title: t(m.notFound),
    html: `<section class="nf"><h1 tabindex="-1">${te(m.notFound)}</h1><p><a class="arrow-link u" href="#/"><span>${te(m.backHome)}</span>${ico.right}</a></p></section>`,
  };
}

/* ------------------------------ aperçu au survol (index) ------------------------------ */
const cleanups = [];
function initPeek(list) {
  const ol = $('.index', main);
  if (!ol || !hoverCapable.matches) return;
  const peek = document.createElement('div');
  peek.className = 'peek';
  peek.setAttribute('aria-hidden', 'true');
  peek.innerHTML = '<img alt="" decoding="async">';
  document.body.append(peek);
  const img = peek.firstChild;
  const instant = prefersReducedMotion();
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false, slug = null;

  const frame = () => {
    const k = instant ? 1 : 0.24;
    x += (tx - x) * k; y += (ty - y) * k;
    peek.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    raf = on && (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) ? requestAnimationFrame(frame) : 0;
  };
  const hide = () => { on = false; slug = null; peek.classList.remove('on'); };
  const move = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const row = e.target.closest('.row');
    if (!row) { hide(); return; }
    if (row.dataset.slug !== slug) {
      slug = row.dataset.slug;
      const c = coverOf(projectBySlug(slug));
      img.width = c.w; img.height = c.h; img.src = asset(c.thumb);
    }
    const w = peek.offsetWidth, h = (w * img.height) / img.width;
    let nx = e.clientX + 28, ny = e.clientY + 20;
    if (nx + w > innerWidth - 12) nx = e.clientX - w - 28;
    if (ny + h > innerHeight - 12) ny = Math.max(12, innerHeight - 12 - h);
    tx = nx; ty = ny;
    if (!on) { on = true; x = tx; y = ty; peek.classList.add('on'); }
    if (!raf) raf = requestAnimationFrame(frame);
  };
  ol.addEventListener('pointermove', move);
  ol.addEventListener('pointerleave', hide);
  addEventListener('scroll', hide, { passive: true });
  const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 400));
  idle(() => list.forEach((p) => { new Image().src = asset(coverOf(p).thumb); }));
  cleanups.push(() => { cancelAnimationFrame(raf); removeEventListener('scroll', hide); peek.remove(); });
}

/* ------------------------------ routeur ------------------------------ */
const main = $('#main');
const navEl = $('#nav');
const footEl = $('#footer');
let cur = { key: null, path: null };
let clickNav = false;
let langFocus = null;
const scrollMemo = new Map();

const currentPath = () => {
  const h = decodeURIComponent(location.hash.replace(/^#/, '')).replace(/\/+$/, '');
  return h || '/';
};

function route(path) {
  let mm;
  if (path === '/') return viewHome();
  if ((mm = path.match(/^\/index(?:\/(expositions|produits))?$/))) return viewIndex(mm[1] ?? null);
  if ((mm = path.match(/^\/projet\/([a-z0-9-]+)$/))) return viewProject(mm[1]);
  if ((mm = path.match(/^\/art(?:\/([a-z0-9-]+))?$/))) return viewArt(mm[1] ?? null);
  if (path === '/a-propos') return viewAbout(null);
  if (path === '/contact') return viewAbout('contact');
  return view404();
}

function watchImages(root) {
  for (const im of $$('.ph img', root)) {
    if (im.complete && im.naturalWidth) { im.classList.add('is-loaded'); continue; }
    const done = () => im.classList.add('is-loaded');
    im.addEventListener('load', done, { once: true });
    im.addEventListener('error', done, { once: true });
  }
}

const langLink = () => {
  const o = otherLang();
  return `<a class="lang" href="?lang=${o}${esc(location.hash)}" hreflang="${o}" lang="${o}" aria-label="${te(ui.switchLang)}" data-lang>${o.toUpperCase()}</a>`;
};

function paintChrome(view) {
  const a = content.about;
  const items = [['index', '#/index', ui.projects], ['art', '#/art', ui.art], ['about', '#/a-propos', ui.about], ['contact', '#/contact', ui.contact]];
  navEl.setAttribute('aria-label', t(m.mainNav));
  navEl.innerHTML = items.map(([id, href, label]) => `<a href="${href}"${view.nav === id ? ' aria-current="page"' : ''}>${te(label)}</a>`).join('') + langLink();
  $('.wordmark').setAttribute('aria-label', `${a.name} — ${t(m.home)}`);
  $('[data-skip]').textContent = t(m.skip);

  footEl.innerHTML = `
    <div><span class="f-name">${esc(a.name)}</span><br>© ${new Date().getFullYear()}</div>
    <div>${te(a.location)}<br><span class="tnum">${te(a.coords)}</span></div>
    <div><ul aria-label="${te(ui.contact)}">
      <li><a href="${mailto()}">${esc(a.email)}</a></li>
      ${a.links.linkedin ? `<li>${ext(a.links.linkedin, 'LinkedIn')}</li>` : ''}
      ${a.links.facebook ? `<li>${ext(a.links.facebook, 'Facebook')}</li>` : ''}
    </ul></div>
    <div><ul aria-label="${te(m.footNav)}">${items.slice(0, 3).map(([, href, label]) => `<li><a href="${href}">${te(label)}</a></li>`).join('')}</ul></div>
    <div>${langLink()}</div>`;

  const roles = a.roles.map((r) => t(r)).join(', ');
  document.title = view.title ? `${view.title} — ${a.name}` : `${a.name} — ${roles}`;
  $('meta[name="description"]').setAttribute('content', t(a.presentation[0]));

  if (langFocus) { $(`${langFocus} [data-lang]`)?.focus({ preventScroll: true }); langFocus = null; }
}

function toAnchor(id, smooth) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto', block: 'start' });
  el.focus({ preventScroll: true });
}

/** reason : 'init' | 'nav' (clic sur un lien) | 'pop' (précédent / suivant) | 'lang' */
function render(reason) {
  const path = currentPath();
  const view = route(path);
  const sameKey = view.key === cur.key;
  const y = scrollY;

  if (!(sameKey && view.keep && reason !== 'lang')) {
    cleanups.splice(0).forEach((fn) => fn());
    main.innerHTML = view.html;
    watchImages(main);
    view.after?.();
  }
  paintChrome(view);

  if (reason === 'lang') {
    scrollTo(0, y);
  } else if (sameKey && (view.keep || view.soft)) {
    if (view.anchor) toAnchor(view.anchor, reason === 'nav');
    else if (view.keep && reason === 'nav') scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    else if (reason === 'pop' && view.keep) scrollTo(0, scrollMemo.get(path) ?? 0);
    if (view.soft && reason === 'nav') $('.filters [aria-current="true"]', main)?.focus({ preventScroll: true });
  } else {
    if (reason === 'pop' && scrollMemo.has(path)) scrollTo(0, scrollMemo.get(path));
    else if (view.anchor) toAnchor(view.anchor, false);
    else scrollTo(0, 0);
    if (reason !== 'init') {
      main.classList.remove('enter');
      void main.offsetWidth; // relance l'animation d'entrée
      main.classList.add('enter');
    }
    if (reason === 'nav' && !view.anchor) $('h1', main)?.focus({ preventScroll: true });
  }
  cur = { key: view.key, path };
}

/* ------------------------------ événements ------------------------------ */
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

  const more = e.target.closest('[data-more]');
  if (more) {
    statementOpen = !statementOpen;
    $('#st-more').hidden = !statementOpen;
    more.setAttribute('aria-expanded', String(statementOpen));
    more.firstElementChild.textContent = t(statementOpen ? m.readLess : m.readMore);
    more.lastElementChild.textContent = statementOpen ? '−' : '+';
    return;
  }

  const a = e.target.closest('a');
  if (!a) return;

  if (a.matches('[data-lang]')) { // bascule de langue sans rechargement
    e.preventDefault();
    langFocus = a.closest('footer') ? '#footer' : '#nav';
    toggleLang();
    const u = new URL(location.href);
    if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u); }
    return;
  }
  if (a.matches('[data-skip]')) { e.preventDefault(); main.focus({ preventScroll: true }); main.scrollIntoView(); return; }

  if (a.matches('a.zoom')) {
    e.preventDefault();
    const group = $$(`a.zoom[data-lb="${CSS.escape(a.dataset.lb)}"]`, main).sort((p, q) => p.dataset.i - q.dataset.i);
    const items = group.map((el) => {
      const im = $('img', el);
      return { src: el.href, thumb: im.currentSrc || im.src, w: +el.dataset.w, h: +el.dataset.h, alt: im.alt, caption: el.dataset.cap };
    });
    openLightbox(items, group.indexOf(a), a);
    return;
  }

  const href = a.getAttribute('href') ?? '';
  if (href.startsWith('#/')) {
    const same = href === location.hash || (href === '#/' && (location.hash === '' || location.hash === '#'));
    if (same) { // déjà sur cette route : simple retour en haut (ou à l'ancre)
      e.preventDefault();
      const view = route(currentPath());
      if (view.anchor) toAnchor(view.anchor, true);
      else scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    } else {
      clickNav = true;
    }
  }
});

let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { ticking = false; if (cur.path) scrollMemo.set(cur.path, scrollY); });
}, { passive: true });

addEventListener('hashchange', () => {
  const reason = clickNav ? 'nav' : 'pop';
  clickNav = false;
  render(reason);
});

setLightboxLabels(() => ({ close: t(ui.close), prev: t(ui.prev), next: t(ui.next), viewer: t(m.viewer) }));
onLang(() => render('lang'));
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
render('init');
