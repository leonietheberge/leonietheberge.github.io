/**
 * scribble.js — le héro est une feuille : on y trace des lignes.
 * Clin d'œil à la démarche artistique (« Je dessine récurremment des lignes
 * et des traits […] d'une manière spontanée, impulsivement »).
 *
 *  - souris / stylet : on dessine en glissant ;
 *  - doigt : le défilement de la page reste prioritaire ; on dessine seulement
 *    après avoir activé le mode « Dessiner ».
 * Les traits sont conservés en coordonnées relatives : ils survivent au
 * redimensionnement et changent de couleur avec l'humeur.
 */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initScribble(canvas, { color, onChange = () => {} }) {
  const ctx = canvas.getContext('2d');
  let W = 1, H = 1, dpr = 1;
  let strokes = []; // { pts: [[x/W, y/H], …], w }
  let cur = null, pid = null, touchMode = false, frame = 0, seedTimer = 0;

  const lineW = () => Math.max(3.5, Math.min(7, W / 220));

  function draw() {
    frame = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = ctx.fillStyle = color();
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const s of strokes) {
      const p = s.pts;
      ctx.lineWidth = s.w * lineW();
      if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0][0] * W, p[0][1] * H, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); continue; }
      ctx.beginPath();
      ctx.moveTo(p[0][0] * W, p[0][1] * H);
      for (let i = 1; i < p.length - 1; i++) {
        const mx = ((p[i][0] + p[i + 1][0]) / 2) * W, my = ((p[i][1] + p[i + 1][1]) / 2) * H;
        ctx.quadraticCurveTo(p[i][0] * W, p[i][1] * H, mx, my);
      }
      const l = p[p.length - 1];
      ctx.lineTo(l[0] * W, l[1] * H);
      ctx.stroke();
    }
  }
  const redraw = () => { if (!frame) frame = requestAnimationFrame(draw); };

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    draw();
  }
  new ResizeObserver(resize).observe(canvas);

  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };

  canvas.addEventListener('pointerdown', (e) => {
    if (pid !== null) return;
    if (e.pointerType === 'touch' && !touchMode) return; // le doigt fait défiler la page
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    stopSeed();
    pid = e.pointerId;
    try { canvas.setPointerCapture(pid); } catch { /* pointeur synthétique */ }
    cur = { pts: [pos(e)], w: 0.85 + Math.random() * 0.45 };
    strokes.push(cur);
    redraw();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid || !cur) return;
    const evs = e.getCoalescedEvents?.() ?? [];
    for (const ev of evs.length ? evs : [e]) {
      const p = pos(ev), l = cur.pts[cur.pts.length - 1];
      if (Math.hypot((p[0] - l[0]) * W, (p[1] - l[1]) * H) > 2.5) cur.pts.push(p);
    }
    redraw();
  });
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null; cur = null;
    // garde la mémoire raisonnable : on oublie les plus vieux traits
    let n = strokes.reduce((a, s) => a + s.pts.length, 0);
    while (n > 9000 && strokes.length > 1) n -= strokes.shift().pts.length;
    redraw();
    onChange(strokes.length);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  /* --- un premier trait se dessine tout seul, en guise d'invitation --- */
  function stopSeed() { if (seedTimer) { cancelAnimationFrame(seedTimer); seedTimer = 0; } }
  /**
   * @param {{ x: number, y: number, len: number, loops: number }} pose — en pixels, dans le repère du canevas :
   *        point de départ (x, y = ligne de base), longueur parcourue et nombre de boucles.
   */
  function seed({ x, y, len, loops }) {
    // une ligne cursive à boucles (cycloïde allongée), comme une signature qui s'échauffe
    const turns = loops * 2 * Math.PI;
    const a = len / (turns + 1.8); // avance par radian
    const b = a * 1.8; // rayon des boucles (> avance : la ligne revient sur elle-même)
    const pts = [];
    const N = 60 * loops + 40;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const th = Math.PI - 0.9 + u * (turns + 1.8);
      const grow = 0.72 + 0.4 * Math.sin(u * Math.PI); // les boucles enflent puis retombent
      const px = x + a * (th - Math.PI + 0.9) - b * grow * Math.sin(th);
      const py = y - b * 1.35 * grow * Math.cos(th) - 0.05 * (px - x) + 2 * Math.sin(u * 19);
      pts.push([px / W, py / H]);
    }
    const s = { pts: [], w: 1 };
    strokes.push(s);
    if (reduced()) { s.pts = pts; draw(); onChange(strokes.length); return; }
    const t0 = performance.now(), dur = 1500;
    const run = (now) => {
      const u = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - u, 2.2);
      s.pts = pts.slice(0, Math.max(2, Math.round(e * pts.length)));
      draw();
      if (u < 1) seedTimer = requestAnimationFrame(run);
      else { seedTimer = 0; onChange(strokes.length); }
    };
    seedTimer = requestAnimationFrame(run);
  }

  return {
    resize,
    redraw: draw,
    seed,
    clear() { stopSeed(); strokes = []; draw(); onChange(0); },
    count: () => strokes.length,
    /** Mode tactile : true = le doigt dessine (et ne fait plus défiler le héro). */
    setTouchMode(on) { touchMode = on; canvas.classList.toggle('is-drawing-touch', on); },
    get touchMode() { return touchMode; },
  };
}
