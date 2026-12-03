/**
 * drag.js — déplacer, lancer et faire pivoter un élément (souris, doigt, stylet).
 * Petit moteur maison : pas de bibliothèque de physique.
 *
 *  - on saisit l'élément là où on le touche : tiré par un coin, il pivote ;
 *  - au relâchement, il glisse sur son élan puis s'arrête (friction) ;
 *  - il rebondit mollement sur les bords de son contenant.
 */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const active = new Set();
let raf = 0;
function tick() {
  raf = 0;
  for (const m of active) if (!m.step()) active.delete(m);
  if (active.size) raf = requestAnimationFrame(tick);
}
const kick = (m) => { active.add(m); if (!raf) raf = requestAnimationFrame(tick); };

export class Mover {
  /**
   * @param {HTMLElement} el
   * @param {{ container: HTMLElement, maxR?: number, overhang?: number, isEnabled?: () => boolean,
   *           onGrab?: (m: Mover) => void, onDrop?: (m: Mover) => void }} opts
   */
  constructor(el, opts) {
    this.el = el;
    this.o = { maxR: 30, overhang: 0.3, isEnabled: () => true, ...opts };
    this.x = 0; this.y = 0; this.r = 0;
    this.vx = 0; this.vy = 0; this.vr = 0;
    this.dragging = false; this.pid = null; this.suppressClick = false;
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    el.addEventListener('pointerup', (e) => this.up(e));
    el.addEventListener('pointercancel', (e) => this.up(e));
    el.addEventListener('lostpointercapture', (e) => { if (this.pid === e.pointerId) this.up(e); });
    // un glisser ne doit pas déclencher le clic (ni l'ouverture du lien)
    el.addEventListener('click', (e) => {
      if (this.suppressClick) { e.preventDefault(); e.stopPropagation(); this.suppressClick = false; }
    }, true);
    el.addEventListener('dragstart', (e) => e.preventDefault());
  }

  get transform() { return `translate3d(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px, 0) rotate(${this.r.toFixed(2)}deg)`; }
  apply() { this.el.style.transform = this.transform; }
  clear() { active.delete(this); this.el.style.transform = ''; this.vx = this.vy = this.vr = 0; }
  size() { return { w: this.el.offsetWidth, h: this.el.offsetHeight }; }
  stop() { active.delete(this); this.vx = this.vy = this.vr = 0; }

  /** Position immédiate (coin supérieur gauche, dans le repère du contenant). */
  place(x, y, r = this.r) { this.stop(); this.x = x; this.y = y; this.r = r; this.apply(); }

  /** Déplacement animé vers une nouvelle pose. */
  moveTo(x, y, r = this.r, { duration = 700, delay = 0, easing = 'cubic-bezier(.3,1.22,.5,1)' } = {}) {
    const from = this.transform;
    this.place(x, y, r);
    if (reduced()) return;
    this.el.getAnimations().forEach((a) => a.cancel());
    this.el.animate([{ transform: from }, { transform: this.transform }], { duration, delay, easing, fill: 'backwards' });
  }

  /** Garde le centre de l'élément à l'intérieur du contenant (léger débordement permis). */
  limits() {
    const { w, h } = this.size();
    const W = this.o.container.clientWidth, H = this.o.container.clientHeight;
    const ox = w * (0.5 - this.o.overhang), oy = h * (0.5 - this.o.overhang);
    return { minX: ox - w / 2, maxX: Math.max(ox - w / 2, W - ox - w / 2), minY: oy - h / 2, maxY: Math.max(oy - h / 2, H - oy - h / 2) };
  }
  constrain() {
    const l = this.limits();
    this.x = clamp(this.x, l.minX, l.maxX);
    this.y = clamp(this.y, l.minY, l.maxY);
  }

  point(e) {
    const b = this.o.container.getBoundingClientRect();
    return { x: e.clientX - b.left - this.o.container.clientLeft, y: e.clientY - b.top - this.o.container.clientTop };
  }

  down(e) {
    if (!this.o.isEnabled() || this.pid !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.pid = e.pointerId;
    try { this.el.setPointerCapture(e.pointerId); } catch { /* pointeur synthétique */ }
    this.stop();
    this.el.getAnimations().forEach((a) => { if (a.effect?.getKeyframes?.().some((k) => 'transform' in k)) a.cancel(); });
    const p = this.point(e);
    const { w, h } = this.size();
    const cx = this.x + w / 2, cy = this.y + h / 2;
    // point de prise, dans le repère (non pivoté) de l'élément
    const a = (-this.r * Math.PI) / 180;
    const dx = p.x - cx, dy = p.y - cy;
    this.grab = { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a), w, h };
    this.last = { ...p, t: performance.now() };
    this.travel = 0;
    this.dragging = false;
    this.o.onGrab?.(this);
  }

  move(e) {
    if (e.pointerId !== this.pid) return;
    const p = this.point(e);
    const now = performance.now();
    const dx = p.x - this.last.x, dy = p.y - this.last.y;
    this.travel += Math.hypot(dx, dy);
    if (!this.dragging) {
      if (this.travel < 6) { this.last = { ...p, t: now }; return; }
      this.dragging = true;
      this.el.classList.add('is-dragging');
    }
    const { w, h } = this.grab;
    // couple : tirer loin du centre fait tourner la feuille
    const cx = this.x + w / 2, cy = this.y + h / 2;
    const lx = this.last.x - cx, ly = this.last.y - cy;
    let dr = 0;
    if (!reduced()) {
      dr = clamp(((lx * dy - ly * dx) / (w * h)) * 55, -9, 9);
      this.r = clamp(this.r + dr, -this.o.maxR, this.o.maxR);
    }
    const a = (this.r * Math.PI) / 180;
    const gx = this.grab.x * Math.cos(a) - this.grab.y * Math.sin(a);
    const gy = this.grab.x * Math.sin(a) + this.grab.y * Math.cos(a);
    this.x = p.x - gx - w / 2;
    this.y = p.y - gy - h / 2;
    this.constrain();
    const dt = Math.max(4, now - this.last.t);
    const k = 16.7 / dt;
    this.vx = this.vx * 0.5 + dx * k * 0.5;
    this.vy = this.vy * 0.5 + dy * k * 0.5;
    this.vr = this.vr * 0.5 + dr * k * 0.5;
    this.last = { ...p, t: now };
    this.apply();
  }

  up(e) {
    if (e.pointerId !== this.pid) return;
    this.pid = null;
    try { this.el.releasePointerCapture(e.pointerId); } catch { /* déjà relâché */ }
    if (!this.dragging) return; // simple clic : le navigateur s'en occupe
    this.dragging = false;
    this.el.classList.remove('is-dragging');
    this.suppressClick = true;
    setTimeout(() => { this.suppressClick = false; }, 60);
    // si le pointeur s'est immobilisé avant le relâchement, pas d'élan
    if (performance.now() - this.last.t > 90) this.vx = this.vy = this.vr = 0;
    this.vx = clamp(this.vx, -60, 60); this.vy = clamp(this.vy, -60, 60); this.vr = clamp(this.vr, -6, 6);
    if (reduced()) this.stop(); else kick(this);
    this.o.onDrop?.(this);
  }

  /** Un pas d'élan ; retourne false quand l'élément s'est arrêté. */
  step() {
    this.x += this.vx; this.y += this.vy;
    this.r = clamp(this.r + this.vr, -this.o.maxR, this.o.maxR);
    this.vx *= 0.93; this.vy *= 0.93; this.vr *= 0.9;
    const l = this.limits();
    if (this.x < l.minX) { this.x = l.minX; this.vx = Math.abs(this.vx) * 0.45; this.vr += this.vy * 0.02; }
    if (this.x > l.maxX) { this.x = l.maxX; this.vx = -Math.abs(this.vx) * 0.45; this.vr -= this.vy * 0.02; }
    if (this.y < l.minY) { this.y = l.minY; this.vy = Math.abs(this.vy) * 0.45; this.vr -= this.vx * 0.02; }
    if (this.y > l.maxY) { this.y = l.maxY; this.vy = -Math.abs(this.vy) * 0.45; this.vr += this.vx * 0.02; }
    this.apply();
    return Math.abs(this.vx) + Math.abs(this.vy) + Math.abs(this.vr) > 0.12;
  }

  /** Déplacement au clavier. */
  nudge(dx, dy) {
    this.stop();
    this.x += dx; this.y += dy;
    this.constrain();
    this.apply();
  }
}

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export { clamp };
