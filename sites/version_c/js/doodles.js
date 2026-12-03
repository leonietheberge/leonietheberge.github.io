/**
 * doodles.js — petits dessins au trait, tracés à la main (SVG en ligne).
 * Aucun émoji, aucune police d'icônes. La couleur suit `currentColor`.
 */
const svg = (viewBox, body, { cls = '', w = 2.6, extra = '' } = {}) => {
  const [, , vw, vh] = viewBox.split(' ').map(Number);
  const ar = vw === vh ? '' : ` style="--ar:${(vw / vh).toFixed(3)}"`;
  return `<svg class="doodle${cls ? ` ${cls}` : ''}" viewBox="${viewBox}"${ar} fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra}>${body}</svg>`;
};

export const D = {
  /** astérisque / étincelle à quatre traits */
  star: (cls) => svg('0 0 32 32', '<path d="M16 3.500c-.5 8 .6 17 .100 25M3.500 15.600c8 .9 17-.5 25 .6M7 6.800c5.500 6.200 11.500 11.800 18.200 18.400M25.200 6.300c-6.200 6.200-11.800 12.800-18.500 19"/>', { cls }),
  /** étoile à quatre branches, contour */
  sparkle: (cls) => svg('0 0 32 32', '<path d="M16.200 2.500c1.300 7.200 4.600 11.300 12.800 13.300-7.400 2.200-11.400 6.300-12.900 13.700-1.900-7.500-5.400-11.500-13.600-13.600 7.500-2.100 11.500-6.800 13.700-13.400z"/>', { cls }),
  /** vague de la main */
  wave: (cls) => svg('0 0 44 32', '<path d="M3 20c4.500-9 8.500-9 12 0s7.500 9 12 0 7.500-9 14-2"/>', { cls, w: 3 }),
  /** soulignement en zigzag — s'étire en largeur */
  squiggle: (cls) => svg('0 0 200 16', '<path d="M3 10c11-9 19 7 31-.500s19-8 31 .500 20 7 31 0 19-9 31-.500 20 7 31 0 21-6 39-3"/>', { cls, w: 3, extra: ' preserveAspectRatio="none"' }),
  /** flèche courbe qui invite à dessiner */
  arrowCurve: (cls) => svg('0 0 84 52', '<path d="M4 40C16 12 42 4 60 14c8 4.500 10 14 4 20-5.500 5.500-14 3-14.500-4-.6-8.500 12-13 28-9"/><path d="M68 13.500c3.500 2.300 7 4.500 10.800 6.800-3 3.200-5.500 6.200-7.800 9.700"/>', { cls, w: 2.8 }),
  arrow: (cls) => svg('0 0 32 32', '<path d="M4 16.400c8-.9 16 .7 24-.3"/><path d="M19.500 7.500c2.900 3.100 5.800 5.800 9 8.600-3.400 2.400-6.300 5.200-8.800 8.600"/>', { cls }),
  arrowDown: (cls) => svg('0 0 32 32', '<path d="M16.300 4c-.8 8 .7 16-.2 24"/><path d="M7.500 19.500c3.100 2.900 5.800 5.800 8.600 9 2.400-3.400 5.200-6.300 8.600-8.800"/>', { cls }),
  /** lien externe */
  arrowOut: (cls) => svg('0 0 32 32', '<path d="M7 25.500C12.800 19.200 18.600 13 25 7"/><path d="M11.500 6.600c4.600.500 9.200.6 13.900.3-.2 4.700 0 9.300.7 13.900"/>', { cls }),
  close: (cls) => svg('0 0 32 32', '<path d="M7 7c5.800 6.400 11.800 12.200 18.200 18"/><path d="M25.300 6.600C19 12.800 13.200 18.800 7 25.500"/>', { cls, w: 3 }),
  plus: (cls) => svg('0 0 32 32', '<path d="M16.200 5c-.6 7.300.5 14.600 0 22"/><path d="M5 15.800c7.300.7 14.600-.5 22 .3"/>', { cls, w: 3 }),
  /** deux flèches croisées : mélanger */
  shuffle: (cls) => svg('0 0 34 32', '<path d="M3 9c9-.5 11 14 25 14.200"/><path d="M3 23.500c5 .3 7.500-3 10-6.500m5.500-5.500c2.500-1.700 5.500-2.700 9.500-2.500"/><path d="M24.500 4.800c1.900 1.300 3.700 2.700 5.500 4.200-1.900 1.500-3.600 3.100-5.200 4.900M24.500 18.800c1.900 1.300 3.700 2.700 5.500 4.300-1.900 1.500-3.600 3.100-5.200 4.900"/>', { cls }),
  pencil: (cls) => svg('0 0 32 32', '<path d="M5 27l2.500-8.600L22.300 4l5.800 5.800-14.500 14.600z"/><path d="M19 7.600l5.600 5.700M7.600 18.600l5.800 5.700"/>', { cls }),
  globe: (cls) => svg('0 0 32 32', '<path d="M16.300 3.500c7.200.2 12.300 5.500 12.200 12.700-.1 7-5.600 12.400-12.700 12.300C8.600 28.400 3.400 23 3.500 15.800 3.700 8.800 9.200 3.400 16.300 3.500z"/><path d="M16 3.800c-5.200 6-5.600 18.200 0 24.400M16.400 3.800c5.300 6.200 5.500 18 0 24.400M4 12.500c8 1 16 .9 24 0M4 20c8-.9 16-.8 24 .2"/>', { cls, w: 2.2 }),
  /** épingle de carte */
  pin: (cls) => svg('0 0 32 32', '<path d="M16.200 28.500C10 21.500 7 16.800 7.200 12.200 7.500 7 11.300 3.500 16.300 3.600c5 .1 8.700 3.800 8.600 8.900-.1 4.600-3.200 9.300-8.700 16z"/><path d="M16 9.200c1.900 0 3.300 1.400 3.300 3.200s-1.500 3.200-3.300 3.200-3.200-1.500-3.200-3.200 1.400-3.200 3.200-3.200z"/>', { cls }),
  /** boucle gribouillée */
  loop: (cls) => svg('0 0 64 32', '<path d="M3 22c8-16 22-20 25-10 2.600 8.500-9 14-11 6-2-8.500 14-16 22-9 6.500 5.700 1 15-5.500 12-6-2.800-1-13 10-13.500 6-.3 11 2 17.500 6"/>', { cls }),
  /** crochets de citation tracés à la main */
  spark3: (cls) => svg('0 0 32 32', '<path d="M6 13C7.500 9.500 9.500 6.800 12 4.500M15.500 11.500c.2-3.500.9-6.500 2-9.500M23.500 14.500c2-2.300 4.200-4 6.500-5.200"/>', { cls, w: 3 }),
};

/** Monogramme : les deux pièces du logo (géométrie de shared/img/lt-monogram.svg). */
export const LT = {
  full: '<svg viewBox="0 0 445 612" aria-hidden="true" focusable="false"><path fill="currentColor" d="M0 0h81v222h108v63H0zM216 327h229v63h-74v222h-82V390h-73z"/></svg>',
  l: '<svg viewBox="0 0 189 285" aria-hidden="true" focusable="false"><path d="M0 0h81v222h108v63H0z"/></svg>',
  t: '<svg viewBox="0 0 229 285" aria-hidden="true" focusable="false"><path d="M0 0h229v63h-74v222H73V63H0z"/></svg>',
};
