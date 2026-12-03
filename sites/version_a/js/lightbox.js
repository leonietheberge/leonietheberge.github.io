/**
 * lightbox.js — visionneuse d'images sobre et accessible (élément <dialog>).
 * Clavier : ← → (ou Début / Fin), Échap pour fermer. Tactile : balayage horizontal.
 */
let dlg, stage, img, cap, count, btnClose, btnPrev, btnNext;
let items = [];
let idx = 0;
let trigger = null;
let token = 0;
let getLabels = () => ({ close: 'Fermer', prev: 'Précédent', next: 'Suivant', viewer: 'Visionneuse' });

const ARROW_L = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M14 8H2.5M7 3.5 2.5 8 7 12.5"/></svg>';
const ARROW_R = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 8h11.5M9 3.5 13.5 8 9 12.5"/></svg>';
const pad2 = (n) => String(n).padStart(2, '0');

/** Fournit les libellés dans la langue courante : () => ({ close, prev, next, viewer }). */
export function setLightboxLabels(fn) { getLabels = fn; }

function build() {
  dlg = document.createElement('dialog');
  dlg.className = 'lb';
  dlg.innerHTML = `
    <div class="lb-top"><span class="lb-count" aria-live="polite"></span><button type="button" class="lb-close"></button></div>
    <div class="lb-stage"><img alt=""><div class="lb-zone prev" aria-hidden="true"></div><div class="lb-zone next" aria-hidden="true"></div></div>
    <div class="lb-bottom"><p class="lb-cap"></p><div class="lb-nav"><button type="button" class="lb-prev"></button><button type="button" class="lb-next"></button></div></div>`;
  document.body.append(dlg);
  stage = dlg.querySelector('.lb-stage');
  img = stage.querySelector('img');
  cap = dlg.querySelector('.lb-cap');
  count = dlg.querySelector('.lb-count');
  btnClose = dlg.querySelector('.lb-close');
  btnPrev = dlg.querySelector('.lb-prev');
  btnNext = dlg.querySelector('.lb-next');

  btnClose.addEventListener('click', () => dlg.close());
  btnPrev.addEventListener('click', () => show(idx - 1));
  btnNext.addEventListener('click', () => show(idx + 1));

  // zones de clic : moitié gauche = précédente, moitié droite = suivante
  let swiped = false;
  stage.addEventListener('click', (e) => {
    if (swiped) { swiped = false; return; }
    if (items.length < 2) { dlg.close(); return; }
    show(idx + (e.target.closest('.lb-zone.prev') ? -1 : 1));
  });
  let x0 = null;
  stage.addEventListener('pointerdown', (e) => { x0 = e.pointerType === 'mouse' ? null : e.clientX; swiped = false; });
  stage.addEventListener('pointerup', (e) => {
    if (x0 == null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 48 && items.length > 1) { swiped = true; show(idx + (dx < 0 ? 1 : -1)); setTimeout(() => { swiped = false; }, 350); }
  });

  dlg.addEventListener('keydown', (e) => {
    if (items.length < 2) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
    else if (e.key === 'Home') { e.preventDefault(); show(0); }
    else if (e.key === 'End') { e.preventDefault(); show(items.length - 1); }
  });
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('lb-open');
    token++;
    img.removeAttribute('src');
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    trigger = null;
  });
  addEventListener('resize', () => { if (dlg.open) fit(); });
}

/** Ajuste l'image à la scène sans jamais l'agrandir au-delà de sa taille réelle. */
function fit() {
  const it = items[idx];
  if (!it) return;
  const pad = parseFloat(getComputedStyle(dlg.querySelector('.lb-top')).paddingLeft) || 16;
  const bw = stage.clientWidth - 2 * pad;
  const bh = stage.clientHeight;
  const s = Math.min(bw / it.w, bh / it.h, 1);
  img.style.width = `${Math.max(1, Math.floor(it.w * s))}px`;
  img.style.height = `${Math.max(1, Math.floor(it.h * s))}px`;
}

function show(i) {
  idx = (i + items.length) % items.length;
  const it = items[idx];
  const my = ++token;
  img.alt = it.alt || '';
  count.textContent = `${pad2(idx + 1)} / ${pad2(items.length)}`;
  cap.textContent = it.caption || '';
  fit();
  if (it.thumb && it.thumb !== it.src) {
    // la vignette est déjà en cache : on l'affiche, puis on passe à la pleine résolution
    img.src = it.thumb;
    img.classList.add('loading');
    const full = new Image();
    full.onload = full.onerror = () => { if (my === token) { img.src = it.src; img.classList.remove('loading'); } };
    full.src = it.src;
  } else {
    img.src = it.src;
    img.classList.remove('loading');
  }
  if (items.length > 1) {
    for (const d of [1, -1]) { const n = items[(idx + d + items.length) % items.length]; if (n !== it) new Image().src = n.src; }
  }
}

/**
 * @param {{src:string, thumb?:string, w:number, h:number, alt?:string, caption?:string}[]} list
 * @param {number} index  image à afficher en premier
 * @param {HTMLElement} [from]  élément qui reprendra le focus à la fermeture
 */
export function openLightbox(list, index = 0, from = null) {
  if (!list.length) return;
  if (!dlg) build();
  items = list;
  trigger = from;
  const L = getLabels();
  dlg.setAttribute('aria-label', L.viewer);
  btnClose.textContent = L.close;
  btnPrev.innerHTML = `${ARROW_L}<span>${L.prev}</span>`;
  btnNext.innerHTML = `<span>${L.next}</span>${ARROW_R}`;
  dlg.classList.toggle('single', items.length < 2);
  document.documentElement.classList.add('lb-open');
  dlg.showModal();
  show(index);
}
