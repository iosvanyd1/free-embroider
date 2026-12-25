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

/* k-means from farthest-point seeds, then merge the cheapest pairs. */
function makePalette(rgba, use, want) {
  const bs = bins(rgba, use);
  if (!bs.length) return [];
  const total = bs.reduce((s, b) => s + b.n, 0);
  let c = [bs[0].lab.slice()];
  const near = bs.map(b => dist2(b.lab, c[0]));
  while (c.length < Math.min(24, bs.length)) {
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
  p = p.filter(q => q.n > total * 0.0012);
  for (;;) {
    let best = Infinity, bi, bj, close = false;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const d = dist2(p[i].lab, p[j].lab);
      const cost = want ? d * p[i].n * p[j].n / (p[i].n + p[j].n) : d;
      if (cost < best) { best = cost; bi = i; bj = j; close = d < 13 * 13; }
    }
    if (bi === undefined) break;
    if (want ? p.length <= want : (p.length <= 10 && !close)) break;
    const a = p[bi], b = p[bj], n = a.n + b.n, mix = (u, v) => u.map((x, i) => (x * a.n + v[i] * b.n) / n);
    p[bi] = { n, lab: mix(a.lab, b.lab), rgb: mix(a.rgb, b.rgb) };
    p.splice(bj, 1);
  }
  return p;
}

const BG = 255;

/* Label pixels at source resolution. Returns {lab, colors, enclosed}. */
function segment(rgba, w, h, opt) {
  const N = w * h, solid = new Uint8Array(N), flat = new Uint8Array(N);
  let clear = 0;
  for (let i = 0; i < N; i++) { if (rgba[i * 4 + 3] >= 128) solid[i] = 1; else clear++; }
  const transparent = clear > N * 0.01;
  const same = (i, j) => solid[j] && Math.abs(rgba[i * 4] - rgba[j * 4]) < 20 &&
    Math.abs(rgba[i * 4 + 1] - rgba[j * 4 + 1]) < 20 && Math.abs(rgba[i * 4 + 2] - rgba[j * 4 + 2]) < 20;
  let nf = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (solid[i] && ((same(i, i - 1) && same(i, i + 1)) || (same(i, i - w) && same(i, i + w)))) { flat[i] = 1; nf++; }
  }
  const use = nf > (N - clear) * 0.02 ? flat : solid;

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
  const want = opt.colors ? opt.colors + (bgLab ? 1 : 0) : 0;
  let pal = makePalette(rgba, use, want);
  if (!pal.length) return { lab: new Uint8Array(N).fill(BG), colors: [], enclosed: -1 };
  let bgi = -1;
  if (bgLab) {
    let d = Infinity; pal.forEach((p, i) => { const v = dist2(p.lab, bgLab); if (v < d) { d = v; bgi = i; } });
    if (d > 400) bgi = -1;
  }

  const lab = new Uint8Array(N), cache = new Map();
  for (let i = 0; i < N; i++) {
    if (!solid[i]) { lab[i] = BG; continue; }
    const k = (rgba[i * 4] >> 2) << 12 | (rgba[i * 4 + 1] >> 2) << 6 | rgba[i * 4 + 2] >> 2;
    let v = cache.get(k);
    if (v === undefined) {
      const l = rgb2lab(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]); let d = Infinity;
      pal.forEach((p, j) => { const q = dist2(l, p.lab); if (q < d) { d = q; v = j; } });
      cache.set(k, v);
    }
    lab[i] = v;
  }

  const thick = dropHalos(lab, w, h, pal, Math.max(w, h) > 500 ? 2 : 1);

  /* JPEG noise: a shade that only ever appears as thin fringe joins its closest colour. */
  if (!opt.colors) {
    const all = pal.map(() => 0), body = pal.map(() => 0), to = pal.map((_, i) => i);
    for (let i = 0; i < N; i++) if (lab[i] !== BG) { all[lab[i]]++; body[lab[i]] += thick[i]; }
    pal.forEach((p, i) => {
      if (i === bgi || body[i] > all[i] * 0.3) return;
      let d = 30 * 30; pal.forEach((q, j) => { const v = dist2(p.lab, q.lab); if (j !== i && all[j] > all[i] * 2 && v < d) { d = v; to[i] = j; } });
    });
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
  return { lab, colors: pal.map(p => p.rgb.map(v => Math.round(v))), enclosed };
}

/* Anti-aliased edges create thin rims of an in-between colour. A thin pixel whose
   colour is a blend of two neighbouring colours is given back to its neighbours. */
function dropHalos(lab, w, h, pal, r) {
  const N = w * h, D = 2 * r + 1, thick = new Uint8Array(N), run = new Uint16Array(N);
  /* opening with a D x D square, by run lengths then column checks */
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; run[i] = x && lab[i] === lab[i - 1] ? run[i - 1] + 1 : 1;
  }
  for (let x = D - 1; x < w; x++) {
    let c = 0;
    for (let y = 0; y < h; y++) {
      const i = y * w + x;
      c = run[i] >= D ? (y && c && lab[i] === lab[i - w] ? c + 1 : 1) : 0;
      if (c >= D) for (let v = 0; v < D; v++) for (let u = 0; u < D; u++) thick[i - v * w - u] = 1;
    }
  }
  const redo = [], R = r + 3, seen = new Uint8Array(256);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, L = lab[i];
    if (L === BG || thick[i]) continue;
    const ls = [];
    for (let v = Math.max(0, y - R); v <= Math.min(h - 1, y + R); v++)
      for (let u = Math.max(0, x - R); u <= Math.min(w - 1, x + R); u++) {
        const q = lab[v * w + u]; if (q !== L && q !== BG && !seen[q] && thick[v * w + u]) { seen[q] = 1; ls.push(q); }
      }
    let halo = false;
    for (let a = 0; a < ls.length && !halo; a++) for (let b = a + 1; b < ls.length && !halo; b++) {
      const A = pal[ls[a]].lab, B = pal[ls[b]].lab, C = pal[L].lab;
      const ab = B.map((v, k) => v - A[k]), len = ab.reduce((s, v) => s + v * v, 0);
      const t = ab.reduce((s, v, k) => s + v * (C[k] - A[k]), 0) / len;
      if (t > 0.08 && t < 0.92 && dist2(C, A.map((v, k) => v + ab[k] * t)) < 484) halo = true;
    }
    for (const q of ls) seen[q] = 0;
    if (halo) redo.push(i);
  }
  const pend = new Uint8Array(N); for (const i of redo) pend[i] = 1;
  let list = redo;
  while (list.length) {
    const next = [], set = [];
    for (const i of list) {
      const x = i % w; let got = -1;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (j >= 0 && j < N && !pend[j]) { got = lab[j]; break; }
      if (got >= 0) set.push([i, got]); else next.push(i);
    }
    if (!set.length) break;
    for (const [i, v] of set) { lab[i] = v; pend[i] = 0; }
    list = next;
  }
  return thick;
}

/* Crop to the design and resample labels to the stitch grid with smooth edges. */
function toGrid(seg, w, h, widthMm, maxPx) {
  const { lab } = seg;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (lab[y * w + x] !== BG) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) return null;
  const sw = x1 - x0 + 1, sh = y1 - y0 + 1, heightMm = widthMm * sh / sw;
  const ppm = Math.min(10, Math.sqrt((maxPx || 4e6) / (widthMm * heightMm)));
  const W = Math.max(4, Math.round(widthMm * ppm)), H = Math.max(4, Math.round(heightMm * ppm));
  /* pixels whose 5x5 surroundings share one label need no voting */
  const calm = new Uint8Array(w * h);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x, L = lab[i]; let ok = 1;
    for (let v = -2; v <= 2 && ok; v++) for (let u = -2; u <= 2; u++) if (lab[i + v * w + u] !== L) { ok = 0; break; }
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
        const L = u < 0 || v < 0 || u >= w || v >= h ? BG : lab[v * w + u];
        const a = G[Math.min(63, Math.abs(u - sx) * 16 | 0)] * G[Math.min(63, Math.abs(v - sy) * 16 | 0)];
        if (!vote[L]) used.push(L);
        vote[L] += a;
        if (vote[L] > bv) { bv = vote[L]; best = L; }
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

const api = { segment, toGrid, shapes, rgb2lab, BG };
if (typeof module === 'object') module.exports = api; else root.Trace = api;
})(typeof self !== 'undefined' ? self : this);
