/* Layers the person adds: text, drawn lines and basic shapes. Sizes in mm, x and y from the hoop's centre, rot in degrees.
   text: {kind, text, font, size, gap, lead, align, curve}  shapes: {kind, w, h}  line: {kind, w, thick}  free: {kind, w, h, pts: -0.5..0.5, thick, closed} */
(function (root) {
'use strict';
const FONTS = [
  ['figtree', 'Figtree', 800, 'sans-serif'], ['montserrat', 'Montserrat', 700, 'sans-serif'], ['fredoka', 'Fredoka', 600, 'sans-serif'], ['comfortaa', 'Comfortaa', 700, 'sans-serif'],
  ['oswald', 'Oswald', 600, 'sans-serif'], ['robotoslab', 'Roboto Slab', 700, 'serif'], ['playfair', 'Playfair Display', 800, 'serif'], ['cinzel', 'Cinzel', 700, 'serif'],
  ['abril', 'Abril Fatface', 400, 'serif'], ['alfa', 'Alfa Slab One', 400, 'serif'], ['graduate', 'Graduate', 400, 'serif'], ['blackops', 'Black Ops One', 400, 'sans-serif'],
  ['pacifico', 'Pacifico', 400, 'cursive'], ['lobster', 'Lobster', 400, 'cursive'], ['dancing', 'Dancing Script', 700, 'cursive'], ['satisfy', 'Satisfy', 400, 'cursive'],
  ['greatvibes', 'Great Vibes', 400, 'cursive'], ['marker', 'Permanent Marker', 400, 'cursive'], ['bangers', 'Bangers', 400, 'cursive'], ['fraktur', 'UnifrakturCook', 700, 'serif']
].map(([id, name, weight, kind]) => ({ id, name, weight, css: `"${name}", ${kind}` }));
const NAME = { text: 'Text', free: 'Drawing', line: 'Line', rect: 'Rectangle', oval: 'Circle', tri: 'Triangle', star: 'Star', heart: 'Heart' };
const fontOf = it => FONTS.find(f => f.id === it.font) || FONTS[0];
const isLine = it => it.kind === 'line' || it.kind === 'free' && !it.closed;

/* ---------- fonts ---------- */
let sheet = null; const state = new Map();
function loadSheet() {
  return sheet = sheet || new Promise((ok, no) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.onload = ok; l.onerror = () => { sheet = null; l.remove(); no(); };
    l.href = 'https://fonts.googleapis.com/css2?' + FONTS.map(f => 'family=' + f.name.replace(/ /g, '+') + (f.weight === 400 ? '' : ':wght@' + f.weight)).join('&') + '&display=swap';
    document.head.append(l);
  });
}
/* 'ok', 'fail' or 'wait'; done() runs once when a wait ends. Fonts come in parts, so unusual letters count as their own. */
function font(it, done) {
  const f = fontOf(it), rare = [...new Set(it.text.replace(/[\x00-\x7e]/g, ''))].sort().join(''), key = f.id + rare;
  if (state.has(key)) return state.get(key);
  state.set(key, 'wait');
  const end = v => { if (state.get(key) !== 'wait') return; state.set(key, v); cache.clear(); done(); };
  setTimeout(() => end('fail'), 9000);
  loadSheet().then(() => document.fonts.load(`${f.weight} 40px "${f.name}"`, 'Hn' + rare)).then(a => end(a.length ? 'ok' : 'fail'), () => end('fail'));
  return 'wait';
}
/* a failed font may be asked for again, for instance after going online */
const retry = () => { for (const [k, v] of state) if (v === 'fail') state.delete(k); };

/* ---------- text ---------- */
const PX = 200, probe = document.createElement('canvas').getContext('2d'), cache = new Map();
const chars = t => window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(t)].map(s => s.segment) : [...t];
/* glyph runs with their place, in mm from the middle of the text: {t, x, y, a, dx} */
function layout(it) {
  const key = JSON.stringify([it.text, it.font, it.size, it.gap, it.lead, it.align, it.curve]); if (cache.has(key)) return cache.get(key);
  const f = fontOf(it), g = probe; g.font = `${f.weight} ${PX}px ${f.css}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const k = it.size / (g.measureText('H').actualBoundingBoxAscent || PX * 0.7), lh = it.size * 1.6 * it.lead, runs = [];
  const lines = it.text.split('\n').map(t => {
    const c = chars(t), whole = !it.gap && !it.curve, parts = whole ? [t] : c, out = []; let pre = '', i = 0;
    for (const p of parts) { out.push({ t: p, x: g.measureText(pre).width * k + i * it.gap, w: g.measureText(p).width * k }); pre += p; i++; }
    return { parts: out, w: g.measureText(t).width * k + Math.max(0, parts.length - 1) * it.gap };
  });
  const W = Math.max(0.1, ...lines.map(l => l.w)), curve = it.curve * Math.PI / 180, R = curve ? W / Math.abs(curve) : 0;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  lines.forEach((l, n) => {
    const left = it.align === 'left' ? -W / 2 : it.align === 'right' ? W / 2 - l.w : -l.w / 2;
    for (const p of l.parts) {
      if (!p.t.trim()) continue;
      let x = left + p.x + p.w / 2, y = n * lh, a = 0;
      if (curve) { const r = Math.max(it.size * 0.4, R + (curve > 0 ? -n : n) * lh); a = x / r; x = r * Math.sin(a); y = curve > 0 ? -r * Math.cos(a) : r * Math.cos(a); if (curve < 0) a = -a; }
      const m = g.measureText(p.t), c = Math.cos(a), s = Math.sin(a);
      for (const u of [-m.actualBoundingBoxLeft * k - p.w / 2, m.actualBoundingBoxRight * k - p.w / 2]) for (const v of [-m.actualBoundingBoxAscent * k, m.actualBoundingBoxDescent * k]) {
        const X = x + u * c - v * s, Y = y + u * s + v * c; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      }
      runs.push({ t: p.t, x, y, a, dx: -p.w / 2 });
    }
  });
  if (!runs.length) { x0 = y0 = -it.size / 2; x1 = y1 = it.size / 2; }
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; for (const r of runs) { r.x -= mx; r.y -= my; }
  const out = { runs, k, w: x1 - x0, h: y1 - y0 }; if (cache.size > 200) cache.clear(); cache.set(key, out); return out;
}

/* ---------- geometry ---------- */
const size = it => it.kind === 'text' ? layout(it) : { w: it.w, h: it.kind === 'line' ? 0 : it.h };
const turn = (it, x, y) => { const a = it.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const back = (it, x, y) => turn({ rot: -it.rot }, x - it.x, y - it.y); /* hoop mm -> the layer's own mm */
/* the line's points in the layer's own mm, corners of hand drawing rounded */
function points(it) {
  if (it.kind === 'line') return [[-it.w / 2, 0], [it.w / 2, 0]];
  let p = it.pts.map(([x, y]) => [x * it.w, y * it.h]);
  for (let n = 0; n < 2 && p.length > 2; n++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } q.push(p[p.length - 1]); p = q; }
  return p;
}
/* Paint in the current colours, the canvas already in the layer's own mm. */
function paint(g, it) {
  if (it.kind === 'text') {
    const f = fontOf(it), { runs, k } = layout(it); g.font = `${f.weight} ${PX}px ${f.css}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    for (const r of runs) { g.save(); g.translate(r.x, r.y); g.rotate(r.a); g.translate(r.dx, 0); g.scale(k, k); g.fillText(r.t, 0, 0); g.restore(); }
    return;
  }
  const a = it.w / 2, b = it.h / 2, poly = p => p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.beginPath();
  if (isLine(it)) { poly(points(it)); g.lineWidth = Math.max(0.5, it.thick); g.lineCap = g.lineJoin = 'round'; g.stroke(); return; }
  if (it.kind === 'free') poly(points(it));
  else if (it.kind === 'oval') g.ellipse(0, 0, a, b, 0, 0, 2 * Math.PI);
  else if (it.kind === 'tri') poly([[0, -b], [a, b], [-a, b]]);
  else if (it.kind === 'star') { const q = []; for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5, r = i & 1 ? 0.45 : 1; q.push([Math.sin(t) * r / 0.951 * a, ((1 - Math.cos(t) * r) / 1.809 * 2 - 1) * b]); } poly(q); }
  else if (it.kind === 'heart') { g.moveTo(0, b); g.bezierCurveTo(-a * 0.5, b * 0.52, -a, b * 0.1, -a, -b * 0.42); g.bezierCurveTo(-a, -b * 1.18, -a * 0.2, -b * 1.18, 0, -b * 0.5); g.bezierCurveTo(a * 0.2, -b * 1.18, a, -b * 1.18, a, -b * 0.42); g.bezierCurveTo(a, b * 0.1, a * 0.5, b * 0.52, 0, b); }
  else g.rect(-a, -b, it.w, it.h);
  g.closePath(); g.fill();
}
/* The layer as a one-label stitch grid, centred on itself. */
function raster(it, label) {
  const s = size(it), pad = (isLine(it) ? Math.max(0.5, it.thick) : 0) + 2, a = it.rot * Math.PI / 180, c = Math.abs(Math.cos(a)), d = Math.abs(Math.sin(a));
  const wm = s.w * c + s.h * d + pad, hm = s.w * d + s.h * c + pad, ppm = Math.min(10, Math.sqrt(4e6 / (wm * hm))), W = Math.ceil(wm * ppm), H = Math.ceil(hm * ppm);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
  g.setTransform(ppm, 0, 0, ppm, W / 2, H / 2); g.rotate(a); paint(g, it);
  const px = g.getImageData(0, 0, W, H).data, lab = new Uint8Array(W * H).fill(root.Trace.BG); let any = false;
  for (let i = 0; i < lab.length; i++) if (px[i * 4 + 3] > 127) { lab[i] = 0; any = true; }
  if (!any) return null;
  const grid = { lab, W, H, ppm, widthMm: W / ppm, heightMm: H / ppm }, sh = root.Trace.shapes(grid, 0.3); for (const q of sh.list) q.label = label;
  return { grid, sh, line: isLine(it) ? points(it).map(([x, y]) => { const q = turn(it, x, y); return [q[0] + grid.widthMm / 2, q[1] + grid.heightMm / 2]; }) : null };
}
/* Is hoop point x, y on the layer, or within near mm of it? */
function hit(it, x, y, near) {
  const [u, v] = back(it, x, y), s = size(it), m = near + (isLine(it) ? it.thick / 2 : 0);
  if (Math.abs(u) > s.w / 2 + m || Math.abs(v) > s.h / 2 + m) return false;
  if (!isLine(it)) return true;
  const p = points(it);
  for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * X + (v - a[1]) * Y) / (X * X + Y * Y || 1))); if (Math.hypot(u - a[0] - X * t, v - a[1] - Y * t) <= m) return true; }
  return false;
}
/* Fewer points for a hand-drawn line, none more than tol mm off (Douglas-Peucker). */
function simplify(p, tol) {
  const keep = new Set([0, p.length - 1]), st = [[0, p.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(), X = p[b][0] - p[a][0], Y = p[b][1] - p[a][1], l = Math.hypot(X, Y); let m = tol, k = -1;
    for (let i = a + 1; i < b; i++) { const d = l > 1e-6 ? Math.abs((p[i][0] - p[a][0]) * Y - (p[i][1] - p[a][1]) * X) / l : Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]); if (d > m) { m = d; k = i; } }
    if (k > 0) { keep.add(k); st.push([a, k], [k, b]); }
  }
  return p.filter((_, i) => keep.has(i));
}
/* Hand-drawn hoop points -> a layer's own fields, or null when too short to sew. */
function fromPoints(p) {
  let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (len < 2) return null;
  const soft = p.map((q, i) => { const n = Math.min(2, i, p.length - 1 - i); let x = 0, y = 0; for (let j = -n; j <= n; j++) { x += p[i + j][0]; y += p[i + j][1]; } return [x / (2 * n + 1), y / (2 * n + 1)]; }), q = simplify(soft, 0.15);
  const X = q.map(v => v[0]), Y = q.map(v => v[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), w = x1 - x0, h = y1 - y0, x = (x0 + x1) / 2, y = (y0 + y1) / 2, r = v => Math.round(v * 1e4) / 1e4;
  return { x, y, w, h, rot: 0, pts: q.map(v => [w ? r((v[0] - x) / w) : 0, h ? r((v[1] - y) / h) : 0]) };
}
root.Items = { FONTS, NAME, fontOf, isLine, font, loadSheet, retry, size, turn, back, paint, raster, hit, fromPoints };
})(self);
