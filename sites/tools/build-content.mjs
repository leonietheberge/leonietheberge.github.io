#!/usr/bin/env node
/**
 * build-content.mjs
 * ------------------------------------------------------------------
 * Lit les données primaires (art/, expositions/, produits/, CV/) et
 * génère la couche de contenu partagée par les trois prototypes :
 *
 *   sites/shared/data/content.js   (module ES, bilingue FR/EN)
 *   sites/shared/img/t/...         (vignettes WebP, 720 px)
 *   sites/shared/img/portrait-*.webp
 *
 * Usage :  node sites/tools/build-content.mjs
 * Dépendances : Node 18+, ImageMagick (`magick`) pour les vignettes.
 * Les données primaires ne sont jamais modifiées.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, statSync, rmSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import en from '../shared/data/translations.en.mjs';
import config from '../shared/data/site.config.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'sites', 'shared');
const warnings = [];
const warn = (m) => warnings.push(m);

/* ---------- petits utilitaires ---------- */
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ls = (p) => readdirSync(join(ROOT, p)).filter((f) => !f.startsWith('.')).sort();

/** Polissage typographique léger (affichage seulement). */
function typo(s, lang = 'fr') {
  if (s == null) return s;
  let o = String(s).replace(/'/g, '’').replace(/\s+/g, ' ').trim();
  if (lang === 'fr') {
    o = o.replace(/ ([:;!?»])/g, ' $1').replace(/« /g, '« ');
  }
  return o.replace(/(\d{4})\s*-\s*(\d{4})/g, '$1–$2');
}
const stripMd = (s) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`(.+?)`/g, '$1').replace(/<(https?:[^>]+)>/g, '$1');

/** {fr, en} à partir d'une chaîne FR ; cherche l'anglais dans le dictionnaire. */
function bi(fr, enValue, ctx = '') {
  if (fr == null || fr === '') return null;
  const f = typo(fr, 'fr');
  let e = enValue ?? en.dict[fr] ?? en.dict[f];
  if (e == null) {
    warn(`traduction EN manquante${ctx ? ` (${ctx})` : ''} : « ${fr.slice(0, 70)}${fr.length > 70 ? '…' : ''} »`);
    e = f;
  } else e = typo(e, 'en');
  return f === e ? { fr: f } : { fr: f, en: e };
}
/** Chaîne identique dans les deux langues (noms propres). */
const same = (s) => (s ? { fr: typo(s, 'fr') } : null);

/* ---------- dimensions WebP (sans dépendance) ---------- */
function webpSize(abs) {
  const b = readFileSync(abs);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') throw new Error('pas un WebP : ' + abs);
  const fourcc = b.toString('ascii', 12, 16);
  if (fourcc === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (fourcc === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  if (fourcc === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  throw new Error('WebP inconnu : ' + abs);
}

/* ---------- vignettes ---------- */
// Une vignette n'est conservée que si elle allège réellement l'original
// (plusieurs photos sources sont déjà très compressées).
let thumbsMade = 0;
const SKIP_FILE = join(OUT, 'img', 't', 'skip.json');
const skip = new Set(existsSync(SKIP_FILE) ? JSON.parse(readFileSync(SKIP_FILE, 'utf8')) : []);
function thumb(src) {
  // src : chemin relatif à la racine, ex. expositions/photos/retro/01.webp
  if (skip.has(src)) return src;
  const rel = src.replace('/photos/', '/');
  const out = join(OUT, 'img', 't', rel);
  const abs = join(ROOT, src);
  if (!existsSync(out) || statSync(out).mtimeMs < statSync(abs).mtimeMs) {
    mkdirSync(dirname(out), { recursive: true });
    execFileSync('magick', [abs, '-auto-orient', '-strip', '-resize', '720x1080>', '-quality', '76', '-define', 'webp:method=6', out]);
    thumbsMade++;
    if (statSync(out).size > 0.65 * statSync(abs).size) { rmSync(out); skip.add(src); return src; }
  }
  return 'sites/shared/img/t/' + rel;
}
function image(dir, file, captionFr, ctx) {
  const src = `${dir}${file}`;
  if (!existsSync(join(ROOT, src))) { warn(`image introuvable : ${src}`); return null; }
  const { w, h } = webpSize(join(ROOT, src));
  const o = { src, thumb: thumb(src), w, h };
  if (captionFr) {
    const fixed = config.frFix?.[captionFr] ?? captionFr;
    o.caption = bi(fixed, en.dict[captionFr], ctx);
  }
  return o;
}

/* ---------- analyse Markdown (format simple du dépôt) ---------- */
function sections(md) {
  // -> { title, intro: [lignes], secs: { 'Nom': [lignes] } }
  const out = { title: '', intro: [], secs: {} };
  let cur = out.intro;
  for (const line of md.split('\n')) {
    const h1 = line.match(/^# (.+)/), h2 = line.match(/^## (.+)/);
    if (h1) out.title = h1[1].trim();
    else if (h2) cur = out.secs[h2[1].trim()] = [];
    else cur.push(line);
  }
  return out;
}
const paragraphs = (lines) => lines.join('\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

function parseProject(discipline, slug) {
  const md = sections(read(`${discipline}/texte/${slug}.md`));
  const meta = {};
  for (const l of md.intro) {
    const m = l.match(/^- \*\*(.+?)\s*:\*\*\s*(.+)$/);
    if (m) meta[m[1].trim()] = m[2].trim();
  }
  const T = en.projects[slug] ?? {};
  if (!en.projects[slug]) warn(`aucune traduction EN pour le projet « ${slug} »`);
  const ctx = slug;
  const p = { slug, discipline };
  p.title = bi(md.title, T.title ?? md.title, ctx);
  const year = meta['Année'];
  if (year) { p.year = typo(year); p.yearSort = Number(year.match(/\d{4}/g).pop()); }
  const client = meta['Client / lieu'] ?? meta['Partenaire'];
  if (client) p.client = bi(client, T.client ?? en.dict[client] ?? client, ctx);
  p.clientLabel = meta['Partenaire'] ? 'partner' : 'client';
  if (meta['Cadre']) p.context = bi(meta['Cadre'], T.context, ctx);
  if (meta['Mandat']) p.mandate = bi(meta['Mandat'], T.mandate, ctx);
  if (meta['Collaboration']) p.collaboration = bi(meta['Collaboration'], T.collaboration ?? meta['Collaboration'].replace(/ et (?=[A-ZÉ])/g, ' and '), ctx);
  if (meta['Distinction']) p.distinction = bi(meta['Distinction'], T.distinction, ctx);
  if (md.secs['Description']) {
    const fr = paragraphs(md.secs['Description']);
    p.description = fr.map((para, i) => bi(para, T.description?.[i], `${ctx}.description[${i}]`));
  }
  if (md.secs['Objectifs']) p.objectives = bi(paragraphs(md.secs['Objectifs']).join(' '), T.objectives, `${ctx}.objectives`);
  if (md.secs['À compléter']) p.incomplete = true;
  // photos
  const ph = md.secs['Photos'] ?? [];
  const dir = (ph.join('\n').match(/Dossier\s*:\s*`(.+?)`/) ?? [])[1] ?? `${discipline}/photos/${slug}/`;
  p.images = [];
  const listed = new Set();
  for (const l of ph) {
    const m = l.match(/^\d+\.\s*`(.+?)`(?:\s*[—–-]\s*(.+))?$/);
    if (!m) continue;
    listed.add(m[1]);
    const im = image(dir, m[1], m[2]?.trim(), `${ctx} légende`);
    if (im) p.images.push(im);
  }
  for (const f of existsSync(join(ROOT, dir)) ? ls(dir) : []) {
    if (/\.webp$/.test(f) && !listed.has(f)) warn(`photo non listée dans ${slug}.md : ${dir}${f}`);
  }
  const coverFile = config.covers[slug];
  p.cover = Math.max(0, p.images.findIndex((i) => basename(i.src).startsWith(coverFile ?? '\u0000')));
  if (config.featured.includes(slug)) p.featured = config.featured.indexOf(slug) + 1;
  return p;
}

/* ---------- œuvres : dimensions et techniques ---------- */
function dims(s, lang) {
  let o = s.trim().replace(/(?<=\d)\s*[x×]\s*(?=\d)/gi, ' × ').replace(/(\d)\s*(pix|px|pi|po|cm|mm|m)\b/gi, '$1 $2').replace(/\bpix\b/i, 'px');
  if (lang === 'fr') o = o.replace(/(\d)\.(\d)/g, '$1,$2');
  else o = o.replace(/(\d),(\d)/g, '$1.$2').replace(/\bpi\b/, 'ft').replace(/\bpo\b/, 'in');
  return o;
}
function workDetail(detail, ctx) {
  // « 2016, acrylique sur toile, 1,5 x 1 pi »  |  phrase libre
  const m = detail.match(/^(\d{4}),\s*(.+?)(?:,?\s+(\d[\d.,]*\s*x\s*[\d.,x\s]*\s*(?:pix|px|pi|po|cm|mm|m)))?$/i);
  if (!m) return { note: bi(detail, en.dict[detail], ctx) };
  const [, year, mediumRaw, size] = m;
  const medium = mediumRaw.trim().replace(/^./, (c) => c.toLowerCase());
  const o = { year, medium: bi(medium, en.mediums[medium], `${ctx} technique`) };
  if (size) o.size = { fr: dims(size, 'fr'), en: dims(size, 'en') };
  return o;
}
function parseSeries(slug) {
  const md = sections(read(`art/texte/${slug}.md`));
  const dir = (md.intro.join('\n').match(/Dossier\s*:\s*`(.+?)`/) ?? [])[1] ?? `art/photos/${slug}/`;
  const [season, year] = md.title.split(' ');
  const s = { slug, title: bi(md.title, `${en.dict[season] ?? season} ${year}`), year: Number(year), half: season === 'Hiver' ? 0 : 1, works: [] };
  for (const l of md.intro) {
    const m = l.match(/^\d+\.\s*\*\*(.+?)\*\*\s*[—–]\s*(?:(.+?)\s*[—–]\s*)?`(.+?)`\s*$/);
    if (!m) continue;
    const im = image(dir, m[3]);
    if (!im) continue;
    const w = { title: typo(m[1]), ...im };
    if (m[2]) Object.assign(w, workDetail(m[2].trim(), `${slug} / ${m[1]}`));
    else w.year = String(year);
    s.works.push(w);
  }
  return s;
}

/* ---------- à propos + CV ---------- */
function parseAbout() {
  const md = sections(read('CV/a-propos.md'));
  const intro = paragraphs(md.intro);
  const valid = (p) => !/^À valider/i.test(p);
  const pres = paragraphs(md.secs['Présentation']).filter(valid);
  const bio = paragraphs(md.secs['Biographie']).filter(valid);
  const quote = paragraphs(md.secs['Énoncé — Design']).map((p) => p.replace(/^>\s*/, ''))[0];
  const contact = {};
  for (const l of md.secs['Contact'] ?? []) {
    const m = l.match(/^- (.+?)\s*:\s*<?(.+?)>?$/);
    if (m) contact[m[1].trim()] = m[2].trim();
  }
  const roles = intro[0].split(/\s*·\s*/).map((r) => bi(r, en.dict[r], 'rôle'));
  const loc = intro[1].match(/^(.+?)\s*\((.+)\)$/);
  return {
    name: md.title,
    roles,
    location: bi(loc[1], en.dict[loc[1]] ?? loc[1]),
    coords: { fr: loc[2].replace(/\s*—\s*/, ' — '), en: loc[2].replace(/\bO\b/, 'W') },
    presentation: pres.map((p, i) => bi(p, en.about.presentation[i], `présentation[${i}]`)),
    statement: bi(quote, en.about.statement, 'énoncé'),
    bio: bio.map((p, i) => bi(p, en.about.bio[i], `bio[${i}]`)),
    email: contact['Courriel'],
    links: {
      linkedin: contact['LinkedIn'],
      facebook: contact['Facebook (art)'],
    },
  };
}
function parseCv() {
  const md = sections(read('CV/cv.md'));
  const keys = { 'Pratique professionnelle': 'practice', 'Formation': 'education', 'Distinctions': 'awards', 'Expositions — art': 'exhibitions' };
  const cv = {};
  for (const [name, key] of Object.entries(keys)) {
    const items = [];
    for (const raw of md.secs[name] ?? []) {
      const m = raw.match(/^- \*\*(.+?)\*\*,?\s*(.*)$/);
      if (m) {
        let rest = m[2];
        const it = {};
        const url = rest.match(/\(<(https?:[^>]+)>\)\s*$/);
        if (url) { it.url = url[1]; rest = rest.replace(url[0], '').trim(); }
        const yr = rest.match(/\(([^()]*\d{4}[^()]*)\)\s*$/);
        if (yr) { it.years = yr[1].replace(/\s*—\s*/g, '–').replace(/–$/, '–'); rest = rest.replace(yr[0], '').trim(); }
        it.title = bi(m[1], en.dict[m[1]], `cv.${key}`);
        if (rest) it.org = bi(rest, en.dict[rest] ?? (en.orgAuto ? en.orgAuto(rest) : undefined), `cv.${key}`);
        if (!it.years && key === 'awards') it.years = null;
        items.push(it);
      } else if (/^\s{2,}\S/.test(raw) && items.length) {
        const it = items[items.length - 1];
        let note = raw.trim();
        const see = [...note.matchAll(/`(?:produits|expositions)\/texte\/(.+?)\.md`/g)].map((x) => x[1]);
        note = note.replace(/\s*Voir\s+`[^`]+`(?:\s*(?:et|,)\s*`[^`]+`)*\.?/g, '').trim();
        if (see.length) it.projects = [...(it.projects ?? []), ...see];
        if (note) it.note = bi(note, en.dict[note], `cv.${key} note`);
      }
    }
    cv[key] = items;
  }
  // l'horloge 2/3 partage la distinction « Coup de cœur » avec l'aromathérapie
  for (const a of cv.awards) if (a.projects?.includes('aromatherapie') && !a.projects.includes('deux-tiers')) a.projects.push('deux-tiers');
  cv.pdf = 'CV/cv-leonie-theberge.pdf';
  cv.pdfDate = { fr: 'décembre 2022', en: 'December 2022' };
  return cv;
}
function parseStatement() {
  const md = sections(read('art/texte/demarche-artistique.md'));
  const paras = paragraphs(md.intro);
  const quote = paras.find((p) => p.startsWith('>')).replace(/^>\s*/, '');
  const body = paras.filter((p) => !p.startsWith('>'));
  return {
    title: bi(md.title, en.art.statementTitle),
    quote: bi(quote, en.art.quote, 'démarche citation'),
    paragraphs: body.map((p, i) => bi(p, en.art.statement[i], `démarche[${i}]`)),
  };
}
function parseManifesto() {
  const md = sections(read('art/texte/manifeste-heko.md'));
  const paras = paragraphs(md.intro);
  const sign = paras[paras.length - 1].includes('·') ? paras.pop() : '';
  const sub = paras.shift();
  return {
    title: bi(md.title, en.art.manifestoTitle),
    subtitle: bi(sub, en.art.manifestoSubtitle),
    paragraphs: paras.map((p, i) => bi(p, en.art.manifesto[i], `manifeste[${i}]`)),
    signatories: sign.split(/\s*·\s*/).filter(Boolean),
  };
}

/* ---------- portrait ---------- */
function portraits() {
  const out = {};
  const dir = join(OUT, 'img');
  mkdirSync(dir, { recursive: true });
  const srcJpg = ls('photos-leo').find((f) => /\.jpe?g$/i.test(f));
  if (srcJpg) {
    for (const w of [640, 1280]) {
      const o = join(dir, `portrait-${w}.webp`);
      if (!existsSync(o)) execFileSync('magick', [join(ROOT, 'photos-leo', srcJpg), '-auto-orient', '-strip', '-resize', `${w}x`, '-quality', '82', '-define', 'webp:method=6', o]);
    }
    const { w, h } = webpSize(join(dir, 'portrait-1280.webp'));
    out.main = { src: 'sites/shared/img/portrait-1280.webp', thumb: 'sites/shared/img/portrait-640.webp', w, h };
  }
  const small = 'photos-leo/portrait-leonie-theberge.webp';
  if (existsSync(join(ROOT, small))) out.alt = { src: small, thumb: small, ...webpSize(join(ROOT, small)) };
  return out;
}

/* ---------- assemblage ---------- */
const projects = [];
for (const discipline of ['expositions', 'produits']) {
  for (const f of ls(`${discipline}/texte`)) {
    if (!f.endsWith('.md')) continue;
    projects.push(parseProject(discipline, f.replace(/\.md$/, '')));
  }
}
// fusions déclarées dans site.config.mjs (ex. doublon probable d'une même exposition)
for (const [from, into] of Object.entries(config.merge ?? {})) {
  const a = projects.find((p) => p.slug === from), b = projects.find((p) => p.slug === into);
  if (!a || !b) continue;
  b.images.push(...a.images);
  projects.splice(projects.indexOf(a), 1);
  warn(`fusion (site.config.mjs) : « ${from} » est intégré à « ${into} » — à valider`);
}
for (const p of projects) if (p.incomplete) warn(`projet incomplet (« À compléter ») : ${p.slug}`);
const rank = (p) => { const i = (config.order?.[p.discipline] ?? []).indexOf(p.slug); return i < 0 ? 999 : i; };
projects.sort((a, b) => (a.discipline === b.discipline ? 0 : a.discipline === 'expositions' ? -1 : 1) || (b.yearSort ?? 0) - (a.yearSort ?? 0) || rank(a) - rank(b) || a.slug.localeCompare(b.slug));

const series = ls('art/texte').filter((f) => /^(hiver|automne)-\d{4}\.md$/.test(f)).map((f) => parseSeries(f.replace(/\.md$/, '')));
series.sort((a, b) => b.year - a.year || b.half - a.half);

const about = parseAbout();
const content = {
  generated: new Date().toISOString().slice(0, 10),
  about: { ...about, portrait: portraits() },
  cv: parseCv(),
  projects,
  art: { statement: parseStatement(), manifesto: parseManifesto(), series },
};

mkdirSync(join(OUT, 'data'), { recursive: true });
mkdirSync(dirname(SKIP_FILE), { recursive: true });
writeFileSync(SKIP_FILE, JSON.stringify([...skip].sort(), null, 1) + '\n');
const header = `// GÉNÉRÉ par sites/tools/build-content.mjs — ne pas modifier à la main.\n// Source : art/, expositions/, produits/, CV/ + sites/shared/data/translations.en.mjs\n`;
writeFileSync(join(OUT, 'data', 'content.js'), `${header}export default ${JSON.stringify(content, null, 1)};\n`);

const nImg = projects.reduce((n, p) => n + p.images.length, 0), nWorks = series.reduce((n, s) => n + s.works.length, 0);
console.log(`content.js : ${projects.length} projets (${nImg} images), ${series.length} séries (${nWorks} œuvres). Vignettes créées : ${thumbsMade}.`);
if (warnings.length) console.log('\nÀ vérifier :\n' + [...new Set(warnings)].map((w) => '  • ' + w).join('\n'));
