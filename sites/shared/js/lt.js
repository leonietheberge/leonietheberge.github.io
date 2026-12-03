/**
 * lt.js — socle commun aux trois prototypes.
 *  - contenu bilingue (généré depuis les données primaires)
 *  - langue : français par défaut, bascule vers l'anglais (mémorisée)
 *  - petits utilitaires (chemins, échappement HTML, balises <img>)
 */
import content from '../data/content.js';

export { content };

/** URL de la racine du dépôt (se termine par « / »), peu importe la page appelante. */
export const ROOT = new URL('../../../', import.meta.url).href;
/** Chemin relatif à la racine du dépôt -> URL utilisable. */
export const asset = (path) => ROOT + String(path).split('/').map(encodeURIComponent).join('/');

/* ------------------------------ langue ------------------------------ */
const KEY = 'lt-lang';
const LANGS = ['fr', 'en'];
const listeners = new Set();

function initialLang() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(q)) { localStorage.setItem(KEY, q); return q; }
    const s = localStorage.getItem(KEY);
    if (LANGS.includes(s)) return s;
  } catch { /* stockage indisponible : on reste en français */ }
  return 'fr'; // français par défaut
}
let lang = initialLang();
const applyLang = () => { document.documentElement.lang = lang === 'en' ? 'en-CA' : 'fr-CA'; };
applyLang();

export const getLang = () => lang;
export const otherLang = () => (lang === 'fr' ? 'en' : 'fr');
export function setLang(next) {
  if (!LANGS.includes(next) || next === lang) return;
  lang = next;
  try { localStorage.setItem(KEY, lang); } catch { /* ignore */ }
  applyLang();
  listeners.forEach((fn) => fn(lang));
}
export const toggleLang = () => setLang(otherLang());
/** S'abonner aux changements de langue ; retourne la fonction de désabonnement. */
export const onLang = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/** Traduit une valeur {fr, en} (ou retourne la chaîne telle quelle). Repli : français. */
export const t = (v) => (v == null ? '' : typeof v === 'string' ? v : v[lang] ?? v.fr ?? '');
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
/** t() + échappement HTML. */
export const te = (v) => esc(t(v));

/* ------------------------------ libellés communs ------------------------------ */
export const ui = {
  projects: { fr: 'Projets', en: 'Projects' },
  expositions: { fr: 'Expositions', en: 'Exhibitions' },
  produits: { fr: 'Produits', en: 'Products' },
  art: { fr: 'Art', en: 'Art' },
  about: { fr: 'À propos', en: 'About' },
  contact: { fr: 'Contact', en: 'Contact' },
  all: { fr: 'Tout', en: 'All' },
  client: { fr: 'Client / lieu', en: 'Client / venue' },
  partner: { fr: 'Partenaire', en: 'Partner' },
  year: { fr: 'Année', en: 'Year' },
  context: { fr: 'Cadre', en: 'Context' },
  mandate: { fr: 'Mandat', en: 'Mandate' },
  collaboration: { fr: 'Collaboration', en: 'Collaboration' },
  distinction: { fr: 'Distinction', en: 'Award' },
  description: { fr: 'Description', en: 'Description' },
  objectives: { fr: 'Objectifs', en: 'Objectives' },
  statement: { fr: 'Démarche artistique', en: 'Artist statement' },
  practice: { fr: 'Pratique professionnelle', en: 'Professional practice' },
  education: { fr: 'Formation', en: 'Education' },
  awards: { fr: 'Distinctions', en: 'Awards' },
  exhibitions: { fr: 'Expositions — art', en: 'Art exhibitions' },
  cv: { fr: 'CV', en: 'CV' },
  cvPdf: { fr: 'CV complet (PDF)', en: 'Full CV (PDF, in French)' },
  email: { fr: 'Courriel', en: 'Email' },
  today: { fr: 'aujourd’hui', en: 'present' },
  next: { fr: 'Suivant', en: 'Next' },
  prev: { fr: 'Précédent', en: 'Previous' },
  close: { fr: 'Fermer', en: 'Close' },
  switchLang: { fr: 'Read in English', en: 'Lire en français' },
};

export const disciplines = [
  { key: 'expositions', label: ui.expositions, singular: { fr: 'Exposition', en: 'Exhibition' } },
  { key: 'produits', label: ui.produits, singular: { fr: 'Produit', en: 'Product' } },
  { key: 'art', label: ui.art, singular: { fr: 'Art', en: 'Art' } },
];
export const disciplineLabel = (key, singular = false) => {
  const d = disciplines.find((x) => x.key === key);
  return d ? t(singular ? d.singular : d.label) : '';
};

/* ------------------------------ accès au contenu ------------------------------ */
export const projects = content.projects;
export const projectBySlug = (slug) => projects.find((p) => p.slug === slug);
export const projectsOf = (discipline) => projects.filter((p) => p.discipline === discipline);
export const featured = () => projects.filter((p) => p.featured).sort((a, b) => a.featured - b.featured);
export const coverOf = (p) => p.images[p.cover] ?? p.images[0];
/** Projet voisin (dans la liste complète, en boucle). */
export const neighbour = (slug, step = 1) => {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + step + projects.length) % projects.length];
};
/** Fiche d'un projet : [{ key, label, value }] dans la langue courante. */
export function projectMeta(p) {
  const rows = [
    [p.clientLabel === 'partner' ? 'partner' : 'client', p.client],
    ['year', p.year],
    ['context', p.context],
    ['mandate', p.mandate],
    ['collaboration', p.collaboration],
    ['distinction', p.distinction],
  ];
  return rows.filter(([, v]) => v).map(([key, v]) => ({ key, label: t(ui[key]), value: t(v) }));
}
/** « 2016, acrylique sur toile, 1,5 × 1 pi » dans la langue courante. */
export function workLine(w) {
  if (w.note) return t(w.note);
  return [w.year, t(w.medium), t(w.size)].filter(Boolean).join(', ');
}
export const allWorks = () => content.art.series.flatMap((s) => s.works.map((w) => ({ ...w, series: s })));
/** « 2023– » -> « 2023 – aujourd’hui » */
export const yearsLabel = (y) => (y ? (/–$/.test(y) ? `${y.slice(0, -1)} – ${t(ui.today)}` : y.replace('–', ' – ')) : '');

/* ------------------------------ images ------------------------------ */
/** Largeur réelle de la vignette (720 × 1080 max). */
export const thumbWidth = (im) => (im.thumb === im.src ? im.w : Math.round(Math.min(im.w, 720, (1080 * im.w) / im.h)));
/**
 * Balise <img> responsive. `sizes` = attribut sizes CSS ; `eager` pour les images au-dessus du pli.
 * Les attributs width/height évitent les sauts de mise en page.
 */
export function imgTag(im, { sizes = '100vw', cls = '', eager = false, alt = '' } = {}) {
  const srcset = im.thumb === im.src ? '' : ` srcset="${asset(im.thumb)} ${thumbWidth(im)}w, ${asset(im.src)} ${im.w}w" sizes="${esc(sizes)}"`;
  return `<img${cls ? ` class="${cls}"` : ''} src="${asset(im.thumb)}"${srcset} width="${im.w}" height="${im.h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

export const mailto = () => `mailto:${content.about.email}`;
export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
