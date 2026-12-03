/**
 * Version B — « Le mur-parcours » : le portfolio comme une exposition que
 * l'on visite. Le défilement fait avancer le visiteur le long du mur ;
 * un clic sur un cadre s'en approche et ouvre son cartel.
 */
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { buildWorld, DIM } from './world.js';
import { createUI } from './ui.js';
import { onLang, prefersReducedMotion } from '../../shared/js/lt.js';

const canvas = document.getElementById('scene');
const track = document.getElementById('track');
const $loader = document.getElementById('loader');
const $pct = document.getElementById('loader-pct');
const reduced = prefersReducedMotion();
const coarse = matchMedia('(pointer: coarse)').matches;
const rad = THREE.MathUtils.degToRad;
const { clamp, lerp, smoothstep } = THREE.MathUtils;

const setPct = (n) => { $pct.textContent = `${String(Math.round(n)).padStart(2, '0')} %`; };
setPct(4);

/* ------------------------------ polices (pour le lettrage mural) ------------------------------ */
async function fontsReady() {
  const wanted = ['800 80px Graphik', '500 20px Graphik', '400 20px Graphik', '600 20px Graphik', 'italic 400 30px "Lyon Display"'];
  const all = Promise.all(wanted.map((f) => document.fonts.load(f, 'Léonie Théberge œ')));
  await Promise.race([all, new Promise((r) => setTimeout(r, 3500))]);
}

/* ------------------------------ rendu ------------------------------ */
function createRenderer() {
  try {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.setClearColor(0xffffff, 1);
    return r;
  } catch (e) {
    console.warn('WebGL indisponible :', e?.message ?? e);
    return null;
  }
}

async function start() {
  await fontsReady();
  setPct(18);
  const renderer = createRenderer();
  if (!renderer) return startWithoutWebGL();

  const lowMemory = coarse || (navigator.deviceMemory ?? 8) <= 4;
  const world = buildWorld({ maxAnisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), lowMemory });
  const { scene, stations, rooms, frames, path } = world;
  setPct(40);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  const view = { portrait: false, fov: 50, yaw: rad(30), z: DIM.PATH_Z, introZ: 7.6, pxPerM: 230, panel: { x: 0, y: 0 } };

  /* ---------- géométrie de vue selon l'écran ---------- */
  function layout() {
    const w = innerWidth, h = innerHeight, a = w / h;
    view.portrait = a < 0.85;
    view.fov = view.portrait ? 68 : a < 1.35 ? 56 : 48;
    view.yaw = rad(view.portrait ? 19 : a < 1.35 ? 25 : 30);
    view.z = view.portrait ? 3.6 : DIM.PATH_Z;
    view.introZ = view.portrait ? 12.8 : a < 1.35 ? 9 : 7.6;
    view.introYaw = rad(view.portrait ? -1.5 : 9);
    view.pxPerM = view.portrait ? 150 : 185;
    camera.fov = view.fov; camera.aspect = a; camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    track.style.height = `${Math.round(path.length * view.pxPerM + h)}px`;
    // position d'observation de chaque élément le long du chemin
    for (const st of stations) st.s = clamp((st.normal.x < 0 ? path.x1 : st.center.x - view.z * Math.tan(view.yaw)) - path.x0, 0, path.length);
    for (const r of rooms) r.s = r.index ? clamp(r.x0 + 0.4 - path.x0, 0, path.length) : 0;
    invalidate();
  }

  /* ---------- pose sur le chemin ---------- */
  const tmp = { pos: new THREE.Vector3(), dir: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0), look: new THREE.Vector3() };
  function pathPose(s, out) {
    const L = path.length;
    const z = lerp(view.introZ, view.z, smoothstep(s, 0, 6.5));
    let yaw = lerp(view.introYaw, view.yaw, smoothstep(s, 0, 6));
    yaw = lerp(yaw, Math.PI / 2, smoothstep(s, L - 8, L));
    out.pos.set(path.x0 + s, DIM.EYE + lerp(0.12, 0, smoothstep(s, 0, 6)), z);
    out.yaw = yaw; out.pitch = 0;
    return out;
  }
  const quatFrom = (yaw, pitch, q) => {
    tmp.dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    tmp.m.lookAt(new THREE.Vector3(0, 0, 0), tmp.dir, tmp.up);
    return q.setFromRotationMatrix(tmp.m);
  };
  /** Pose rapprochée, face à un élément, décalée pour laisser la place au cartel. */
  function focusPose(st, out) {
    const vT = Math.tan(rad(camera.fov) / 2), hT = vT * camera.aspect;
    const fx = view.panel.x, fy = view.panel.y;           // fraction de l'écran occupée par le cartel
    const availW = (1 - fx) * (fy ? 0.86 : 0.8), availH = (1 - fy) * (fy ? 0.62 : 0.74);
    const d = Math.max(1.25, st.h / (2 * vT * availH), st.w / (2 * hT * availW));
    out.pos.copy(st.center).addScaledVector(st.normal, d).addScaledVector(st.right, fx * hT * d);
    out.pos.y = st.center.y - (fy - (fy ? 0.07 : 0)) * vT * d; // un peu plus bas sur mobile : dégage l'en-tête
    out.yaw = Math.atan2(-st.normal.x, st.normal.z); out.pitch = 0;
    return out;
  }

  /* ---------- état ---------- */
  const state = { s: 0, focus: null, hover: null, mx: 0, my: 0, dirty: true, lastT: performance.now(), programmatic: 0, focusScroll: 0 };
  const cur = { pos: new THREE.Vector3(), q: new THREE.Quaternion(), ready: false };
  const target = { pos: new THREE.Vector3(), q: new THREE.Quaternion(), yaw: 0, pitch: 0 };
  function invalidate() { state.dirty = true; }
  const sFromScroll = () => clamp(scrollY / view.pxPerM, 0, path.length);

  function goToS(s, smooth = true) {
    state.programmatic = performance.now();
    scrollTo({ top: Math.round(s * view.pxPerM), behavior: smooth && !reduced ? 'smooth' : 'auto' });
  }

  /* ---------- survol : cadre moutarde ---------- */
  const hoverGeo = new LineSegmentsGeometry();
  hoverGeo.setPositions(new Float32Array(24));
  const hoverBox = new LineSegments2(hoverGeo, new LineMaterial({ color: 0xd69e3d, linewidth: 2.6 }));
  hoverBox.frustumCulled = false; hoverBox.renderOrder = 4; hoverBox.visible = false;
  scene.add(hoverBox);
  function outline(st) {
    if (!st) { hoverBox.visible = false; return; }
    const m = 0.07, c = st.center, r = st.right, hw = st.w / 2 + m, hh = st.h / 2 + m;
    const o = new THREE.Vector3().copy(c).addScaledVector(st.normal, 0.03);
    const p = (sx, sy) => [o.x + r.x * sx * hw, o.y + sy * hh, o.z + r.z * sx * hw];
    const a = p(-1, -1), b = p(1, -1), cc = p(1, 1), d = p(-1, 1);
    hoverGeo.setPositions([...a, ...b, ...b, ...cc, ...cc, ...d, ...d, ...a]);
    hoverBox.visible = true;
  }

  /* ---------- zones cliquables ---------- */
  const hits = stations.map((st) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(st.w + 0.1, st.h + 0.1), new THREE.MeshBasicMaterial());
    m.position.copy(st.center).addScaledVector(st.normal, 0.06);
    m.rotation.y = Math.atan2(st.normal.x, st.normal.z);
    m.updateMatrixWorld(true);
    m.userData.station = st;
    return m;
  });
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(clientX, clientY) {
    ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(hits, false)[0];
    return hit && hit.distance < 26 ? hit.object.userData.station : null;
  }

  /* ---------- interface ---------- */
  const ui = createUI({
    world, view,
    onOpen: (st) => focus(st),
    onClose: () => unfocus(),
    onRoom: (room) => { unfocus(); goToS(room.s); },
    onStep: (dir) => step(dir),
  });

  function focus(st, { fromHash = false } = {}) {
    if (!st) return;
    state.focus = st;
    state.hover = null; outline(null); canvas.style.cursor = '';
    for (const f of st.frames) { world.loadFrame(f, (g) => { invalidate(); if (!lowMemory) world.upgradeFrame(g, invalidate); }); if (!lowMemory) world.upgradeFrame(f, invalidate); }
    ui.openCartel(st, { updateHash: !fromHash });
    measurePanel();
    state.programmatic = performance.now();
    state.focusScroll = Math.round(st.s * view.pxPerM);
    scrollTo({ top: state.focusScroll, behavior: 'auto' });
    invalidate();
  }
  function unfocus({ updateHash = true } = {}) {
    if (!state.focus) return;
    state.focus = null;
    ui.closeCartel({ updateHash });
    invalidate();
  }
  function step(dir) {
    const i = state.focus ? state.focus.index : nearestStation().index - (dir > 0 ? 1 : 0);
    const next = stations[(i + dir + stations.length) % stations.length];
    focus(next);
  }
  function nearestStation() {
    let best = stations[0], bd = Infinity;
    for (const st of stations) { const d = Math.abs(st.s - state.s); if (d < bd) { bd = d; best = st; } }
    return best;
  }
  function measurePanel() {
    const r = ui.cartelRect();
    if (!r) { view.panel.x = 0; view.panel.y = 0; return; }
    if (r.width < innerWidth * 0.9) { view.panel.x = r.width / innerWidth; view.panel.y = 0; } // panneau latéral
    else { view.panel.x = 0; view.panel.y = Math.min(0.62, r.height / innerHeight); }           // feuille du bas
  }

  /* ---------- événements ---------- */
  addEventListener('resize', () => { layout(); if (state.focus) measurePanel(); });
  addEventListener('scroll', () => {
    if (state.focus && performance.now() - state.programmatic > 400 && Math.abs(scrollY - state.focusScroll) > 60) unfocus();
    invalidate();
  }, { passive: true });
  if (!coarse) {
    addEventListener('pointermove', (e) => {
      state.mx = (e.clientX / innerWidth) * 2 - 1; state.my = (e.clientY / innerHeight) * 2 - 1;
      if (e.target === canvas && !state.focus) {
        const st = pick(e.clientX, e.clientY);
        if (st !== state.hover) { state.hover = st; outline(st); canvas.style.cursor = st ? 'pointer' : ''; ui.setHover(st); }
      } else if (state.hover) { state.hover = null; outline(null); canvas.style.cursor = ''; ui.setHover(null); }
      invalidate();
    }, { passive: true });
  }
  canvas.addEventListener('click', (e) => {
    const st = pick(e.clientX, e.clientY);
    if (st && st !== state.focus) focus(st);
    else if (!st && state.focus) unfocus();
  });
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');
    if (typing) return;
    if (e.key === 'Escape') { if (!ui.escape()) unfocus(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); state.focus ? step(1) : goToS(clamp(state.s + 4, 0, path.length)); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); state.focus ? step(-1) : goToS(clamp(state.s - 4, 0, path.length)); }
  });
  onLang(() => { world.redrawText(); ui.render(); if (state.focus) ui.openCartel(state.focus, { updateHash: false, keepScroll: true }); invalidate(); });

  /* ---------- routes (#/projet/slug, #/art/serie, #/salle/cle, #/cv …) ---------- */
  function applyHash() {
    const id = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    if (!id) { if (state.focus) unfocus({ updateHash: false }); return; }
    if (id.startsWith('salle/')) { const r = rooms.find((x) => x.key === id.slice(6)); if (r) { unfocus({ updateHash: false }); goToS(r.s, cur.ready); } return; }
    if (id === 'index') { ui.openIndex(); return; }
    const st = stations.find((x) => x.id === id);
    if (st && st !== state.focus) focus(st, { fromHash: true });
  }
  addEventListener('hashchange', applyHash);

  /* ---------- boucle ---------- */
  const v3 = new THREE.Vector3();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - state.lastT) / 1000); state.lastT = now;
    state.s = sFromScroll();
    const pose = state.focus ? focusPose(state.focus, tmp) : pathPose(state.s, tmp);
    let yaw = pose.yaw, pitch = pose.pitch;
    if (!state.focus && !coarse && !reduced) { yaw += state.mx * rad(2.6); pitch += -state.my * rad(1.6); }
    target.pos.copy(pose.pos); quatFrom(yaw, pitch, target.q);

    if (!cur.ready || reduced) { cur.pos.copy(target.pos); cur.q.copy(target.q); cur.ready = true; }
    else {
      const k = 1 - Math.exp(-dt * (state.focus ? 4.2 : 6.5));
      cur.pos.lerp(target.pos, k); cur.q.slerp(target.q, k);
    }
    const moving = cur.pos.distanceToSquared(target.pos) > 1e-6 || cur.q.angleTo(target.q) > 1e-4;

    // cadres : chargement paresseux + « révélation » à l'approche (l'esquisse devient l'exposition)
    let fading = false;
    for (const f of frames) {
      const inFocus = state.focus && f.station === state.focus;
      const d = Math.hypot(f.cx - cur.pos.x, cur.pos.z);
      if (f.state === 'idle' && (d < 24 || inFocus)) world.loadFrame(f, invalidate);
      else if (f.state === 'ready' && d > 52 && !inFocus) world.unloadFrame(f);
      if (f.state !== 'ready') continue;
      const want = inFocus ? 1 : 1 - smoothstep(d, 7.5, 13.5);
      if (Math.abs(want - f.opacity) > 0.002) { f.opacity = reduced ? want : lerp(f.opacity, want, 1 - Math.exp(-dt * 5)); fading = true; }
      else f.opacity = want;
      f.material.opacity = f.opacity; f.plane.visible = f.opacity > 0.003;
    }

    if (state.dirty || moving || fading) {
      camera.position.copy(cur.pos); camera.quaternion.copy(cur.q); camera.updateMatrixWorld();
      renderer.render(scene, camera);
      ui.frame({ camera, s: state.s, focus: state.focus, pos: cur.pos, v3 });
      state.dirty = false;
    }
  }

  layout();
  // précharge ce qui se voit en entrant
  const first = frames.filter((f) => f.cx < path.x0 + 26);
  let loaded = 0;
  await Promise.race([
    Promise.all(first.map((f) => new Promise((res) => { world.loadFrame(f, () => { setPct(40 + (++loaded / first.length) * 58); res(); }); if (f.state === 'error') res(); }))),
    new Promise((r) => setTimeout(r, 6000)),
  ]);
  setPct(100);
  ui.render();
  history.scrollRestoration = 'manual';
  if (location.hash.length > 2) applyHash(); else scrollTo(0, 0);
  requestAnimationFrame(tick);
  requestAnimationFrame(() => { document.documentElement.classList.add('is-ready'); $loader.setAttribute('aria-hidden', 'true'); setTimeout(() => $loader.remove(), 900); });

  // accès pour les tests / le débogage
  window.__lt = { world, state, view, goToS, focus: (id) => focus(stations.find((s) => s.id === id)), unfocus, camera };
}

/* ------------------------------ repli sans WebGL ------------------------------ */
function startWithoutWebGL() {
  document.documentElement.classList.add('no-webgl', 'is-ready');
  track.style.height = '0px';
  const ui = createUI({
    world: null, view: null,
    onOpen: (st) => ui.openCartel(st, { updateHash: true }),
    onClose: () => ui.closeCartel({ updateHash: true }),
    onRoom: () => {}, onStep: () => {},
  });
  const applyHash = () => {
    const st = ui.stationById(decodeURIComponent(location.hash.replace(/^#\/?/, '')));
    if (st) ui.openCartel(st, { updateHash: false }); else ui.closeCartel({ updateHash: false });
  };
  ui.render(); ui.openIndex(); applyHash();
  addEventListener('hashchange', applyHash);
  onLang(() => { ui.render(); const st = ui.isOpen(); if (st) ui.openCartel(st, { updateHash: false, keepScroll: true }); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ui.escape()) ui.closeCartel({ updateHash: true }); });
  $loader.remove();
}

start().catch((e) => { console.error(e); startWithoutWebGL(); });
