/* Regions -> stitches. All geometry in mm unless a name ends in Px. No DOM. */
(function (root) {
'use strict';
const D = typeof module === 'object' ? require('./dst.js') : root.DST;
const { ST, JUMP, TRIM, COLOR } = D;
const hyp = Math.hypot, MAX_STITCH = 7;

/* Exact Euclidean distance to the nearest outside pixel (Felzenszwalb). */
function edt(m, w, h) {
  const INF = 1e12, f = new Float64Array(w * h), n = Math.max(w, h);
  const v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
  for (let i = 0; i < f.length; i++) f[i] = m[i] ? INF : 0;
  const pass = (len, at, step) => {
    for (let q = 0; q < len; q++) g[q] = f[at + q * step];
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s;
      while ((s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])) <= z[k] && k > 0) k--;
      if (s <= z[k]) { v[0] = q; k = 0; z[0] = -INF; z[1] = INF; } else { k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; f[at + q * step] = (q - v[k]) ** 2 + g[v[k]]; }
  };
  for (let x = 0; x < w; x++) pass(h, x, w);
  for (let y = 0; y < h; y++) pass(w, y * w, 1);
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = Math.sqrt(f[i]);
  return out;
}

/* Close the holes that other sewn shapes sit in, so fabric can lie under them. 
   Open holes, where only bare fabric shows, go by holes: 'fill', 'keep' or 'auto', which fills an outlined drawing and keeps a ring or a letter O.
   Returns over: the sewn shapes on top, and inner: those of them in open holes that were filled. */
function fillHoles(grid, sh, m, w, h, ox, oy, sewn, holes) {
  const seen = m.slice(), st = [0], over = new Set(), inner = new Set(), open = []; let own = 0, bare = 0; for (const v of m) own += v; seen[0] = 1;
  const flood = each => { while (st.length) { const i = st.pop(), x = i % w; each(i); for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < seen.length && !seen[j]) { seen[j] = 1; st.push(j); } } };
  flood(() => {});
  for (let s = 0; s < seen.length; s++) {
    if (seen[s]) continue;
    const px = [], ids = new Set(); let on = 0; seen[s] = 1; st.push(s);
    flood(i => { px.push(i); const id = sh.id[((i / w | 0) + oy) * grid.W + i % w + ox]; if (id >= 0 && sewn(sh.list[id])) { on++; ids.add(id); } });
    if (on > px.length * 0.5) { for (const i of px) m[i] = 1; for (const id of ids) over.add(id); } else { open.push([px, ids]); bare += px.length; }
  }
  if (holes === 'fill' || holes === 'auto' && bare > own * 0.5) for (const [px, ids] of open) { for (const i of px) m[i] = 1; for (const id of ids) { over.add(id); inner.add(id); } }
  return { over, inner };
}

/* One shape as a mask with its distance field. grow (mm) thickens or thins it on every side. */
function region(grid, sh, s, grow, sewn, holes) {
  const k = grid.ppm, g = (grow || 0) * k, pad = 2 + Math.ceil(Math.max(0, g));
  const w = s.x1 - s.x0 + 1 + 2 * pad, h = s.y1 - s.y0 + 1 + 2 * pad, m = new Uint8Array(w * h);
  for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++)
    if (sh.id[y * grid.W + x] === s.id) m[(y - s.y0 + pad) * w + x - s.x0 + pad] = 1;
  const { over, inner } = sewn ? fillHoles(grid, sh, m, w, h, s.x0 - pad, s.y0 - pad, sewn, holes) : {};
  let dt = null, max = 0;
  if (g > 0) { const out = edt(m.map(v => 1 - v), w, h); for (let i = 0; i < m.length; i++) if (out[i] <= g) m[i] = 1; }
  if (g < 0) { /* never thin a stroke below about 0.7 mm */
    dt = edt(m, w, h); for (const v of dt) if (v > max) max = v;
    const cut = Math.min(-g, Math.max(0, max - 0.35 * k)); for (let i = 0; i < m.length; i++) if (dt[i] <= cut) m[i] = 0;
  }
  if (g || !dt) dt = edt(m, w, h);
  max = 0; let n = 0; for (const v of dt) { if (v > max) max = v; if (v) n++; }
  const ox = s.x0 - pad, oy = s.y0 - pad;
  const depth = (x, y) => {
    const X = Math.floor(x * k) - ox, Y = Math.floor(y * k) - oy;
    return X < 0 || Y < 0 || X >= w || Y >= h ? 0 : dt[Y * w + X] / k;
  };
  return { m, dt, w, h, k, ox, oy, depth, over, inner, half: max / k, area: n / (k * k), shape: s,
    mm: (X, Y) => [(X + ox + 0.5) / k, (Y + oy + 0.5) / k] };
}

/* ---------- small path helpers ---------- */
const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
function resample(p, step) {
  const L = len(p), n = Math.max(1, Math.round(L / step)), out = [p[0].slice()]; let i = 1, acc = 0;
  for (let k = 1; k < n; k++) {
    const t = L * k / n;
    for (;;) {
      const d = hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (acc + d >= t || i === p.length - 1) { const u = d ? Math.min(1, (t - acc) / d) : 0; out.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u]); break; }
      acc += d; i++;
    }
  }
  out.push(p[p.length - 1].slice());
  return out;
}
function smooth(p, r, closed) {
  if (r < 1 || p.length < 3) return p;
  const n = p.length, c = closed ? n - 1 : n, out = [];
  for (let i = 0; i < c; i++) {
    const q = closed ? r : Math.min(r, i, n - 1 - i); let x = 0, y = 0;
    for (let j = -q; j <= q; j++) { const a = p[closed ? ((i + j) % c + c) % c : i + j]; x += a[0]; y += a[1]; }
    out.push([x / (2 * q + 1), y / (2 * q + 1)]);
  }
  if (closed) out.push(out[0].slice());
  return out;
}
const isLoop = p => p.length > 3 && hyp(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1e-6;
function rotateLoop(p, near) {
  let b = 0, bd = Infinity;
  for (let i = 0; i < p.length - 1; i++) { const d = hyp(p[i][0] - near[0], p[i][1] - near[1]); if (d < bd) { bd = d; b = i; } }
  return p.slice(b, -1).concat(p.slice(0, b + 1)).map(q => q.slice());
}
/* Running stitches that keep sharp corners. */
function running(p, step) {
  const out = [p[0]]; let from = 0;
  const q = resample(p, 0.25);
  for (let i = 1; i < q.length; i++) {
    const a = q[from], d = hyp(q[i][0] - a[0], q[i][1] - a[1]); let bend = 0;
    if (i + 3 < q.length && i > 3) {
      const u = [q[i][0] - q[i - 3][0], q[i][1] - q[i - 3][1]], v = [q[i + 3][0] - q[i][0], q[i + 3][1] - q[i][1]];
      bend = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
    }
    let sag = 0;
    if (d > 0.8) for (let j = from + 1; j < i; j++) sag = Math.max(sag, Math.abs((q[i][0] - a[0]) * (a[1] - q[j][1]) - (a[0] - q[j][0]) * (q[i][1] - a[1])) / d);
    if (d >= step || sag > 0.1 || (bend > 0.9 && d > 0.9) || i === q.length - 1) { out.push(q[i]); from = i; }
  }
  if (out.length < 5 && isLoop(p)) { const t = resample(p, len(p) / 3.01); return [t[0], t[1], t[2], t[0].slice()]; } /* a dot needs a triangle, not one hole */
  return out;
}
/* each stitch sewn n times (n odd) */
const bean = (p, n) => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { o.push(p[i]); for (let k = 1; k < n; k += 2) o.push(p[i - 1], p[i]); } return o; };

/* ---------- contours of the distance field ---------- */
function contours(R, levels) {
  const { dt, w, h, k } = R, sets = levels.map(() => new Map()), top = levels.length;
  const lv = levels.map(v => v * k + 0.5), gap = top > 1 ? lv[1] - lv[0] : 1;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const i = y * w + x, a = dt[i], b = dt[i + 1], c = dt[i + w + 1], d = dt[i + w];
    const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
    if (hi < lv[0] || lo >= lv[top - 1]) continue;
    for (let q = Math.max(0, Math.floor((lo - lv[0]) / gap)); q < top && lv[q] <= hi; q++) {
      const t = lv[q]; if (t <= lo) continue;
      const s = (a >= t ? 1 : 0) | (b >= t ? 2 : 0) | (c >= t ? 4 : 0) | (d >= t ? 8 : 0);
      if (!s || s === 15) continue;
      /* edge ids: horizontal 2i, vertical 2i+1; inside kept on one side so loops chain */
      const E = [2 * i, 2 * (i + 1) + 1, 2 * (i + w), 2 * i + 1];
      const seg = { 1: [3, 0], 2: [0, 1], 3: [3, 1], 4: [1, 2], 5: [3, 0, 1, 2], 6: [0, 2], 7: [3, 2], 8: [2, 3], 9: [2, 0], 10: [0, 1, 2, 3], 11: [2, 1], 12: [1, 3], 13: [1, 0], 14: [0, 3] }[s];
      for (let j = 0; j < seg.length; j += 2) sets[q].set(E[seg[j]], E[seg[j + 1]]);
    }
  }
  const pt = (e, t) => {
    const i = e >> 1, x = i % w, y = (i - x) / w, a = dt[i], b = dt[e & 1 ? i + w : i + 1], u = b === a ? 0.5 : Math.min(1, Math.max(0, (t - a) / (b - a)));
    return R.mm(x + (e & 1 ? 0 : u), y + (e & 1 ? u : 0));
  };
  return sets.map((m, q) => {
    const out = [];
    while (m.size) {
      const s = m.keys().next().value, p = []; let e = s;
      do { p.push(pt(e, lv[q])); const n = m.get(e); m.delete(e); e = n; } while (e !== undefined && e !== s && m.has(e));
      if (p.length < 6) continue;
      p.push(p[0].slice());
      out.push(smooth(p, Math.max(1, Math.round(k * 0.12)), true));
    }
    return out;
  });
}

/* ---------- skeleton ---------- */
function skeleton(R) {
  const { w, h } = R, m = R.m.slice(), o = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1], p = new Uint8Array(8);
  /* only pixels on the rim can go, so only those are looked at */
  const queued = new Uint8Array(m.length); let rim = [];
  for (let i = 0; i < m.length; i++) if (m[i] && o.some(d => !m[i + d])) { rim.push(i); queued[i] = 1; }
  for (let ch = true; ch;) {
    ch = false;
    for (let s = 0; s < 2; s++) {
      const del = [];
      for (const i of rim) {
        let b = 0, a = 0;
        for (let j = 0; j < 8; j++) b += p[j] = m[i + o[j]];
        if (b < 2 || b > 6) continue;
        for (let j = 0; j < 8; j++) if (!p[j] && p[(j + 1) & 7]) a++;
        if (a !== 1) continue;
        if (s ? (p[0] && p[2] && p[6]) || (p[0] && p[4] && p[6]) : (p[0] && p[2] && p[4]) || (p[2] && p[4] && p[6])) continue;
        del.push(i);
      }
      if (!del.length) continue;
      ch = true; for (const i of del) m[i] = 0;
      rim = rim.filter(i => m[i]);
      for (const i of del) for (const d of o) if (m[i + d] && !queued[i + d]) { queued[i + d] = 1; rim.push(i + d); }
    }
  }
  const act = []; for (let i = 0; i < m.length; i++) if (m[i]) act.push(i);
  return { m, act, o };
}

/* Skeleton pixels -> graph {nodes, edges:{a,b,p}} with spurs pruned. */
function graph(R) {
  const { m, act, o } = skeleton(R), { w, dt, k } = R;
  const nb = i => o.map(d => i + d).filter(j => m[j]);
  const node = new Map(), nodes = [], edges = [];
  const deg = new Map(act.map(i => [i, nb(i).length]));
  for (const s of act) {
    if (node.has(s) || deg.get(s) === 2) continue;
    const id = nodes.length, px = [s]; node.set(s, id);
    if (deg.get(s) > 2) for (let q = 0; q < px.length; q++) for (const j of nb(px[q])) if (deg.get(j) > 2 && !node.has(j)) { node.set(j, id); px.push(j); }
    let x = 0, y = 0, d = 0; for (const i of px) { x += i % w; y += (i / w) | 0; d = Math.max(d, dt[i]); }
    nodes.push({ p: R.mm(x / px.length, y / px.length), r: d / k, px });
  }
  const P = i => R.mm(i % w, (i / w) | 0), used = new Set();
  nodes.forEach((n, id) => {
    for (const s of n.px) for (const j of nb(s)) {
      if (node.get(j) === id || used.has(j)) continue;
      const path = [n.p]; let prev = s, cur = j;
      if (node.has(cur)) { if (node.get(cur) > id) edges.push({ a: id, b: node.get(cur), p: [n.p, nodes[node.get(cur)].p] }); continue; }
      for (;;) {
        used.add(cur); path.push(P(cur));
        const ns = nb(cur).filter(q => q !== prev && !used.has(q));
        const end = ns.find(q => node.has(q) && !(node.get(q) === id && path.length < 4));
        if (end !== undefined) { edges.push({ a: id, b: node.get(end), p: [...path, nodes[node.get(end)].p] }); break; }
        const nx = ns.find(q => !node.has(q));
        if (nx === undefined) { nodes.push({ p: P(cur), r: dt[cur] / k, px: [] }); edges.push({ a: id, b: nodes.length - 1, p: path }); break; }
        prev = cur; cur = nx;
      }
    }
  });
  for (const s of act) { /* closed rings without nodes */
    if (node.has(s) || used.has(s)) continue;
    const path = [P(s)]; let cur = s; used.add(s);
    for (;;) { const nx = nb(cur).find(q => !used.has(q) && !node.has(q)); if (nx === undefined) break; used.add(nx); path.push(P(nx)); cur = nx; }
    if (path.length < 8) continue;
    path.push(path[0].slice()); nodes.push({ p: path[0], r: 0, px: [] }); edges.push({ a: nodes.length - 1, b: nodes.length - 1, p: path, ring: true });
  }
  let E = edges;
  const degree = () => { const d = nodes.map(() => 0); for (const e of E) { d[e.a]++; d[e.b]++; } return d; };
  for (;;) {
    const d = degree(); let pick = null, pl = Infinity;
    for (const e of E) {
      if (e.a === e.b) continue;
      const tip = d[e.a] === 1 ? e.a : d[e.b] === 1 ? e.b : -1, hub = tip === e.a ? e.b : e.a;
      if (tip < 0 || d[hub] < 3) continue;
      const L = len(e.p); if (L < nodes[hub].r * 1.35 + 0.25 && L < pl) { pl = L; pick = e; }
    }
    if (pick) E = E.filter(e => e !== pick);
    const d2 = degree(); let merged = false;
    for (let n = 0; n < nodes.length; n++) {
      if (d2[n] !== 2) continue;
      const q = E.filter(e => e.a === n || e.b === n); if (q.length !== 2) continue;
      const [e, f] = q, p = e.b === n ? e.p : e.p.slice().reverse(), r = f.a === n ? f.p : f.p.slice().reverse();
      E = E.filter(x => x !== e && x !== f);
      const a = e.b === n ? e.a : e.b, b = f.a === n ? f.b : f.a;
      E.push({ a, b, p: p.concat(r.slice(1)), ring: a === b && !E.some(x => x.a === a || x.b === a) });
      d2[n] = 0; merged = true;
    }
    if (!pick && !merged) break;
  }
  const d = degree();
  for (const e of E) {
    e.p = smooth(resample(e.p, 0.15), Math.max(2, Math.round(Math.min(R.half, 1.5) / 0.15)), e.ring);
    if (e.ring) continue;
    /* run free ends out to the shape's edge */
    for (const end of [0, 1]) {
      if (d[end ? e.b : e.a] !== 1) continue;
      if (!end) e.p.reverse();
      const n = e.p.length, back = e.p[Math.max(0, n - 1 - Math.max(3, Math.round(R.half / 0.15)))], q = e.p[n - 1];
      const L = hyp(q[0] - back[0], q[1] - back[1]) || 1, u = [(q[0] - back[0]) / L, (q[1] - back[1]) / L];
      for (let t = 0.15; t < R.half * 2.5; t += 0.15) { const x = [q[0] + u[0] * t, q[1] + u[1] * t]; if (R.depth(x[0], x[1]) <= 0.05) break; e.p.push(x); }
      if (!end) e.p.reverse();
    }
  }
  return { nodes, edges: E };
}

/* ---------- satin ---------- */
/* Zig-zag along p. reach(x, y, nx, ny) gives the distance to the edge on one side.
   Spacing is kept on whichever edge travels furthest, so the outside of a bend stays closed. */
function satin(p, spacing, reach, o) {
  const fine = 0.05, c = resample(p, fine), n = c.length, out = [], loop = isLoop(p), gap = spacing / 2;
  const win = Math.max(4, Math.round((o.look || 0.6) / fine)), last = [null, null];
  let flip = 0, side = 0, run = gap, pl = null, pr = null, pc = null;
  for (let i = 0; i < n; i++) {
    const at = j => loop ? c[((j % (n - 1)) + n - 1) % (n - 1)] : c[Math.min(n - 1, Math.max(0, j))];
    const a = at(i - win), b = at(i + win), L = hyp(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, e = o.half || 1;
    const l = [c[i][0] - nx * e, c[i][1] - ny * e], r0 = [c[i][0] + nx * e, c[i][1] + ny * e];
    if (pl) run += Math.min(fine * 4, Math.max(hyp(l[0] - pl[0], l[1] - pl[1]), hyp(r0[0] - pr[0], r0[1] - pr[1]), hyp(c[i][0] - pc[0], c[i][1] - pc[1])));
    pl = l; pr = r0; pc = c[i];
    if (run < gap && i < n - 1) continue;
    run = Math.max(0, run - gap); if (run > gap) run = 0;
    const s = side ? 1 : -1;
    let r = reach(c[i][0], c[i][1], nx * s, ny * s);
    const tip = [c[i][0] + nx * s * r, c[i][1] + ny * s * r];
    /* short stitches on the tight side of a bend */
    if (last[side] && hyp(tip[0] - last[side][0], tip[1] - last[side][1]) < spacing * 0.55 && r > 0.6 && flip++ & 1) r *= 0.68;
    last[side] = tip;
    const q = [c[i][0] + nx * s * r, c[i][1] + ny * s * r]; side ^= 1;
    if (out.length) {
      const w = out[out.length - 1], d = hyp(q[0] - w[0], q[1] - w[1]);
      if (d > MAX_STITCH) { const k = Math.ceil(d / MAX_STITCH), sh = ((out.length % 4) - 1.5) * 0.08; for (let j = 1; j < k; j++) { const t = j / k + sh; out.push([w[0] + (q[0] - w[0]) * t, w[1] + (q[1] - w[1]) * t]); } }
    }
    out.push(q);
  }
  return out;
}

function satinRegion(R, o, from) {
  const g = graph(R); if (!g.edges.length) return null;
  const reach = (scale, pull) => (x, y, nx, ny) => {
    const cap = Math.max(R.depth(x, y) * 1.6 + 0.2, 0.3); let t = 0;
    while (t < cap && R.depth(x + nx * t, y + ny * t) > 0) t += 0.05;
    return Math.max(0.4, t * scale + pull);
  };
  const adj = g.nodes.map(() => []); for (const e of g.edges) { adj[e.a].push(e); if (e.b !== e.a) adj[e.b].push(e); }
  const seen = new Set(), done = new Set(), polys = [];
  const near = n => hyp(g.nodes[n].p[0] - from[0], g.nodes[n].p[1] - from[1]);
  const order = g.nodes.map((_, i) => i).filter(i => adj[i].length).sort((a, b) => (adj[a].length !== 1) - (adj[b].length !== 1) || near(a) - near(b));
  for (const s of order) {
    if (seen.has(s)) continue;
    const out = [], stack = [{ n: s, back: null }]; seen.add(s);
    const top = e => satin(e, o.spacing * (R.half < 2 ? 0.88 : 1), reach(1, o.pull), { look: Math.min(1.2, R.half * 0.8), half: R.half });
    const under = p => o.cover > 2 ? satin(p, o.spacing * 2, reach(0.9, 0), { look: 0.8, half: R.half }) /* double: a first full pass */
      : o.underlay && R.half > (o.underlay > 1 ? 0.8 : 1.4) ? satin(p, [2.4, 1.8, 1.3][o.underlay - 1] || 1.3, reach(0.62, 0), { look: 0.8 }) : running(p, 2);
    while (stack.length) {
      const f = stack[stack.length - 1], e = adj[f.n].find(q => !done.has(q));
      if (!e) { if (f.back) out.push(...f.back()); stack.pop(); continue; }
      done.add(e);
      const p = e.a === f.n ? e.p : e.p.slice().reverse(), to = e.a === f.n ? e.b : e.a, r = p.slice().reverse();
      out.push(...under(p));
      if (seen.has(to)) out.push(...top(r)); else { seen.add(to); stack.push({ n: to, back: () => top(r) }); }
    }
    polys.push(out);
  }
  return polys;
}

/* ---------- row fill ---------- */
/* Rows of spans in a rotated frame, split into sections that need no jumps. */
function sections(R, ang, gap, inset, pull) {
  const c = Math.cos(ang), s = Math.sin(ang), box = [[0, 0], [R.w, 0], [0, R.h], [R.w, R.h]].map(q => R.mm(q[0], q[1]));
  const U = box.map(q => q[0] * c + q[1] * s), V = box.map(q => q[1] * c - q[0] * s);
  const u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), du = 0.8 / R.k, secs = [];
  /* The file stores whole tenths of a mm. Rows that miss that raster are pushed up to 0.07 mm out of place, which
     opens thin gaps, so at 0, 45, 90 and 135 degrees the spacing is taken down to the next raster step. */
  const turn = ((ang * 180 / Math.PI) % 90 + 90) % 90, unit = turn < 0.01 || turn > 89.99 ? 0.1 : Math.abs(turn - 45) < 0.01 ? Math.SQRT1_2 / 10 : 0;
  if (unit) gap = Math.max(1, Math.floor(gap / unit + 0.1)) * unit;
  const shift = unit && R.centre ? (R.centre[1] * c - R.centre[0] * s) % unit : 0, at = j => j * gap + shift;
  let live = [];
  for (let j = Math.ceil((v0 - shift) / gap); at(j) <= v1; j++) {
    const v = at(j), row = []; let on = null, u = u0;
    for (; u <= u1; u += du) {
      const inn = R.depth(u * c - v * s, u * s + v * c) > inset;
      if (inn && on === null) on = u; else if (!inn && on !== null) { if (u - on > 0.25) row.push([on - pull, u + pull, j]); on = null; }
    }
    const next = [];
    for (const r of row) {
      const up = live.filter(q => q.last[0] < r[1] && q.last[1] > r[0] && q.last[2] === j - 1);
      const one = up.length === 1 && row.filter(q => q[0] < up[0].last[1] && q[1] > up[0].last[0]).length === 1 ? up[0] : null;
      if (one) { one.rows.push(r); one.last = r; next.push(one); } else { const q = { rows: [r], last: r }; secs.push(q); next.push(q); }
    }
    live = next;
  }
  return { secs, xy: (u, j) => { const v = at(j); return [u * c - v * s, u * s + v * c]; } };
}

const PATTERNS = {
  tatami: { rows: 4, off: j => (j % 4) * 0.25 },
  brick: { rows: 2, off: j => (j % 2) * 0.5 },
  twill: { rows: 8, off: j => (j % 8) / 8 },
  chevron: { rows: 16, off: j => { const q = j % 16; return (q < 8 ? q : 16 - q) / 8; } },
  smooth: null /* satin-look rows: penetrations only where a stitch would be too long */
};

/* Would a stitch from a to b lie on bare fabric, beyond the shape's own overhang? */
function crosses(R, a, b, pull) {
  const n = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 0.1), g = pull + 0.2, e = g * 0.7; let run = 0;
  for (let i = 1; i < n; i++) {
    const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n;
    const near = R.depth(x, y) || R.depth(x - g, y) || R.depth(x + g, y) || R.depth(x, y - g) || R.depth(x, y + g) || R.depth(x - e, y - e) || R.depth(x + e, y - e) || R.depth(x - e, y + e) || R.depth(x + e, y + e);
    if (near) run = 0; else if (++run > 2) return true;
  }
  return false;
}

function rowFill(R, o, from) {
  const { secs, xy } = sections(R, o.angle * Math.PI / 180, o.spacing, o.inset || 0, o.pull);
  const pat = PATTERNS[o.pattern] === undefined ? PATTERNS.tatami : PATTERNS[o.pattern], L = pat ? o.length : MAX_STITCH - 0.2;
  const polys = []; let cur = from, left = secs.slice();
  while (left.length) {
    let b, bd = Infinity;
    for (const q of left) for (let k = 0; k < 4; k++) {
      const r = q.rows[k & 1 ? q.rows.length - 1 : 0], p = xy(r[k >> 1], r[2]), d = hyp(p[0] - cur[0], p[1] - cur[1]);
      if (d < bd) { bd = d; b = [q, k]; }
    }
    const [q, k] = b, rows = k & 1 ? q.rows.slice().reverse() : q.rows; let rev = k >> 1; let out = [];
    for (const [a, z, j] of rows) {
      const off = pat ? pat.off(((j % 1e4) + 1e4)) * L : (((j * 7) % 5 + 5) % 5) * 0.2 * L, pts = [a];
      if (z - a > (pat ? L * 1.2 : L)) for (let u = Math.ceil((a - off) / L) * L + off; u < z - 0.7; u += L) if (u > a + 0.7) pts.push(u);
      pts.push(z); if (rev) pts.reverse();
      if (out.length && crosses(R, out[out.length - 1], xy(pts[0], j), o.pull)) { polys.push(out); out = []; }
      for (const u of pts) out.push(xy(u, j));
      rev ^= 1;
    }
    if (out.length) polys.push(out); cur = out[out.length - 1]; left = left.filter(x => x !== q);
  }
  return polys;
}

/* ---------- travel inside a shape ---------- */
function clear(R, a, b) {
  const n = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 0.2);
  for (let i = 1; i < n; i++) if (R.depth(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) < 0.12) return false;
  return true;
}
function travel(R, a, b, limit) {
  const d = hyp(b[0] - a[0], b[1] - a[1]);
  if (d > limit) return null;
  if (d < 0.8 || clear(R, a, b)) return [a, b];
  const g = Math.max(0.3, Math.sqrt(R.w * R.h) / R.k / 250), W = Math.ceil(R.w / R.k / g) + 1, H = Math.ceil(R.h / R.k / g) + 1, [ax, ay] = R.mm(0, 0);
  const cell = p => { let bi = -1, bd = 9; const cx = Math.round((p[0] - ax) / g), cy = Math.round((p[1] - ay) / g);
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = cx + u, Y = cy + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const e = hyp(u, v); if (e < bd && ok(X, Y)) { bd = e; bi = Y * W + X; } } return bi; };
  const ok = (X, Y) => R.depth(ax + X * g, ay + Y * g) > 0.12, s = cell(a), t = cell(b);
  if (s < 0 || t < 0) return null;
  const prev = new Int32Array(W * H).fill(-1); prev[s] = s; let q = [s];
  for (let step = 0; q.length && prev[t] < 0 && step * g < limit * 1.5; step++) {
    const nx = [];
    for (const i of q) { const X = i % W, Y = (i - X) / W;
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = X + u, y = Y + v, j = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || prev[j] >= 0 || !ok(x, y)) continue; prev[j] = i; nx.push(j); } }
    q = nx;
  }
  if (prev[t] < 0) return null;
  const path = [b]; for (let i = t; ; i = prev[i]) { path.push([ax + (i % W) * g, ay + ((i / W) | 0) * g]); if (i === s) break; }
  path.push(a); path.reverse();
  const out = [a]; let i = 0;
  while (i < path.length - 1) { let j = Math.min(path.length - 1, i + 60); while (j > i + 1 && !clear(R, path[i], path[j])) j--; out.push(path[j]); i = j; }
  return len(out) > limit ? null : out;
}

/* Parts of a shape that the given stitches leave bare: {share, R} with R limited to those parts. */
function bareParts(R, polys) {
  const { w, h, k, m } = R, hit = new Uint8Array(w * h), q = Math.max(1, Math.round(0.3 * k)), [ax, ay] = R.mm(0, 0), step = 0.15;
  const disc = (f, i, r) => { const x = i % w, y = (i - x) / w; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r && x + u >= 0 && y + v >= 0 && x + u < w && y + v < h) f[(y + v) * w + x + u] = 1; };
  const line = new Uint8Array(w * h);
  for (const p of polys) for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]], n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / step));
    for (let t = 0; t <= n; t++) { const X = Math.round((a[0] + (b[0] - a[0]) * t / n - ax) * k), Y = Math.round((a[1] + (b[1] - a[1]) * t / n - ay) * k); if (X >= 0 && Y >= 0 && X < w && Y < h) line[Y * w + X] = 1; }
  }
  for (let i = 0; i < line.length; i++) if (line[i]) disc(hit, i, q);
  const seen = new Uint8Array(w * h), keep = new Uint8Array(w * h), st = []; let bare = 0;
  for (let s = 0; s < m.length; s++) {
    if (!m[s] || hit[s] || seen[s]) continue;
    const px = [s]; seen[s] = 1; st.push(s);
    while (st.length) { const i = st.pop(); for (const j of [i - 1, i + 1, i - w, i + w]) if (m[j] && !hit[j] && !seen[j]) { seen[j] = 1; st.push(j); px.push(j); } }
    if (px.length < 0.4 * k * k) continue; /* too small to notice or to sew */
    bare += px.length; for (const i of px) disc(keep, i, q * 2);
  }
  const depth = (x, y) => { const X = Math.floor(x * k) - R.ox, Y = Math.floor(y * k) - R.oy; return X >= 0 && Y >= 0 && X < w && Y < h && keep[Y * w + X] ? R.depth(x, y) : 0; };
  return { share: bare / (R.area * k * k), R: bare ? { ...R, depth } : null };
}

/* ---------- one shape ---------- */
function autoType(R) {
  const w = R.half * 2;
  if (w <= 0.75) return 'bean-center';
  return w <= 7 && R.area / (w * w) > 1.5 ? 'satin' : 'fill';
}

function nearestFirst(loops, from) {
  const out = []; let cur = from, left = loops.slice();
  while (left.length) {
    let b = 0, bd = Infinity;
    left.forEach((p, i) => { for (let j = 0; j < p.length; j += 4) { const d = hyp(p[j][0] - cur[0], p[j][1] - cur[1]); if (d < bd) { bd = d; b = i; } } });
    const p = rotateLoop(left[b], cur); out.push(p); cur = p[p.length - 1]; left.splice(b, 1);
  }
  return out;
}

/* A drawn line is sewn along the line itself, not along a centre worked out from its shape. Null: treat it as a shape. */
function drawnLine(R, o) {
  const p = o.line, half = o.lineWidth / 2, type = o.type === 'auto' ? (half <= 0.375 ? 'bean' : half <= 3.5 ? 'satin' : 'fill') : o.type;
  if (!p || p.length < 2 || len(p) < 0.5) return null;
  if (type === 'run' || type === 'bean' || type === 'center' || type === 'satin' && half < 0.4) return { type: type === 'run' ? 'run' : 'bean', groups: [bean(running(p, 2.2), o.passes || (type === 'run' ? 1 : 3))] };
  if (type !== 'satin' || half > 6) return null;
  if (o.cover === 2) o = { ...o, spacing: Math.min(o.spacing, Math.max(0.28, o.spacing * 0.85)) };
  const look = Math.min(1.2, half * 0.8), g = [], back = p.slice().reverse();
  const zig = (q, gap, k, pull) => satin(q, gap, () => half * k + pull, { look, half });
  if (o.cover > 2) g.push(...zig(p, o.spacing * 2, 0.9, 0));
  else if (o.underlay && half > (o.underlay > 1 ? 0.8 : 1.4)) g.push(...zig(p, [2.4, 1.8, 1.3][o.underlay - 1] || 1.3, 0.62, 0));
  else g.push(...running(p, 2));
  g.push(...zig(back, o.spacing * (half < 2 ? 0.88 : 1), 1, o.pull));
  return { type, groups: [g] };
}

function stitchShape(R, o, from) {
  const drawn = o.line && drawnLine(R, o); if (drawn) return drawn;
  if (o.cover === 2) o = { ...o, spacing: Math.min(o.spacing, Math.max(0.28, o.spacing * 0.85)) };
  let type = o.type === 'auto' ? autoType(R) : o.type; const groups = [];
  const add = p => { if (p && p.length) groups.push(...p); };
  const at = () => groups.length ? groups[groups.length - 1][groups[groups.length - 1].length - 1] : from;
  const outline = lv => { const l = Math.min(lv, R.half * 0.5); return nearestFirst(contours(R, [l])[0], at()); };
  const mark = (g, k) => { g[k] = true; return g; }; /* hop: never sew across bare fabric; top: only short hops over finished stitches */
  const under = inset => {
    if (!o.underlay || R.half < 0.9) return;
    if (o.underlay > 1) add(outline(0.6).map(p => running(p, 2.2)));
    add(rowFill(R, { angle: o.angle + 90, spacing: 2.4 / Math.min(o.underlay, 2), length: 3.5, pattern: 'brick', inset, pull: 0 }, at()));
    if (o.underlay > 2) add(rowFill(R, { angle: o.angle + 45, spacing: 1.8, length: 3.5, pattern: 'brick', inset, pull: 0 }, at()));
  };
  if (type === 'satin' && R.half > 6) type = 'fill';
  if (type === 'border' && R.half < o.border * 0.75) type = 'satin';
  if (type === 'satin') {
    /* a line of small stitches just inside the edge holds the satin's ends straight */
    const rim = o.edge && R.half > 0.6 ? outline(Math.min(0.4, R.half * 0.35)).map(p => running(p, 1.6)) : [];
    const p = satinRegion(R, o, rim.length ? rim[rim.length - 1][0] : from);
    const gaps = p && bareParts(R, p);
    /* blocks with stubs do not suit satin: fill them, or patch small corners first when satin was chosen by hand */
    if (!p || (o.type === 'auto' && gaps.share > 0.05)) type = 'fill';
    else { if (gaps.R) add(rowFill(gaps.R, { ...o, inset: 0 }, at())); add(rim); add(p); }
  }
  if (type === 'bean-center' || type === 'center') {
    const g = graph(R);
    for (const e of g.edges) { let p = e.p; const a = at(); if (e.ring) p = rotateLoop(p, a); else if (hyp(p[0][0] - a[0], p[0][1] - a[1]) > hyp(p[p.length - 1][0] - a[0], p[p.length - 1][1] - a[1])) p = p.slice().reverse(); add([bean(running(p, 1.8), o.passes || 3)]); }
    if (!g.edges.length) type = 'fill';
  }
  if (type === 'fill' || type === 'border') { 
    under(0.5);
    if (o.cover > 2) add(rowFill(R, { ...o, angle: o.angle + 90, spacing: o.spacing * 1.5, pull: 0, inset: 0.25 }, at())); /* double: a crossing layer first */
    const small = o.type === 'auto' && R.half < 3.4 && o.pattern === 'tatami', rows = rowFill(R, small ? { ...o, pattern: 'smooth' } : o, at());
    rows.forEach((g, i) => { if (i) g.top = true; }); /* travel here would lie on finished stitches */
    add(rows);
    if (o.edge && type === 'fill') add(outline(0.12).map(p => mark(running(p, 1.8), 'top')));
  }
  if (type === 'contour') {
    under(0.5);
    if (o.cover > 2) add(rowFill(R, { ...o, pattern: 'tatami', spacing: o.spacing * 1.5, pull: 0, inset: 0.25 }, at()));
    const lv = []; for (let v = 0.15; v < R.half - 0.1; v += o.spacing) lv.push(v);
    if (lv.length) add(nearestFirst(contours(R, lv).flat(), at()).map((p, i) => i ? mark(running(p, o.length), 'top') : running(p, o.length)));
  }
  if (type === 'run') add(outline(0.2).map(p => mark(bean(running(p, 2.2), o.passes || 1), 'hop')));
  if (type === 'bean') add(outline(0.25).map(p => mark(bean(running(p, 2.2), o.passes || 3), 'hop')));
  if (type === 'border' || type === 'outline') {
    const hw = Math.min(o.border / 2, Math.max(0.5, R.half * 0.6));
    for (const p of outline(hw)) {
      const q = rotateLoop(p, at());
      add([mark([...running(q, 2), ...satin(q, o.spacing, () => hw + o.pull, { look: 0.5, half: hw })], type === 'outline' ? 'hop' : 'top')]);
    }
  }
  if (!groups.length) add(rowFill(R, { ...o, spacing: Math.min(o.spacing, 0.35) }, from));
  return { type, groups };
}

/* ---------- applique: a fabric piece held down by stitches ---------- */
/* E-shaped edge: a line just outside the fabric with a stitch into it every few mm */
function blanket(R, p, gap, deep) {
  const q = resample(p, gap), n = q.length - 1, out = [];
  for (let i = 0; i <= n; i++) {
    const a = q[(i - 1 + n) % n], b = q[(i + 1) % n], c = q[i], L = hyp(b[0] - a[0], b[1] - a[1]) || 1; let u = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    if (R.depth(c[0] + u[0], c[1] + u[1]) < R.depth(c[0] - u[0], c[1] - u[1])) u = [-u[0], -u[1]];
    out.push(c); const t = [c[0] + u[0] * deep, c[1] + u[1] * deep];
    if (i < n && R.depth(t[0], t[1]) > 0.5) out.push(t, c);
  }
  return out;
}
/* Insets from the finished edge. Under satin the raw fabric edge ends up well inside the stitching; open finishes show the edge, so the fabric runs almost to the outline. */
function applique(R, o) {
  const w = o.awidth, satiny = o.finish === 'satin', cut = Math.min(satiny ? w * 0.3 : o.finish === 'raw' ? 0.1 : 0.6, R.half * 0.5), hold = Math.min(satiny ? w * 0.55 : cut + (o.finish === 'raw' ? 1.2 : 0.8), R.half * 0.6), hw = w / 2;
  const loops = (lv, from) => nearestFirst(contours(R, [lv])[0], from), hop = g => { g.hop = true; return g; };
  return {
    paths: contours(R, [cut])[0],
    place: from => loops(cut, from).map(p => hop(running(p, 2.5))),
    tack: from => loops(hold, from).map(p => hop(o.method === 'precut' && satiny ? [...running(p, 2), ...satin(p, 2, () => 1, { look: 0.5, half: 1 })] : [...running(p, 1.8), ...running(p, 2.2)])),
    cover: from => {
      if (o.finish === 'raw') return loops(Math.min(cut + 1.2, R.half * 0.6), from).map(p => hop(bean(running(p, 2.4), 3)));
      if (o.finish === 'blanket') return loops(0.1, from).map(p => hop(blanket(R, p, 2.6, w)));
      const groups = []; let cur = from;
      for (const p of loops(Math.min(hw, R.half * 0.6), from)) {
        const q = rotateLoop(p, cur), g = running(q, 2);
        if (o.finish === 'satin' && o.underlay) g.push(...satin(q, [2.4, 1.8, 1.3][o.underlay - 1] || 1.3, () => hw * 0.7, { look: 0.5, half: hw }));
        g.push(...satin(q, o.finish === 'zigzag' ? 1.6 : o.spacing, () => hw + (o.finish === 'zigzag' ? 0 : o.pull), { look: 0.5, half: hw })); g.top = true; groups.push(g); cur = q[0];
      }
      if (o.finish === 'zigzag') return groups;
      /* necks and tips too narrow for the edge loop would leave raw fabric showing: fill them first */
      const rim = R.m.slice(), lim = (cut + 0.5) * R.k; for (let i = 0; i < rim.length; i++) if (R.dt[i] >= lim) rim[i] = 0;
      const gaps = bareParts({ ...R, m: rim }, groups);
      return gaps.R ? [...rowFill({ ...gaps.R, m: R.m }, { ...o, pattern: 'tatami', inset: 0 }, from), ...groups] : groups;
    }
  };
}

/* ---------- whole design ---------- */
const FABRICS = {
  woven: { name: 'Woven cotton, canvas, denim', short: 'cotton and denim', spacing: 0.40, pull: 0.15, underlay: 1, backing: 'one layer of medium tear-away' },
  knit: { name: 'T-shirt or jersey knit', short: 'T-shirts', spacing: 0.40, pull: 0.30, underlay: 2, least: 0.35, backing: 'one layer of cut-away' },
  sweat: { name: 'Sweatshirt or hoodie', short: 'hoodies', spacing: 0.40, pull: 0.35, underlay: 2, backing: 'one layer of heavy cut-away' },
  towel: { name: 'Towel, fleece or terry', short: 'towels and fleece', spacing: 0.38, pull: 0.35, underlay: 3, backing: 'tear-away below, water-soluble film on top' },
  cap: { name: 'Cap or thick twill', short: 'caps and twill', spacing: 0.40, pull: 0.25, underlay: 2, backing: 'two layers of cap tear-away' },
  thin: { name: 'Thin or silky fabric', short: 'thin or silky fabric', spacing: 0.46, pull: 0.20, underlay: 1, least: 0.35, backing: 'one layer of light no-show mesh' }
};
/* A preset adjusts the fabric's own numbers, so it stays right for towels and T-shirts alike.
   on / not: fabrics it suits and does not suit, with the reason in why. */
const PRESETS = {
  balanced: { name: 'Balanced', note: 'Sharp edges and normal coverage. Right for most designs.',
    good: 'Logos, badges and pictures with a bit of everything. Start here.', on: ['woven', 'sweat', 'cap', 'knit', 'towel'], not: [], why: '',
    set: () => ({}) },
  fast: { name: 'Fast', note: 'Fewest stitches for a full design. Good for tests and large shapes; edges are softer.',
    good: 'Test runs and large, simple shapes.', on: ['woven', 'sweat', 'cap'], not: ['knit', 'towel'], why: 'Light underlay lets stretchy fabric shift and towel loops poke through.',
    set: f => ({ spacing: f.spacing * 1.2, length: 4.5, underlay: 1, edge: 0 }) },
  quality: { name: 'Best quality', note: 'Tightly packed rows with no fabric showing, shorter stitches and stronger underlay. Takes longer.',
    good: 'Gifts, uniforms and anything you will keep or sell.', on: ['woven', 'sweat', 'cap', 'knit', 'towel'], not: ['thin'], why: 'The extra stitches can pucker thin fabric.',
    set: f => ({ spacing: Math.max(f.spacing * 0.8, f.least || 0), length: 3, underlay: Math.min(3, f.underlay + 1), edge: 1 }) },
  letters: { name: 'Small lettering', note: 'Slightly bolder strokes and light underlay, so small text stays readable.',
    good: 'Names, monograms and small text.', on: ['woven', 'cap', 'sweat'], not: ['towel'], why: 'Small letters sink into the pile.',
    set: f => ({ grow: 0.1, underlay: 1, spacing: f.spacing * 0.95, length: 2.5, edge: 1 }) },
  cover: { name: 'Full coverage', note: 'Two layers, for light thread on dark fabric. Dense, so avoid it for small text and thin fabric.',
    good: 'Light thread on dark fabric, such as white on black.', on: ['woven', 'cap', 'sweat'], not: ['knit', 'thin'], why: 'Two layers are heavy and can pucker or stiffen light fabric.',
    set: () => ({ cover: 3, edge: 1 }) },
  soft: { name: 'Soft and light', note: 'Open rows that bend with the fabric. Good for T-shirts and baby clothes.',
    good: 'Baby clothes, T-shirts and large fills that should not feel stiff.', on: ['knit', 'thin', 'woven'], not: ['towel'], why: 'Open rows let towel loops poke through.',
    set: f => ({ spacing: f.spacing * 1.3, length: 4, underlay: 1, edge: 1 }) },
  patch: { name: 'Patch or badge', note: 'Filled shapes with a raised satin border.',
    good: 'Patches, badges and shapes with a bold edge.', on: ['woven', 'cap'], not: ['knit', 'thin'], why: 'The heavy border can pucker stretchy or light fabric.',
    set: f => ({ type: 'border', border: 2.5, underlay: Math.max(2, f.underlay) }) },
  sketch: { name: 'Outline only', note: 'Just the outlines, sewn three times. The quickest of all.',
    good: 'Line drawings, light decoration and quick marks.', on: ['woven', 'knit', 'thin'], not: ['towel'], why: 'Thin lines disappear into the pile.',
    set: () => ({ type: 'bean', passes: 3 }) }
};
/* Thread weight: a higher number is thinner. k scales the row spacing and the drawn thread, against 40 wt. */
const THREADS = {
  40: { name: '40 wt, standard', k: 1, note: '75/11 needle. The usual machine embroidery thread.' },
  60: { name: '60 wt, thin', k: 0.75, note: '60/8 or 65/9 needle. For tiny lettering and fine detail; rows sit closer, so expect more stitches.' },
  30: { name: '30 wt, thick', k: 1.2, note: '90/14 needle. Bold look with fewer stitches; avoid tiny lettering.' }
};
const preset = (id, fabric, thread) => { const b = FABRICS[fabric], k = (THREADS[thread] || THREADS[40]).k, f = { ...b, spacing: b.spacing * k, least: (b.least || 0) * k }; return { ...DEFAULTS, spacing: f.spacing, pull: f.pull, underlay: f.underlay, ...PRESETS[id].set(f) }; };
const DEFAULTS = { type: 'auto', angle: 45, spacing: 0.4, length: 3.5, pattern: 'tatami', pull: 0.2, underlay: 1, border: 2, grow: 0, cover: 1, edge: 1,
  method: 'trim', finish: 'satin', awidth: 3.5, holes: 'auto' }; /* these four: applique */
const LEAST_PIECE = 6; /* mm; narrower fabric cannot be held and cut cleanly */

/* layers: [{label, set, color}] in sewing order; neighbours with the same thread colour sew without a stop, unless the next one starts an applique. override(shape) returns extra settings or null; {off:true} skips a shape.
   steps: the blocks of the file, in order; every step after the first is one stop of the machine, sewn as a colour change.
     kind: 'thread' (same: the thread stays on; outline: it starts with the applique outline), 'fabric' (tack-down), 'trim' or 'edge' (border, after trimming or not).
   part: set when these layers are only some of the design's: {layers: all of them, before: labels sewn earlier}.
   pieces: applique fabric, {id, label, at: first command sewn on top of it, paths in mm, method, buried: shapes sewn too early}. */
function plan(grid, sh, layers, override, part) {
  const all = part ? part.layers : layers;
  const cmds = [], cx = grid.widthMm / 2, cy = grid.heightMm / 2, objects = [], layerAt = [];
  const steps = [], pieces = [], done = new Set(), sewnLabels = new Set(all.map(l => l.label)), setOf = (la, s) => ({ ...la.set, ...(override && override(s) || {}) });
  const layerOf = new Map(all.map(l => [l.label, l])), sewn = s => sewnLabels.has(s.label) && !setOf(layerOf.get(s.label), s).off; let small = 0, extra = 0;
  if (part) for (const s of sh.list) if (part.before.includes(s.label) && sewn(s)) done.add(s.id);
  let pos = [cx, cy], first = true, thread = null, sewing = false, trims = 0;
  const put = (p, c) => { cmds.push({ x: Math.round((p[0] - cx) * 10), y: Math.round((p[1] - cy) * 10), c }); pos = p; };
  const sew = (p, tiny) => {
    const l = cmds[cmds.length - 1], X = Math.round((p[0] - cx) * 10), Y = Math.round((p[1] - cy) * 10);
    if (l && l.c === ST) {
      const d = hyp(X - l.x, Y - l.y);
      if (d === 0 || (!tiny && d < 2)) return; /* under 0.2 mm; anything higher eats row ends at 45 degrees */
      if (d > MAX_STITCH * 10) { const a = pos, n = Math.ceil(d / (MAX_STITCH * 10 - 2)); for (let i = 1; i < n; i++) put([a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n], ST); }
    }
    put(p, ST);
  };
  const tie = (p, q) => { /* lock stitches at p toward q */
    const d = hyp(q[0] - p[0], q[1] - p[1]) || 1, u = [p[0] + (q[0] - p[0]) / d * 0.7, p[1] + (q[1] - p[1]) / d * 0.7];
    sew(p, 1); sew(u, 1); sew(p, 1); sew(u, 1); sew(p, 1);
  };
  const stop = () => { /* lock back along the thread just sewn */
    if (!sewing) return;
    let to = [pos[0] + 1, pos[1]];
    for (let i = cmds.length - 1; i >= 0 && cmds[i].c === ST; i--) { const q = [cmds[i].x / 10 + cx, cmds[i].y / 10 + cy]; if (hyp(q[0] - pos[0], q[1] - pos[1]) > 0.3) { to = q; break; } }
    tie(pos, to); sewing = false;
  };
  const go = (g, R) => {
    if (!g.length) return;
    if (sewing) {
      const d = hyp(g[0][0] - pos[0], g[0][1] - pos[1]);
      if (d > 0.05) {
        const t = d <= 1.2 && (!R || d < 0.8) ? [pos, g[0]] : R && travel(R, pos, g[0], g.hop ? 1 : g.top ? 4 : 45);
        if (t) { for (const p of running(t, 2.5)) sew(p); } else { stop(); cmds.push({ x: 0, y: 0, c: TRIM }); trims++; }
      }
    }
    if (!sewing) { put(g[0], JUMP); tie(g[0], g[1] || [g[0][0] + 1, g[0][1]]); sewing = true; }
    for (let i = 1; i < g.length; i++) sew(g[i]);
  };
  for (const la of layers) {
    let todo = sh.list.filter(s => s.label === la.label).map(s => ({ s, o: setOf(la, s) })).filter(q => !q.o.off);
    if (!todo.length) continue;
    const app = [];
    todo = todo.filter(q => {
      if (q.o.type !== 'applique') return true;
      const R = region(grid, sh, q.s, q.o.grow, sewn, q.o.holes); R.centre = [cx, cy];
      if (R.half * 2 < LEAST_PIECE) { q.o = { ...q.o, type: 'auto' }; small++; return true; }
      app.push({ ...q, R, a: applique(R, q.o) }); return false;
    });
    /* details inside an outlined drawing are stitched on its fabric, not cut as fabric of their own */
    for (let i = app.length - 1; i >= 0; i--) { const q = app[i]; if (app.some(p => p.R.inner.has(q.s.id)) && (override && override(q.s) || {}).type !== 'applique') { app.splice(i, 1); todo.push({ s: q.s, o: { ...q.o, type: 'auto' } }); } }
    const same = !first && !!la.color && la.color === thread, outline = app.length > 0;
    if (!first) { stop(); cmds.push({ x: 0, y: 0, c: TRIM }); trims++; }
    if (first || !same || outline) { /* an applique outline is a block of its own, also in the thread already on the machine */
      if (!first) cmds.push({ x: 0, y: 0, c: COLOR }); if (same) extra++;
      steps.push({ kind: 'thread', label: la.label, at: cmds.length, same, outline });
    }
    first = false; thread = la.color; layerAt.push({ label: la.label, at: cmds.length, color: la.color });
    if (app.length) {
      const halt = kind => { stop(); cmds.push({ x: 0, y: 0, c: TRIM }, { x: 0, y: 0, c: COLOR }); trims++; extra++; steps.push({ kind, label: la.label, n: app.length, at: cmds.length }); };
      const round = part => { for (const q of app) { const from = cmds.length; q.a[part](pos).forEach((g, i) => go(g, i ? q.R : null)); q.from = from; } };
      round('place'); halt('fabric');
      for (const { s, R, a, o } of app) pieces.push({ id: s.id, label: s.label, at: cmds.length, paths: a.paths, method: o.method, buried: [...R.over].filter(id => done.has(id)) });
      round('tack'); halt(app.some(q => q.o.method === 'trim') ? 'trim' : 'edge');
      for (const q of app) {
        const from = cmds.length; q.a.cover(pos).forEach((g, i) => go(g, i ? q.R : null)); done.add(q.s.id);
        objects.push({ id: q.s.id, label: q.s.label, type: 'applique', from, to: cmds.length, width: q.R.half * 2, area: q.R.area });
      }
    }
    while (todo.length) {
      let b = 0, bd = Infinity;
      todo.forEach((q, i) => {
        const s = q.s, k = grid.ppm, dx = Math.max(s.x0 / k - pos[0], 0, pos[0] - s.x1 / k), dy = Math.max(s.y0 / k - pos[1], 0, pos[1] - s.y1 / k), d = hyp(dx, dy);
        if (d < bd) { bd = d; b = i; }
      });
      const { s, o } = todo.splice(b, 1)[0], R = region(grid, sh, s, o.grow), start = cmds.length; R.centre = [cx, cy];
      const r = stitchShape(R, o, pos);
      r.groups.forEach((g, i) => go(g, i ? R : null)); done.add(s.id);
      objects.push({ id: s.id, label: s.label, type: r.type, from: start, to: cmds.length, width: R.half * 2, area: R.area });
    }
  }
  stop();
  /* TRIM and COLOR carry the needle's position */
  let x = 0, y = 0; for (const c of cmds) { if (c.c === TRIM || c.c === COLOR) { c.x = x; c.y = y; } else { x = c.x; y = c.y; } }
  const st = stats(cmds, trims); st.colors -= extra;
  return { cmds, objects, layerAt, steps, pieces, small, extra, cx, cy, stats: st };
}

/* Several plans sewn one after another as one design. parts: [{plan, dx, dy}], the offsets in whole 0.1 mm. */
function join(parts) {
  const cmds = [], objects = [], layerAt = [], steps = [], pieces = []; let small = 0, extra = 0, trims = 0, thread = null;
  for (const { plan: p, dx, dy } of parts) {
    small += p.small; if (!p.cmds.length) continue;
    const l = cmds[cmds.length - 1], same = !!l && !!p.layerAt[0].color && p.layerAt[0].color === thread, joined = same && !p.steps[0].outline;
    if (l) { cmds.push({ x: l.x, y: l.y, c: TRIM }); trims++; if (!joined) cmds.push({ x: l.x, y: l.y, c: COLOR }); if (same && !joined) extra++; }
    const n = cmds.length; for (const c of p.cmds) cmds.push({ x: c.x + dx, y: c.y + dy, c: c.c });
    for (const o of p.objects) objects.push({ ...o, from: o.from + n, to: o.to + n });
    for (const q of p.layerAt) layerAt.push({ ...q, at: q.at + n });
    p.steps.forEach((q, i) => { if (i || !joined) steps.push({ ...q, at: q.at + n, same: i ? q.same : same }); });
    for (const q of p.pieces) pieces.push({ ...q, at: q.at + n, dx, dy, cx: p.cx, cy: p.cy });
    trims += p.stats.trims; extra += p.extra; thread = p.layerAt[p.layerAt.length - 1].color;
  }
  const st = stats(cmds, trims); st.colors -= extra;
  return { cmds, objects, layerAt, steps, pieces, small, stats: st };
}

function stats(cmds, trims) {
  let n = 0, jumps = 0, colors = cmds.length ? 1 : 0, thread = 0, long = 0, px = 0, py = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0, any = false;
  const cell = new Map();
  for (const c of cmds) {
    if (c.c === COLOR) colors++;
    if (c.c === JUMP) jumps++;
    if (c.c === ST) {
      const d = hyp(c.x - px, c.y - py) / 10; n++; thread += d; if (d > long) long = d;
      const k = Math.floor(c.x / 10) * 4096 + Math.floor(c.y / 10); cell.set(k, (cell.get(k) || 0) + 1);
      if (!any) { x0 = x1 = c.x; y0 = y1 = c.y; any = true; }
      x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y);
    }
    px = c.x; py = c.y;
  }
  const v = [...cell.values()].sort((a, b) => a - b);
  return { stitches: n, jumps, trims, colors, longest: long, width: (x1 - x0) / 10, height: (y1 - y0) / 10, box: [x0, y0, x1, y1],
    threadM: thread * 1.35 / 1000, dense: v.length ? v[Math.floor(v.length * 0.995)] : 0, hot: v.filter(n => n > 16).length, peak: v.length ? v[v.length - 1] : 0, cell };
}

const api = { plan, join, preset, THREADS, PRESETS, FABRICS, DEFAULTS, PATTERNS, region, graph, contours };
if (typeof module === 'object') module.exports = api; else root.Stitch = api;
})(typeof self !== 'undefined' ? self : this);
