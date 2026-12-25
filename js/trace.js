/* Artwork -> flat colour regions. No DOM: runs in the browser and in Node. */
(function (root) {
'use strict';

function rgb2lab(r, g, b) {
  const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const R = f(r), G = f(g), B = f(b);
  const h = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = h((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = h(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = h((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/* Histogram the image coarsely; each bin keeps its mean colour. */
function bins(rgba, use) {
  const m = new Map();
  for (let i = 0; i < use.length; i++) {
    if (!use[i]) continue;
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    const k = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3;
    let e = m.get(k);
    if (!e) m.set(k, e = { r: 0, g: 0, b: 0, n: 0 });
    e.r += r; e.g += g; e.b += b; e.n++;
  }
  const out = [...m.values()].sort((a, b) => b.n - a.n).slice(0, 2500);
  for (const e of out) { e.r /= e.n; e.g /= e.n; e.b /= e.n; e.lab = rgb2lab(e.r, e.g, e.b); }
  return out;
}

/* k-means from farthest-point seeds, then merge the cheapest pairs.
   want: number of thread colours, 0 = automatic. bgLab: a colour that must stay on its own. */
function makePalette(rgba, use, want, bgLab) {
  const bs = bins(rgba, use);
  if (!bs.length) return { pal: [], bgi: -1 };
  const total = bs.reduce((s, b) => s + b.n, 0);
  let c = [bs[0].lab.slice()];
  const near = bs.map(b => dist2(b.lab, c[0]));
  while (c.length < Math.min(28, bs.length)) {
    let bi = -1, bv = 16;
    bs.forEach((b, i) => { const v = near[i] * Math.sqrt(b.n); if (near[i] > 16 && v > bv) { bv = v; bi = i; } });
    if (bi < 0) break;
    c.push(bs[bi].lab.slice());
    bs.forEach((b, i) => { near[i] = Math.min(near[i], dist2(b.lab, bs[bi].lab)); });
  }
  let cl;
  for (let it = 0; it < 12; it++) {
    cl = c.map(() => ({ n: 0, l: [0, 0, 0], rgb: [0, 0, 0] }));
    for (const b of bs) {
      let k = 0, d = Infinity;
      c.forEach((q, i) => { const v = dist2(b.lab, q); if (v < d) { d = v; k = i; } });
      const t = cl[k]; t.n += b.n;
      for (let j = 0; j < 3; j++) t.l[j] += b.lab[j] * b.n;
      t.rgb[0] += b.r * b.n; t.rgb[1] += b.g * b.n; t.rgb[2] += b.b * b.n;
    }
    cl = cl.filter(t => t.n);
    c = cl.map(t => t.l.map(v => v / t.n));
  }
  let p = cl.map(t => ({ n: t.n, lab: t.l.map(v => v / t.n), rgb: t.rgb.map(v => v / t.n) }));
  p = p.filter(q => q.n >= Math.max(6, total * 0.00002));
  if (bgLab && p.length) {
    let k = 0, d = Infinity; p.forEach((q, i) => { const v = dist2(q.lab, bgLab); if (v < d) { d = v; k = i; } });
    if (d < 400) p[k].bg = true;
  }
  const threads = () => p.reduce((n, q) => n + !q.bg, 0);
  for (;;) {
    let best = Infinity, bi, bj;
    const over = want ? threads() > want : p.length > 13;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const d = dist2(p[i].lab, p[j].lab), bg = p[i].bg || p[j].bg;
      if (d >= (bg ? 100 : want ? 36 : 169) && (!over || bg)) continue; /* real colours never sink into the background */
      const cost = want ? d * (p[i].n * p[j].n / (p[i].n + p[j].n)) ** 0.35 : d;
      if (cost < best) { best = cost; bi = i; bj = j; }
    }
    if (bi === undefined) break;
    const a = p[bi], b = p[bj], big = a.n >= b.n ? a : b; /* keep a colour that is in the artwork, not an average */
    p[bi] = { ...big, n: a.n + b.n, bg: a.bg || b.bg };
    p.splice(bj, 1);
  }
  return { pal: p, bgi: p.findIndex(q => q.bg) };
}

const BG = 255;

/* Label pixels at source resolution.
   lab: main label; lab2/w2: second label and its share (0-255) for pixels that straddle an edge. */
function segment(rgba, w, h, opt) {
  const N = w * h, solid = new Uint8Array(N), clearAt = i => rgba[i * 4 + 3] < 128;
  let clear = 0;
  for (let i = 0; i < N; i++) { if (!clearAt(i)) solid[i] = 1; else clear++; }
  const transparent = clear > N * 0.01 || [0, w - 1, N - w, N - 1].some(clearAt);
  const R = i => rgba[i * 4], G = i => rgba[i * 4 + 1], B = i => rgba[i * 4 + 2];
  const gap = (i, j) => Math.max(Math.abs(R(i) - R(j)), Math.abs(G(i) - G(j)), Math.abs(B(i) - B(j)));

  /* flat: same colour carries on through the pixel, up-down or left-right.
     axis: the pixel is a step on the way from one colour to another, along this offset. */
  const flat = new Uint8Array(N), axis = new Int16Array(N), dirs = [1, w, w + 1, w - 1];
  let nf = 0, steps = 0, grain = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (!solid[i]) continue;
    const same = j => solid[j] && gap(i, j) < 20;
    const lr = same(i - 1) && same(i + 1), ud = same(i - w) && same(i + w);
    if (!(lr && ud)) {
      let top = 40;
      for (const d of dirs) {
        const a = i - d, b = i + d;
        if (!solid[a] || !solid[b]) continue;
        const r1 = R(i) - R(a), g1 = G(i) - G(a), b1 = B(i) - B(a), r2 = R(b) - R(i), g2 = G(b) - G(i), b2 = B(b) - B(i);
        const l1 = Math.hypot(r1, g1, b1), l2 = Math.hypot(r2, g2, b2), l = Math.hypot(r1 + r2, g1 + g2, b1 + b2);
        if (l1 < 12 || l2 < 12 || l < top || r1 * r2 + g1 * g2 + b1 * b2 < 0.8 * l1 * l2) continue;
        top = l; axis[i] = d;
      }
    }
    if (axis[i]) steps++; else { const g = Math.max(gap(i, i + 1), gap(i, i + w)); if (g > 1 && g < 20) grain++; }
    if ((lr || ud) && !axis[i]) { flat[i] = 1; nf++; }
  }
  const noisy = grain > steps * 1.2; /* JPEG: faint ripples around every edge */
  let use = nf > (N - clear) * 0.02 ? flat : solid;

  /* Background = the colour that dominates the picture's edge. */
  let bgLab = null;
  if (opt.background !== 'keep' && !transparent) {
    const edge = new Uint8Array(N);
    let en = 0;
    for (let x = 0; x < w; x++) { edge[x] = edge[(h - 1) * w + x] = 1; }
    for (let y = 0; y < h; y++) { edge[y * w] = edge[y * w + w - 1] = 1; }
    const eb = bins(rgba, edge); eb.forEach(b => { en += b.n; });
    let top = 0;
    for (const b of eb.slice(0, 20)) {
      let s = 0; for (const q of eb) if (dist2(b.lab, q.lab) < 100) s += q.n;
      if (s > top) { top = s; bgLab = b.lab; }
    }
    if (top < en * 0.45) bgLab = null;
  }
  let { pal, bgi } = makePalette(rgba, use, opt.colors || 0, bgLab);
  const lab = new Uint8Array(N).fill(BG), lab2 = new Uint8Array(N).fill(BG), w2 = new Uint8Array(N);
  if (!pal.length) return { lab, lab2, w2, colors: [], enclosed: -1, transparent };

  /* Hairlines have no flat pixels at all. Add their colour if it is far from everything found. */
  const labAt = i => rgb2lab(R(i), G(i), B(i));
  if (use === flat && (!opt.colors || pal.length - (bgi >= 0) < opt.colors)) {
    const far = [];
    for (let i = 0; i < N; i++) {
      if (!solid[i] || flat[i] || axis[i]) continue;
      const l = labAt(i); let d = Infinity; for (const p of pal) d = Math.min(d, dist2(l, p.lab));
      if (d > 30 * 30) far.push([d, i]);
    }
    if (far.length > Math.max(8, N * 0.0004)) {
      far.sort((a, b) => b[0] - a[0]); const i = far[Math.floor(far.length * 0.1)][1];
      pal.push({ n: far.length, lab: labAt(i), rgb: [R(i), G(i), B(i)] });
    }
  }

  const cache = new Map();
  const nearest = i => {
    const k = (R(i) >> 2) << 12 | (G(i) >> 2) << 6 | B(i) >> 2; let v = cache.get(k);
    if (v === undefined) { const l = labAt(i); let d = Infinity; pal.forEach((p, j) => { const q = dist2(l, p.lab); if (q < d) { d = q; v = j; } }); cache.set(k, v); }
    return v;
  };
  for (let i = 0; i < N; i++) if (solid[i]) lab[i] = nearest(i);
  /* A step pixel belongs partly to the colour on either side, never to a third one. */
  const side = (i, d) => { let j = i; for (let k = 0; k < 4; k++) { j += d; if (j < 0 || j >= N) return -1; if (!axis[j]) return solid[j] ? lab[j] : -1; } return -1; };
  const main = lab.slice();
  for (let i = 0; i < N; i++) {
    if (!axis[i]) continue;
    const a = side(i, -axis[i]), b = side(i, axis[i]);
    if (a < 0 || b < 0) continue;
    if (a === b) { main[i] = a; continue; }
    const p = pal[a].rgb, q = pal[b].rgb, v = q.map((c, k) => c - p[k]), l = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
    const t = Math.min(1, Math.max(0, ((R(i) - p[0]) * v[0] + (G(i) - p[1]) * v[1] + (B(i) - p[2]) * v[2]) / l));
    main[i] = t < 0.5 ? a : b; lab2[i] = t < 0.5 ? b : a; w2[i] = Math.round(255 * Math.min(t, 1 - t));
  }
  lab.set(main);
  /* Hairlines are lighter where they fall between two pixels. Read all their shades as the strongest one. */
  if (bgi >= 0) {
    const cores = solidity(lab, w, h), A = pal[bgi].rgb, to = pal.map((_, i) => i);
    pal.forEach((p, i) => {
      if (cores[i] || i === bgi) return;
      let far = 0;
      pal.forEach((q, j) => {
        if (j === i || cores[j]) return;
        const D = q.rgb.map((v, k) => v - A[k]), l = D[0] ** 2 + D[1] ** 2 + D[2] ** 2, C = p.rgb.map((v, k) => v - A[k]), t = (C[0] * D[0] + C[1] * D[1] + C[2] * D[2]) / l;
        if (t > 0.15 && t < 0.98 && l > far && Math.hypot(...C.map((v, k) => v - t * D[k])) < 34) { far = l; to[i] = j; }
      });
    });
    for (let i = 0; i < N; i++) if (lab[i] !== BG) lab[i] = to[lab[i]];
  }
  for (let k = 0; k < (noisy ? 3 : 2); k++) dropFringe(lab, w, h, pal, rgba, noisy);

  if (noisy) { /* a scrap of a shade close to a real colour is noise too */
    const n = pal.map(() => 0); let all = 0; for (const l of lab) if (l !== BG) { n[l]++; if (l !== bgi) all++; }
    const to = pal.map((p, i) => { let b = i, d = 40 * 40; if (n[i] < all * 0.002 && i !== bgi) pal.forEach((q, j) => { const v = dist2(p.lab, q.lab); if (j !== bgi && n[j] > n[i] * 4 && v < d) { d = v; b = j; } }); return b; });
    for (let i = 0; i < N; i++) if (lab[i] !== BG) lab[i] = to[to[lab[i]]];
  }

  /* Background colour that reaches the edge is background; the rest is enclosed. */
  let enclosed = -1;
  if (bgi >= 0) {
    const st = [];
    const push = i => { if (lab[i] === bgi) { lab[i] = BG; st.push(i); } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (st.length) {
      const i = st.pop(), x = i % w;
      if (x > 0) push(i - 1); if (x < w - 1) push(i + 1);
      if (i >= w) push(i - w); if (i < N - w) push(i + w);
    }
    enclosed = bgi;
  }
  /* second labels must exist nearby; see-through edges share with the background */
  for (let i = 0; i < N; i++) {
    if (solid[i] && rgba[i * 4 + 3] < 250) { lab2[i] = BG; w2[i] = 255 - rgba[i * 4 + 3]; continue; }
    if (!w2[i]) continue;
    const x = i % w, y = (i - x) / w; let ok = false, bg = false;
    for (let v = Math.max(0, y - 2); v <= Math.min(h - 1, y + 2); v++) for (let u = Math.max(0, x - 2); u <= Math.min(w - 1, x + 2); u++) { const q = lab[v * w + u]; if (q === lab2[i]) ok = true; if (q === BG) bg = true; }
    if (lab2[i] === bgi && bg) lab2[i] = BG; else if (!ok) w2[i] = 0;
  }
  dropDust(lab, w, h);
  return { lab, lab2, w2, colors: pal.map(p => p.rgb.map(v => Math.round(v))), enclosed, transparent };
}

/* 8-connected patches of one label (or of anything that is not background). */
function patches(lab, w, h, any, each) {
  const N = w * h, seen = new Uint8Array(N), st = [];
  for (let s = 0; s < N; s++) {
    if (seen[s] || lab[s] === BG) continue;
    const L = lab[s], px = [s]; seen[s] = 1; st.push(s);
    while (st.length) {
      const i = st.pop(), x = i % w;
      for (let v = -w; v <= w; v += w) for (let u = -1; u <= 1; u++) {
        const j = i + v + u; if (j < 0 || j >= N || x + u < 0 || x + u >= w || seen[j] || (any ? lab[j] === BG : lab[j] !== L)) continue;
        seen[j] = 1; st.push(j); px.push(j);
      }
    }
    each(px, L);
  }
}

/* Per label: how many pixels sit inside a solid 3x3 block. Zero means it only ever appears as hairlines. */
function solidity(lab, w, h) {
  const n = new Array(256).fill(0);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, L = lab[i];
    if (lab[i - 1] === L && lab[i + 1] === L && lab[i - w] === L && lab[i + w] === L && lab[i - w - 1] === L && lab[i - w + 1] === L && lab[i + w - 1] === L && lab[i + w + 1] === L) n[L]++;
  }
  return n;
}

/* Blur and JPEG noise leave thin patches along edges. Thin patches go back to their
   neighbours when their colour is a mix of the two colours they touch, or nearly one of them.
   Real strokes (lettering, outlines) touch one colour, or are not a mix, and stay. */
function dropFringe(lab, w, h, pal, rgba, noisy) {
  const N = w * h, pend = new Uint8Array(N), cores = solidity(lab, w, h); let list = [];
  patches(lab, w, h, false, (px, L) => {
    let core = 0, edge = 0; const c = [0, 0, 0], touch = new Map();
    for (const i of px) {
      const x = i % w; let all = x > 0 && x < w - 1 && i >= w && i < N - w;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && lab[j] !== L) { all = false; edge++; touch.set(lab[j], (touch.get(lab[j]) || 0) + 1); }
      if (all && lab[i - w - 1] === L && lab[i - w + 1] === L && lab[i + w - 1] === L && lab[i + w + 1] === L) core++;
      c[0] += rgba[i * 4]; c[1] += rgba[i * 4 + 1]; c[2] += rgba[i * 4 + 2];
    }
    if (core > px.length * (noisy ? 0.3 : 0.12) || !edge) return;
    const C = c.map(v => v / px.length), Cl = rgb2lab(...C), t = [...touch].filter(q => q[0] !== BG && (noisy || cores[q[0]] > cores[L])).sort((a, b) => b[1] - a[1]);
    const two = t.length > 1 && t[1][1] > edge * 0.12;
    let go = t.slice(0, 2).some(q => q[1] > edge * 0.12 && dist2(Cl, pal[q[0]].lab) < (noisy && two ? 30 : 15) ** 2);
    for (let i = 0; i < Math.min(3, t.length) && !go; i++) for (let j = i + 1; j < Math.min(4, t.length); j++) {
      if (t[j][1] < edge * 0.12) continue;
      const A = pal[t[i][0]].rgb, D = pal[t[j][0]].rgb.map((v, k) => v - A[k]), l = D[0] ** 2 + D[1] ** 2 + D[2] ** 2;
      const k = ((C[0] - A[0]) * D[0] + (C[1] - A[1]) * D[1] + (C[2] - A[2]) * D[2]) / l;
      if (k > (noisy ? -0.1 : 0.03) && k < (noisy ? 1.1 : 0.97) && Math.hypot(C[0] - A[0] - k * D[0], C[1] - A[1] - k * D[1], C[2] - A[2] - k * D[2]) < (noisy ? 64 : 34)) go = true;
    }
    if (go) for (const i of px) { pend[i] = 1; list.push(i); }
  });
  while (list.length) {
    const next = [], set = [];
    for (const i of list) {
      const x = i % w; let got = -1, d = Infinity; const l = rgb2lab(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (j >= 0 && j < N && !pend[j]) { const v = lab[j] === BG ? 1e6 : dist2(l, pal[lab[j]].lab); if (v < d) { d = v; got = lab[j]; } }
      if (got >= 0) set.push([i, got]); else next.push(i);
    }
    if (!set.length) break;
    for (const [i, v] of set) { lab[i] = v; pend[i] = 0; }
    list = next;
  }
}

/* The box around everything that is not background. */
function box(lab, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (lab[y * w + x] !== BG) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/* Isolated specks too small to sew must not stretch the design's box. */
function dropDust(lab, w, h) {
  const b = box(lab, w, h); if (!b) return;
  const all = []; let n = 0;
  patches(lab, w, h, true, px => { all.push(px); n += px.length; });
  const max = Math.min(n * 0.0005, 0.6 * (Math.max(b.w, b.h) / 100) ** 2);
  for (const px of all) if (px.length <= max) for (const i of px) lab[i] = BG;
}

/* Crop to the design and resample labels to the stitch grid with smooth edges. */
function toGrid(seg, w, h, widthMm, maxPx) {
  const { lab, lab2, w2 } = seg, b = box(lab, w, h);
  if (!b) return null;
  const x0 = b.x, y0 = b.y, sw = b.w, sh = b.h, heightMm = widthMm * sh / sw;
  const ppm = Math.min(10, Math.sqrt((maxPx || 4e6) / (widthMm * heightMm)));
  const W = Math.max(4, Math.round(widthMm * ppm)), H = Math.max(4, Math.round(heightMm * ppm));
  /* pixels whose 5x5 surroundings share one label need no voting; pixels of thin strokes get a stronger vote */
  const calm = new Uint8Array(w * h), thin = new Uint8Array(w * h).fill(1);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, L = lab[i]; let ok = true;
    for (let v = -w; v <= w && ok; v += w) for (let u = -1; u <= 1; u++) if (lab[i + v + u] !== L) { ok = false; break; }
    if (ok) for (let v = -w; v <= w; v += w) for (let u = -1; u <= 1; u++) thin[i + v + u] = 0;
  }
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x, L = lab[i]; let ok = 1;
    for (let v = -2; v <= 2 && ok; v++) for (let u = -2; u <= 2; u++) if (lab[i + v * w + u] !== L || w2[i + v * w + u]) { ok = 0; break; }
    calm[i] = ok;
  }
  const out = new Uint8Array(W * H), vote = new Float32Array(256), G = new Float32Array(64);
  for (let i = 0; i < 64; i++) G[i] = Math.exp(-((i / 16) ** 2) / (2 * 0.8 * 0.8));
  for (let Y = 0; Y < H; Y++) {
    const sy = y0 + (Y + 0.5) * sh / H - 0.5, iy = Math.round(sy);
    for (let X = 0; X < W; X++) {
      const sx = x0 + (X + 0.5) * sw / W - 0.5, ix = Math.round(sx), i = iy * w + ix;
      if (calm[i]) { out[Y * W + X] = lab[i]; continue; }
      let best = BG, bv = 0; const used = [];
      for (let v = iy - 2; v <= iy + 2; v++) for (let u = ix - 2; u <= ix + 2; u++) {
        const out = u < 0 || v < 0 || u >= w || v >= h, j = v * w + u, L = out ? BG : lab[j], s2 = out ? 0 : w2[j] / 255;
        const a = (thin[j] && L !== BG && L !== seg.enclosed && !out ? 1.6 : 1) * G[Math.min(63, Math.abs(u - sx) * 16 | 0)] * G[Math.min(63, Math.abs(v - sy) * 16 | 0)];
        if (!vote[L]) used.push(L);
        vote[L] += a * (1 - s2);
        if (vote[L] > bv) { bv = vote[L]; best = L; }
        if (s2) { const M = lab2[j]; if (!vote[M]) used.push(M); vote[M] += a * s2; if (vote[M] > bv) { bv = vote[M]; best = M; } }
      }
      for (const L of used) vote[L] = 0;
      out[Y * W + X] = best;
    }
  }
  return { lab: out, W, H, ppm, widthMm, heightMm, crop: [x0, y0, sw, sh] };
}

/* Connected shapes, with specks smaller than minMm2 absorbed by their surroundings. */
function shapes(grid, minMm2) {
  const { lab, W, H, ppm } = grid, N = W * H, min = minMm2 * ppm * ppm;
  const st = new Int32Array(N);
  let id, list;
  for (let pass = 0; pass < 2; pass++) {
    id = new Int32Array(N).fill(-1); list = [];
    for (let s = 0; s < N; s++) {
      if (id[s] >= 0 || lab[s] === BG) continue;
      const L = lab[s], k = list.length; let n = 0, top = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
      const touch = new Map(); st[top++] = s; id[s] = k; const px = pass ? null : [];
      while (top) {
        const i = st[--top], x = i % W, y = (i - x) / W; n++; if (px && n < min) px.push(i);
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let d = 0; d < 4; d++) {
          const j = d === 0 ? (x ? i - 1 : -1) : d === 1 ? (x < W - 1 ? i + 1 : -1) : d === 2 ? i - W : i + W;
          if (j < 0 || j >= N) { if (px && n < min) touch.set(BG, (touch.get(BG) || 0) + 1); continue; }
          if (lab[j] === L) { if (id[j] < 0) { id[j] = k; st[top++] = j; } }
          else if (px && n < min) touch.set(lab[j], (touch.get(lab[j]) || 0) + 1);
        }
      }
      list.push({ id: k, label: L, n, x0, y0, x1, y1, seed: s });
      if (!pass && n < min) {
        let b = BG, bv = -1; for (const [q, v] of touch) if (v > bv) { bv = v; b = q; }
        for (const i of px) { lab[i] = b; }
        if (n > px.length) lab[s] = b;
      }
    }
  }
  return { id, list };
}

const api = { segment, box, toGrid, shapes, rgb2lab, BG };
if (typeof module === 'object') module.exports = api; else root.Trace = api;
})(typeof self !== 'undefined' ? self : this);
