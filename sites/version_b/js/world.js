/**
 * world.js — construit l'exposition en 3D, dans le style du dessin au trait
 * « Tracé_MurParcours » (brand/) : surfaces blanches, arêtes noires, et les
 * photos des projets accrochées dans les cadres.
 *
 * Repère : X = sens de la visite (vers l'est), Y = hauteur, Z = vers le visiteur.
 * Le mur principal (« mur-parcours ») est le plan z = 0 ; il fait face à +Z.
 * Unités : mètres.
 */
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { content, t, projectsOf, coverOf, yearsLabel, ui, asset } from '../../shared/js/lt.js';

/* ------------------------------ dimensions ------------------------------ */
export const DIM = {
  H: 4.2,          // hauteur des murs
  DEPTH: 9,        // profondeur des salles (z)
  EYE: 1.55,       // hauteur du regard / ligne médiane d'accrochage
  PATH_Z: 4.4,     // distance du visiteur au mur
  WALL_T: 0.3,     // épaisseur des cloisons
  ARCH_W: 2.9,     // largeur des passages
  ARCH_SPRING: 1.85,
  GAP: 0.85,       // espace entre les cadres
  MARGIN: 1.5,     // dégagement près des cloisons
};
const INK = 0x0b0b0b;
const ACCENT = 0xd69e3d; // moutarde de la carte d'affaires
const SANS = '"Graphik", "Helvetica Neue", Arial, sans-serif';
const SERIF = '"Lyon Display", "Times New Roman", serif';

/* ------------------------------ dessin au trait ------------------------------ */
class Draft {
  constructor() {
    this.group = new THREE.Group();
    this.buf = { thin: [], bold: [], faint: [] };
    this.white = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    this.accent = new THREE.MeshBasicMaterial({ color: ACCENT, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    this._v = new THREE.Vector3();
  }
  seg(weight, a, b) { this.buf[weight].push(a[0], a[1], a[2], b[0], b[1], b[2]); }
  path(weight, pts, closed = false) {
    for (let i = 0; i < pts.length - 1; i++) this.seg(weight, pts[i], pts[i + 1]);
    if (closed) this.seg(weight, pts[pts.length - 1], pts[0]);
  }
  /** Rectangle dans un plan vertical parallèle au mur principal (z constant). */
  rectXY(weight, x, y, w, h, z) { this.path(weight, [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], true); }
  /** Ajoute un maillage blanc et trace ses arêtes vives. */
  solid(geometry, { position = [0, 0, 0], rotationY = 0, material = this.white, weight = 'thin', edges = true, threshold = 25 } = {}) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.y = rotationY;
    mesh.updateMatrixWorld(true);
    this.group.add(mesh);
    if (edges) this.edges(geometry, mesh.matrixWorld, weight, threshold);
    return mesh;
  }
  edges(geometry, matrix, weight = 'thin', threshold = 25) {
    const eg = new THREE.EdgesGeometry(geometry, threshold);
    const pos = eg.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      this._v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      this.buf[weight].push(this._v.x, this._v.y, this._v.z);
    }
    eg.dispose();
  }
  box(w, h, d, cx, cy, cz, opts = {}) { return this.solid(new THREE.BoxGeometry(w, h, d), { position: [cx, cy, cz], ...opts }); }
  /** Boîte en fil de fer seulement (vitrine : on voit au travers). */
  wireBox(w, h, d, cx, cy, cz, weight = 'thin') {
    const g = new THREE.BoxGeometry(w, h, d);
    this.edges(g, new THREE.Matrix4().makeTranslation(cx, cy, cz), weight);
    g.dispose();
  }
  finish(widths) {
    this.lines = {};
    for (const [weight, arr] of Object.entries(this.buf)) {
      if (!arr.length) continue;
      const geo = new LineSegmentsGeometry();
      geo.setPositions(arr);
      const mat = new LineMaterial({ color: weight === 'faint' ? 0xc9c9c9 : INK, linewidth: widths[weight], worldUnits: false });
      const obj = new LineSegments2(geo, mat);
      obj.frustumCulled = false;
      obj.renderOrder = 2;
      this.group.add(obj);
      this.lines[weight] = obj;
    }
    return this.group;
  }
}

/* ------------------------------ lettrage mural (canvas -> texture) ------------------------------ */
function drawLettering(lines, { ppm = 190, maxPx = 4096, pad = 0.04 } = {}) {
  // lines : [{ text, size (m), weight, family, style, indent (em), before (m), color, tracking (em), lh }]
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = (l, s) => `${l.style ?? 'normal'} ${l.weight ?? 500} ${l.size * s}px ${l.family ?? SANS}`;
  const setTracking = (l, s) => { if ('letterSpacing' in ctx) ctx.letterSpacing = `${(l.tracking ?? 0) * l.size * s}px`; };
  let w = 0, h = 0;
  const rows = lines.map((l) => {
    ctx.font = font(l, 100); setTracking(l, 100);
    const tw = ctx.measureText(l.text).width / 100;
    const x = (l.indent ?? 0) * l.size;
    const top = h + (l.before ?? 0);
    h = top + l.size * (l.lh ?? 1.02);
    w = Math.max(w, x + tw);
    return { l, x, top };
  });
  w += pad * 2; h += pad * 2;
  const scale = Math.min(ppm, maxPx / w, maxPx / h);
  canvas.width = Math.ceil(w * scale); canvas.height = Math.ceil(h * scale);
  ctx.textBaseline = 'alphabetic';
  for (const { l, x, top } of rows) {
    ctx.font = font(l, scale); setTracking(l, scale);
    ctx.fillStyle = l.color ?? '#0b0b0b';
    ctx.fillText(l.text, (pad + x) * scale, (pad + top + l.size * 0.8) * scale);
  }
  return { canvas, w, h };
}
/** Découpe un texte en lignes de largeur max (m) pour une taille donnée. */
function wrapText(text, size, maxW, { weight = 400, family = SANS, style = 'normal' } = {}) {
  const ctx = wrapText.ctx ?? (wrapText.ctx = document.createElement('canvas').getContext('2d'));
  ctx.font = `${style} ${weight} 100px ${family}`;
  const words = text.split(' ');
  const out = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width / 100 * size > maxW && cur) { out.push(cur); cur = word; } else cur = test;
  }
  if (cur) out.push(cur);
  return out;
}

/* ------------------------------ feuilles de texte (cartels muraux) ------------------------------ */
function drawSheet({ title, blocks, w, h }) {
  // w, h en mètres ; rendu 620 px / m
  const ppm = 620;
  const c = document.createElement('canvas');
  c.width = Math.round(w * ppm); c.height = Math.round(h * ppm);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  const m = 0.075 * ppm;
  let y = m;
  ctx.fillStyle = '#0b0b0b'; ctx.textBaseline = 'alphabetic';
  const line = (text, px, weight, family = SANS, style = 'normal', lead = 1.32, color = '#0b0b0b') => {
    ctx.font = `${style} ${weight} ${px}px ${family}`; ctx.fillStyle = color;
    const words = text.split(' ');
    let cur = '';
    const flush = () => { if (y + px < c.height - m * 0.6) ctx.fillText(cur, m, y + px * 0.82); y += px * lead; cur = ''; };
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(test).width > c.width - 2 * m && cur) { flush(); cur = word; } else cur = test;
    }
    if (cur) flush();
  };
  line(title, 0.074 * ppm, 800, SANS, 'normal', 1.05);
  y += 0.03 * ppm;
  ctx.fillRect(m, y, c.width - 2 * m, Math.max(1, ppm * 0.0025));
  y += 0.045 * ppm;
  for (const b of blocks) {
    if (b.quote) { line(b.quote, 0.047 * ppm, 400, SERIF, 'italic', 1.22); y += 0.03 * ppm; }
    else if (b.head) { y += 0.012 * ppm; line(b.head, 0.021 * ppm, 600, SANS, 'normal', 1.5, '#8c8c8c'); }
    else { line(b.text, 0.0235 * ppm, 400, SANS, 'normal', 1.38); y += 0.014 * ppm; }
    if (y > c.height) break;
  }
  return c;
}

/* ------------------------------ tailles d'accrochage ------------------------------ */
function hangSize(aspect, area = 1.85, maxW = 2.3, maxH = 1.9) {
  let w = Math.sqrt(area * aspect), h = Math.sqrt(area / aspect);
  if (h > maxH) { h = maxH; w = h * aspect; }
  if (w > maxW) { w = maxW; h = w / aspect; }
  return { w, h };
}

/* ====================================================================== */
export function buildWorld({ maxAnisotropy = 1, lowMemory = false } = {}) {
  const D = DIM;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  const draft = new Draft();
  const frames = [];     // cadres avec image (chargement paresseux)
  const stations = [];   // éléments visitables (cartels)
  const rooms = [];
  const letterings = []; // lettrages à redessiner au changement de langue
  const sheets = [];     // feuilles de texte à redessiner
  const dynamic = new THREE.Group(); // plans image / texte
  scene.add(dynamic);

  /* ---------- briques ---------- */
  function addLettering(getLines, x, yTop, z = 0.012, opts = {}) {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.renderOrder = 3;
    dynamic.add(mesh);
    const slot = {
      mesh, w: 0, h: 0,
      redraw() {
        const { canvas, w, h } = drawLettering(getLines(), opts);
        mat.map?.dispose();
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAnisotropy;
        mat.map = tex; mat.needsUpdate = true;
        mesh.scale.set(w, h, 1);
        if (opts.rotationY) { mesh.rotation.y = opts.rotationY; mesh.position.set(x, yTop - h / 2, z + (opts.alongZ ?? 1) * w / 2); }
        else mesh.position.set(x + w / 2, yTop - h / 2, z);
        slot.w = w; slot.h = h;
      },
    };
    slot.redraw();
    letterings.push(slot);
    return slot;
  }

  /** Cadre accroché au mur principal. Retourne l'objet cadre. */
  function addFrame(cx, cy, w, h, { image = null, sheet = null, mat = 0.0, depth = 0.045, border = 0.028 } = {}) {
    const ow = w + 2 * (mat + border), oh = h + 2 * (mat + border);
    const box = draft.box(ow, oh, depth, cx, cy, depth / 2);
    // filet intérieur : la « fenêtre » de l'image (visible même quand le cadre est vide)
    draft.rectXY('thin', cx - w / 2, cy - h / 2, w, h, depth + 0.001);
    if (mat > 0) draft.rectXY('thin', cx - w / 2 - mat, cy - h / 2 - mat, w + 2 * mat, h + 2 * mat, depth + 0.001);
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, toneMapped: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    plane.position.set(cx, cy, depth + 0.004);
    plane.renderOrder = 1;
    plane.visible = false;
    dynamic.add(plane);
    const frame = { cx, cy, w, h, ow, oh, image, sheet, plane, material, box, state: 'idle', opacity: 0, station: null };
    box.userData.frame = frame; plane.userData.frame = frame;
    frames.push(frame);
    return frame;
  }
  function addStation(st) {
    st.index = stations.length;
    st.normal = st.normal ?? new THREE.Vector3(0, 0, 1);
    st.right = st.right ?? new THREE.Vector3(1, 0, 0);
    for (const f of st.frames ?? []) f.station = st;
    stations.push(st);
    return st;
  }
  const boundsOf = (fs) => {
    const x0 = Math.min(...fs.map((f) => f.cx - f.ow / 2)), x1 = Math.max(...fs.map((f) => f.cx + f.ow / 2));
    const y0 = Math.min(...fs.map((f) => f.cy - f.oh / 2)), y1 = Math.max(...fs.map((f) => f.cy + f.oh / 2));
    return { center: new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, 0.05), w: x1 - x0, h: y1 - y0 };
  };

  /** Cloison perpendiculaire avec passage en arc, centrée en x. */
  function addPartition(x, { arch = true } = {}) {
    const s = new THREE.Shape();
    const z0 = D.PATH_Z - D.ARCH_W / 2, z1 = D.PATH_Z + D.ARCH_W / 2, r = D.ARCH_W / 2;
    s.moveTo(0, 0);
    if (arch) {
      s.lineTo(z0, 0); s.lineTo(z0, D.ARCH_SPRING);
      s.absarc(D.PATH_Z, D.ARCH_SPRING, r, Math.PI, 0, true);
      s.lineTo(z1, 0);
    }
    s.lineTo(D.DEPTH, 0); s.lineTo(D.DEPTH, D.H); s.lineTo(0, D.H); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: D.WALL_T, bevelEnabled: false, curveSegments: 28 });
    // plan (u, v) de la forme -> (z, y) du monde ; extrusion vers -x
    draft.solid(geo, { position: [x + D.WALL_T / 2, 0, 0], rotationY: -Math.PI / 2, material: [draft.white, draft.accent], weight: 'thin', threshold: 30 });
    // plinthes de part et d'autre
    for (const side of [-1, 1]) {
      const px = x + side * (D.WALL_T / 2 + 0.001);
      for (const [a, b] of arch ? [[0, z0], [z1, D.DEPTH]] : [[0, D.DEPTH]]) draft.seg('thin', [px, 0.11, a], [px, 0.11, b]);
    }
  }

  /** Banc de salle (repère d'échelle). */
  function addBench(cx, cz, len = 1.7) {
    draft.box(len, 0.06, 0.42, cx, 0.43, cz);
    for (const dx of [-len / 2 + 0.12, len / 2 - 0.12]) draft.box(0.05, 0.4, 0.36, cx + dx, 0.2, cz);
  }
  /* ====================== SALLES ====================== */
  let X = 0;            // curseur le long du mur
  let tagNo = 0;        // numérotation des repères
  const nextNo = () => String(++tagNo).padStart(2, '0');

  function openRoom(key, label) {
    const room = { key, label, x0: X, x1: X, index: rooms.length, stations: [] };
    rooms.push(room);
    return room;
  }
  function closeRoom(room, { last = false } = {}) {
    room.x1 = X;
    if (!last) addPartition(X);
  }
  /** Titre de salle peint sur le mur. Retourne la largeur occupée. */
  function roomTitle(room, x, sub) {
    const slot = addLettering(() => [
      { text: String(room.index).padStart(2, '0'), size: 0.17, weight: 500, tracking: 0.02 },
      { text: t(room.label), size: 0.66, weight: 800, tracking: -0.025, before: 0.1 },
      { text: sub(), size: 0.135, weight: 500, before: 0.16, color: '#6f6f6f' },
    ], x, 2.72);
    return slot;
  }

  /* ---------- 00 · Seuil ---------- */
  const about = content.about;
  {
    const room = openRoom('seuil', { fr: 'Seuil', en: 'Entry' });
    const x = X + 1.6;
    const mark = addLettering(() => [
      { text: 'Léonie', size: 1.22, weight: 800, tracking: -0.02, lh: 0.95 },
      { text: 'Théberge', size: 1.22, weight: 800, tracking: -0.02, indent: 0.55, lh: 0.95 },
    ], x, 3.45, 0.012, { ppm: 260 });
    const rx = x + mark.w + 0.9;
    const roles = addLettering(() => about.roles.map((r, i) => ({ text: t(r), size: 0.2, weight: 500, lh: 1.32, before: i ? 0 : 0 })), rx, 3.2);
    const qx = rx;
    const quote = addLettering(() => {
      const q = `${t({ fr: '«\u00a0', en: '“' })}${t(about.statement)}${t({ fr: '\u00a0»', en: '”' })}`;
      return wrapText(q, 0.15, 3.5, { family: SERIF, style: 'italic' }).map((text) => ({ text, size: 0.15, weight: 400, family: SERIF, style: 'italic', lh: 1.2 }));
    }, qx, 1.98);
    const st = addStation({
      id: 'seuil', kind: 'text', room, no: nextNo(),
      title: () => t({ fr: 'Énoncé', en: 'Statement' }), sub: () => t({ fr: 'Design', en: 'Design' }),
      center: new THREE.Vector3(qx + 1.75, 1.75, 0.02), w: 3.6, h: 1.9, frames: [], tagAt: new THREE.Vector3(qx, 0.72, 0.02),
    });
    room.stations.push(st);
    X = Math.max(qx + 3.5, rx + roles.w) + D.MARGIN + 0.4;
    closeRoom(room);
  }

  /* ---------- salles de projets ---------- */
  function projectRoom(key, label, list, decorate) {
    const room = openRoom(key, label);
    const years = list.map((p) => p.yearSort).filter(Boolean);
    const title = roomTitle(room, X + D.MARGIN, () => `${list.length} ${t({ fr: 'projets', en: 'projects' })} · ${Math.min(...years)}–${Math.max(...years)}`);
    let x = X + D.MARGIN + Math.max(title.w, 3.4) + 1.1;
    const placed = [];
    for (const p of list) {
      const im = coverOf(p);
      const { w, h } = hangSize(im.w / im.h);
      const f = addFrame(x + w / 2 + 0.03, D.EYE, w, h, { image: im });
      const st = addStation({
        id: `projet/${p.slug}`, kind: 'project', project: p, room, no: nextNo(),
        title: () => t(p.title), sub: () => [t(p.client), p.year].filter(Boolean).join(', '),
        ...boundsOf([f]), frames: [f],
      });
      room.stations.push(st); placed.push(f);
      x += f.ow + D.GAP;
    }
    X = x - D.GAP + D.MARGIN;
    decorate?.(room, placed);
    closeRoom(room);
    return room;
  }

  projectRoom('expositions', ui.expositions, projectsOf('expositions'), (room, fs) => {
    addBench(fs[2].cx + 0.6, 1.95);
    addBench(fs[7].cx - 0.4, 1.95);
  });

  projectRoom('produits', ui.produits, projectsOf('produits'), (room, fs) => {
    // socle long sous les premiers cadres (comme sur le tracé)
    const a = fs[0].cx - fs[0].ow / 2 - 0.3, b = fs[3].cx + fs[3].ow / 2 + 0.3, top = 0.42;
    draft.box(b - a, top, 0.46, (a + b) / 2, top / 2, 0.25);
    // vitrines sur socle, dans la salle : un volume facetté sous cloche
    const gapX = (i) => (fs[i].cx + fs[i].ow / 2 + fs[i + 1].cx - fs[i + 1].ow / 2) / 2;
    const vitrine = (x, z, h, make) => {
      draft.box(0.46, h, 0.46, x, h / 2, z);
      draft.wireBox(0.46, 0.5, 0.46, x, h + 0.25, z);
      make(x, h, z);
    };
    vitrine(gapX(5) + 0.2, 1.75, 0.78, (x, y, z) => draft.solid(new THREE.CylinderGeometry(0.07, 0.115, 0.24, 8), { position: [x, y + 0.12, z], threshold: 10 }));
    vitrine(gapX(9) + 0.2, 1.75, 0.7, (x, y, z) => { draft.box(0.2, 0.16, 0.12, x - 0.04, y + 0.08, z); draft.box(0.1, 0.26, 0.1, x + 0.1, y + 0.13, z + 0.06); });
    addBench(fs[12].cx - 0.5, 1.95);
  });

  /* ---------- salle Art ---------- */
  {
    const room = openRoom('art', ui.art);
    const series = content.art.series;
    const nWorks = series.reduce((n, s) => n + s.works.length, 0);
    const title = roomTitle(room, X + D.MARGIN, () => `${nWorks} ${t({ fr: 'œuvres', en: 'works' })} · ${series[series.length - 1].year}–${series[0].year}`);
    let x = X + D.MARGIN + Math.max(title.w, 3.0) + 1.1;

    // feuille : démarche artistique
    const sheetStation = (id, w, h, getSheet, titleFn, subFn) => {
      const f = addFrame(x + w / 2 + 0.03, D.EYE + 0.05, w, h, { sheet: getSheet, border: 0.012, depth: 0.02 });
      sheets.push(f);
      const st = addStation({ id, kind: 'text', room, no: nextNo(), title: titleFn, sub: subFn, ...boundsOf([f]), frames: [f] });
      room.stations.push(st);
      x += f.ow + D.GAP;
      return st;
    };
    const A = content.art;
    sheetStation('demarche', 1.05, 1.62, () => ({ title: t(A.statement.title), blocks: [{ quote: `${t({ fr: '« ', en: '“' })}${t(A.statement.quote)}${t({ fr: ' »', en: '”' })}` }, ...A.statement.paragraphs.map((p) => ({ text: t(p) }))] }),
      () => t(A.statement.title), () => t({ fr: 'Texte', en: 'Text' }));
    x += 0.35;

    // accrochages par série : les indices choisissent les œuvres montrées au mur
    const HANG = {
      'hiver-2019': { pick: [0, 1, 2, 3, 4, 5, 6, 7], grid: 4, size: 0.56 },
      'automne-2018': { pick: [0], area: 1.5 },
      'hiver-2018': { pick: [0, 1, 2, 3], area: 0.95 },
      'automne-2017': { pick: [0], area: 1.25 },
      'hiver-2017': { pick: [5, 6, 7, 8, 9], area: 0.6, maxH: 1.95 },
      'automne-2016': { pick: [1, 2, 8], area: 1.05 },
      'hiver-2016': { pick: [1, 6, 10, 15], area: 1.0 },
      'automne-2015': { pick: [3, 5], area: 1.0 },
    };
    for (const s of series) {
      const cfg = HANG[s.slug] ?? { pick: [0], area: 1.2 };
      const works = cfg.pick.map((i) => s.works[i]).filter(Boolean);
      const fs = [];
      const inner = lowMemory ? 0.5 : 0.42;
      if (cfg.grid) {
        const n = cfg.grid, sz = cfg.size, g = 0.16, rowsN = Math.ceil(works.length / n);
        works.forEach((w, i) => {
          const col = i % n, row = Math.floor(i / n);
          const cy = D.EYE + ((rowsN - 1) / 2 - row) * (sz + g);
          fs.push(addFrame(x + sz / 2 + col * (sz + g) + 0.03, cy, sz, sz, { image: w, border: 0.02 }));
        });
        x += n * (sz + g) - g + 0.06;
      } else {
        for (const w of works) {
          const { w: fw, h: fh } = hangSize(w.w / w.h, cfg.area, 2.0, cfg.maxH ?? 1.8);
          fs.push(addFrame(x + fw / 2 + 0.03, D.EYE, fw, fh, { image: w, border: 0.02 }));
          x += fw + 0.06 + inner;
        }
        x -= inner;
      }
      const st = addStation({
        id: `art/${s.slug}`, kind: 'series', series: s, room, no: nextNo(),
        title: () => t(s.title), sub: () => `${s.works.length} ${t(s.works.length > 1 ? { fr: 'œuvres', en: 'works' } : { fr: 'œuvre', en: 'work' })}`,
        ...boundsOf(fs), frames: fs,
      });
      room.stations.push(st);
      x += D.GAP + 0.35;
    }
    x -= 0.35;
    sheetStation('manifeste', 1.05, 1.62, () => ({ title: t(A.manifesto.title), blocks: [{ head: t(A.manifesto.subtitle) }, ...A.manifesto.paragraphs.map((p) => ({ text: t(p) })), { head: A.manifesto.signatories.join(' · ') }] }),
      () => t(A.manifesto.title), () => t(A.manifesto.subtitle));
    X = x - D.GAP + D.MARGIN;
    addBench(room.x0 + (X - room.x0) * 0.42, 1.95);
    addBench(room.x0 + (X - room.x0) * 0.78, 1.95);
    closeRoom(room);
  }

  /* ---------- À propos ---------- */
  {
    const room = openRoom('a-propos', ui.about);
    const title = roomTitle(room, X + D.MARGIN, () => `${t(about.location)} · ${t(about.coords)}`);
    let x = X + D.MARGIN + Math.max(title.w, 3.0) + 1.1;
    const P = about.portrait.main;
    let portraitFrame = null;
    if (P) {
      const { w, h } = hangSize(P.w / P.h, 1.5, 2, 1.75);
      portraitFrame = addFrame(x + w / 2 + 0.03, D.EYE + 0.05, w, h, { image: P });
      x += portraitFrame.ow + D.GAP;
    }
    const bioSheet = addFrame(x + 1.05 / 2 + 0.03, D.EYE + 0.05, 1.05, 1.62, {
      sheet: () => ({ title: t({ fr: 'Biographie', en: 'Biography' }), blocks: about.bio.map((p) => ({ text: t(p) })) }), border: 0.012, depth: 0.02,
    });
    sheets.push(bioSheet);
    const bioFrames = portraitFrame ? [portraitFrame, bioSheet] : [bioSheet];
    room.stations.push(addStation({ id: 'a-propos', kind: 'text', room, no: nextNo(), title: () => t({ fr: 'Biographie', en: 'Biography' }), sub: () => about.name, ...boundsOf(bioFrames), frames: bioFrames }));
    x += bioSheet.ow + D.GAP;

    const cv = content.cv;
    const cvBlocks = () => {
      const out = [];
      for (const key of ['practice', 'education', 'awards', 'exhibitions']) {
        out.push({ head: t(ui[key]).toUpperCase() });
        for (const it of cv[key]) out.push({ text: [yearsLabel(it.years), t(it.title), t(it.org)].filter(Boolean).join(' — ') });
      }
      return out;
    };
    const cvSheet = addFrame(x + 1.05 / 2 + 0.03, D.EYE + 0.05, 1.05, 1.62, { sheet: () => ({ title: 'CV', blocks: cvBlocks() }), border: 0.012, depth: 0.02 });
    sheets.push(cvSheet);
    room.stations.push(addStation({ id: 'cv', kind: 'text', room, no: nextNo(), title: () => 'CV', sub: () => t({ fr: 'Parcours', en: 'Background' }), ...boundsOf([cvSheet]), frames: [cvSheet] }));
    x += cvSheet.ow + D.MARGIN + 2.6;
    X = x;
    closeRoom(room, { last: true });

    // mur du fond (est) : contact
    const endX = X;
    const endGeo = new THREE.BoxGeometry(D.WALL_T, D.H, D.DEPTH + 4);
    draft.solid(endGeo, { position: [endX + D.WALL_T / 2, D.H / 2, (D.DEPTH + 4) / 2 - 0.001] });
    draft.seg('thin', [endX - 0.001, 0.11, 0], [endX - 0.001, 0.11, D.DEPTH + 4]);
    const cz = D.PATH_Z;
    const contact = addLettering(() => [
      { text: String(rooms.length).padStart(2, '0'), size: 0.17, weight: 500, tracking: 0.02 },
      { text: t(ui.contact), size: 0.66, weight: 800, tracking: -0.025, before: 0.1 },
      { text: about.email, size: 0.2, weight: 500, before: 0.2 },
      { text: 'LinkedIn · Facebook', size: 0.135, weight: 500, before: 0.12, color: '#6f6f6f' },
    ], endX - 0.012, 2.9, cz - 2.1, { rotationY: -Math.PI / 2, alongZ: 1 });
    room.stations.push(addStation({
      id: 'contact', kind: 'text', room, no: nextNo(), title: () => t(ui.contact), sub: () => about.email,
      center: new THREE.Vector3(endX - 0.02, 1.9, cz - 2.1 + contact.w / 2), w: Math.max(contact.w, 3.2), h: 2.0, frames: [],
      normal: new THREE.Vector3(-1, 0, 0), right: new THREE.Vector3(0, 0, 1),
      tagAt: new THREE.Vector3(endX - 0.02, 0.95, cz - 2.1),
    }));
    // mur sud de la dernière salle (visible quand on se retourne vers le fond)
    draft.box(room.x1 - room.x0, D.H, 0.2, (room.x0 + room.x1) / 2, D.H / 2, D.DEPTH + 0.1 + 4);
  }
  const X_END = X;

  /* ---------- mur principal, sol, plafond ---------- */
  {
    const wall = new THREE.PlaneGeometry(X_END + 6, D.H);
    draft.solid(wall, { position: [(X_END - 6) / 2, D.H / 2, 0], edges: false });
    draft.seg('bold', [-6, 0, 0], [X_END, 0, 0]);          // sol / mur
    draft.seg('thin', [-6, 0.11, 0.002], [X_END, 0.11, 0.002]); // plinthe
    draft.seg('thin', [-6, D.H, 0], [X_END, D.H, 0]);       // plafond / mur
    // retour de mur à l'entrée (ouest)
    draft.box(D.WALL_T, D.H, D.DEPTH, -6 - D.WALL_T / 2, D.H / 2, D.DEPTH / 2);
    // joints de sol très pâles : donnent la profondeur pendant le déplacement
    for (let x = 0; x <= X_END; x += 3) draft.seg('faint', [x, 0.001, 0.02], [x, 0.001, D.DEPTH + 3]);
    for (const z of [3, 6, 9]) draft.seg('faint', [-6, 0.001, z], [X_END, 0.001, z]);
  }

  scene.add(draft.finish({ thin: 1.15, bold: 2.1, faint: 1 }));

  /* ---------- chemin de visite ---------- */
  const pathX0 = 5.2;
  const pathX1 = X_END - 5.6;
  const path = { x0: pathX0, x1: pathX1, length: pathX1 - pathX0 };

  /* ---------- textures ---------- */
  const loader = new THREE.TextureLoader();
  function loadFrame(f, onReady) {
    if (f.state !== 'idle') return;
    f.state = 'loading';
    const done = (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAnisotropy;
      f.material.map = tex; f.material.needsUpdate = true; f.plane.visible = true; f.state = 'ready';
      onReady?.(f);
    };
    if (f.sheet) {
      const tex = new THREE.CanvasTexture(drawSheet({ ...f.sheet(), w: f.w, h: f.h }));
      done(tex);
    } else {
      loader.load(asset(f.image.thumb), done, undefined, () => { f.state = 'error'; });
    }
  }
  /** De près (cadre choisi), remplace la vignette par l'image d'origine. */
  function upgradeFrame(f, onReady) {
    if (f.state !== 'ready' || f.sheet || f.hires || !f.image || f.image.src === f.image.thumb) return;
    f.hires = 'loading';
    loader.load(asset(f.image.src), (tex) => {
      if (f.state !== 'ready') { tex.dispose(); f.hires = false; return; }
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAnisotropy;
      f.material.map?.dispose(); f.material.map = tex; f.material.needsUpdate = true; f.hires = true;
      onReady?.(f);
    }, undefined, () => { f.hires = false; });
  }
  function unloadFrame(f) {
    if (f.state !== 'ready') return;
    f.hires = false;
    f.material.map?.dispose(); f.material.map = null; f.material.opacity = 0; f.opacity = 0; f.plane.visible = false; f.state = 'idle';
  }
  function redrawText() {
    for (const l of letterings) l.redraw();
    for (const f of sheets) if (f.state === 'ready') { f.material.map?.dispose(); f.material.map = new THREE.CanvasTexture(drawSheet({ ...f.sheet(), w: f.w, h: f.h })); f.material.map.colorSpace = THREE.SRGBColorSpace; f.material.map.anisotropy = maxAnisotropy; f.material.needsUpdate = true; }
  }

  return { scene, draft, frames, stations, rooms, path, X_END, loadFrame, upgradeFrame, unloadFrame, redrawText };
}
