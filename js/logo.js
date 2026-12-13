// ─────────────────────────────────────────────────────────────
//  Twin Sparrows logo mark: two sparrows facing each other on a leafy branch.
//  One description, two outputs: inline SVG for the page and canvas drawing for the 3D bottle labels.
// ─────────────────────────────────────────────────────────────

// viewBox of the mark (x y w h)
export const LOGO_BOX = [0, 9, 120, 52];

// default colours (the sparrows of the pamphlet: slate cap, white cheek, buff belly, barred wings, teal leaves)
const COL = {
  tail: '#4A4440', body: '#7A6E61', belly: '#EEDDB3', wing: '#5A5047', bar: '#F6F0E2', cap: '#3B3937',
  cheek: '#F8F3E7', eye: '#161311', hl: '#FFFFFF', beak: '#2C2722', leg: '#3A332C', branch: '#6B5646', leaf: '#3F7A68',
};
// single-colour version (on dark backgrounds / gold foil): how strongly each part shows
const MONO = { tail: 1, body: 0.78, belly: 0.42, wing: 1, bar: 0.25, cap: 1, cheek: 0.2, eye: 1, hl: 0, beak: 1, leg: 1, branch: 1, leaf: 1 };

// One sparrow facing right, feet at (0, 0). d = path, e = ellipse [cx, cy, rx, ry, rotation rad], c = circle [cx, cy, r], s = stroke width
const BIRD = [
  { k: 'tail', d: 'M-6 -9.6 L-19.6 4.2 L-15.6 7 L-2.4 -4.2 Z' },
  { k: 'body', e: [-1, -13.6, 10.2, 12.6, 0.48] },
  { k: 'belly', e: [2.4, -11.6, 7.2, 9.9, 0.3] },
  { k: 'wing', d: 'M0.6 -21.6 C-5 -22.2 -11 -17.4 -12.1 -11.2 C-12.6 -6.6 -10.6 -3.4 -8 -2.4 C-3 -5.8 2 -11 3.3 -16.4 C3.8 -19 2.6 -21.1 0.6 -21.6 Z' },
  { k: 'bar', d: 'M-9.2 -13.8 C-6 -14.2 -2.8 -13.4 0.2 -11.6', s: 0.95 },
  { k: 'bar', d: 'M-9.6 -9.2 C-7 -9.6 -4.4 -9 -2.2 -7.4', s: 0.95 },
  { k: 'cap', c: [6.2, -26.4, 6.3] },
  { k: 'cheek', e: [7.9, -24.2, 3.9, 2.7, 0.18] },
  { k: 'eye', c: [9.4, -27.2, 1.12] },
  { k: 'hl', c: [9.75, -27.55, 0.36] },
  { k: 'beak', d: 'M11.9 -27.4 L15.9 -25.9 L11.9 -24.3 Z' },
  { k: 'leg', d: 'M-1.6 -2.6 L-2.5 1.4 M2.7 -2.6 L2.3 1.4', s: 1.2 },
];
const LEAF = 'M0 0C3 -2.9 7 -2.9 10 0C7 2.9 3 2.9 0 0Z';
const BRANCH = [
  { k: 'branch', d: 'M5 50 C20 45.4 32 48 45 47.6 C56 47.2 64 47.1 75 46.6 C88 46.1 100 43.2 114.5 46', s: 2.5 },
  { k: 'branch', d: 'M17.5 47.3 C15 43 12.4 40.6 8.6 39.4 M28.5 48 C27.2 51.6 25 54.2 21.6 55.6 M100.5 44.4 C103 40 106 37.6 110.6 36.6 M90 45.7 C92 49.6 94.6 52.2 98.2 53.4', s: 1.7 },
];
// [x, y, rotation in degrees] — the leaf grows from (x, y) in that direction
const LEAVES = [[8.8, 39.5, 205], [5.6, 49.8, 168], [21.8, 55.5, 128], [13.4, 44.2, 236], [110.4, 36.7, -22], [114.2, 46, 6], [98, 53.3, 52], [105.8, 40.4, -64]];
const BIRDS = [[41.5, 47.7, 1], [79, 46.4, -1]]; // feet position + facing (1 = right, -1 = mirrored)

const fmt = (n) => +n.toFixed(2);
function shapeSVG(p, extra = '') {
  const cls = `sp-${p.k}`;
  if (p.c) return `<circle class="${cls}" cx="${p.c[0]}" cy="${p.c[1]}" r="${p.c[2]}"${extra}/>`;
  if (p.e) { const [cx, cy, rx, ry, rot] = p.e; return `<ellipse class="${cls}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${fmt(rot * 57.2958)} ${cx} ${cy})"${extra}/>`; }
  if (p.s) return `<path class="${cls}" d="${p.d}" fill="none" stroke-width="${p.s}" stroke-linecap="round"${extra}/>`;
  return `<path class="${cls}" d="${p.d}"${extra}/>`;
}

/** The mark as an <svg> string. Colours come from CSS classes (.sp-*), see css/style.css (.logo-mark). */
export function sparrowsSVG(cls = '') {
  const birds = BIRDS.map(([x, y, f]) => `<g transform="translate(${x} ${y}) scale(${f} 1)">${BIRD.map((p) => shapeSVG(p)).join('')}</g>`).join('');
  const leaves = LEAVES.map(([x, y, r]) => `<path class="sp-leaf" d="${LEAF}" transform="translate(${x} ${y}) rotate(${r})"/>`).join('');
  return `<svg class="logo-mark ${cls}" viewBox="${LOGO_BOX.join(' ')}" aria-hidden="true" focusable="false">${BRANCH.map((p) => shapeSVG(p)).join('')}${leaves}${birds}</svg>`;
}

/** One sparrow on its own (the chat assistant's avatar). Head parts are grouped (.sp-head) so CSS can make it peck/tilt. */
export function sparrowSVG(cls = '') {
  const HEAD = new Set(['cap', 'cheek', 'eye', 'hl', 'beak']);
  const body = BIRD.filter((p) => !HEAD.has(p.k)).map((p) => shapeSVG(p)).join('');
  const head = BIRD.filter((p) => HEAD.has(p.k)).map((p) => shapeSVG(p)).join('');
  return `<svg class="logo-mark ${cls}" viewBox="-21 -35 39 44" aria-hidden="true" focusable="false">${body}<g class="sp-head">${head}</g></svg>`;
}

/** Draw the mark on a 2D canvas: top-left corner at (x, y), w wide. mono = one colour (e.g. foil) instead of full colour. */
export function drawSparrows(g, x, y, w, { mono = null, colors = {} } = {}) {
  const C = { ...COL, ...colors };
  const k = w / LOGO_BOX[2];
  g.save();
  g.translate(x, y); g.scale(k, k); g.translate(-LOGO_BOX[0], -LOGO_BOX[1]);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const paint = (p) => {
    const a = mono ? MONO[p.k] : 1;
    if (!a) return;
    const col = mono || C[p.k];
    g.globalAlpha = a;
    if (p.c) { g.beginPath(); g.arc(p.c[0], p.c[1], p.c[2], 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
    else if (p.e) { g.beginPath(); g.ellipse(p.e[0], p.e[1], p.e[2], p.e[3], p.e[4], 0, Math.PI * 2); g.fillStyle = col; g.fill(); }
    else if (p.s) { g.strokeStyle = col; g.lineWidth = p.s; g.stroke(new Path2D(p.d)); }
    else { g.fillStyle = col; g.fill(new Path2D(p.d)); }
  };
  BRANCH.forEach(paint);
  const leaf = new Path2D(LEAF);
  for (const [lx, ly, r] of LEAVES) {
    g.save(); g.translate(lx, ly); g.rotate(r * Math.PI / 180);
    g.globalAlpha = 1; g.fillStyle = mono || C.leaf; g.fill(leaf); g.restore();
  }
  for (const [bx, by, f] of BIRDS) {
    g.save(); g.translate(bx, by); g.scale(f, 1);
    BIRD.forEach(paint);
    g.restore();
  }
  g.restore();
}
