{
'use strict';
const $ = id => document.getElementById(id);
const { FABRICS, PRESETS, THREADS } = Stitch, { ST, COLOR } = DST;

const HOOPS = [
  { id: 'eoc07-s', name: 'Poolin EOC07, 5.5 × 5.5 in', w: 140, h: 140, spm: 860 },
  { id: 'eoc07-m', name: 'Poolin EOC07, 7.9 × 7.9 in', w: 200, h: 200, spm: 860 },
  { id: 'eoc07-l', name: 'Poolin EOC07, 7.9 × 15 in', w: 200, h: 380, spm: 860 },
  { id: 'eoc05-s', name: 'Poolin EOC05, 4 × 4 in', w: 100, h: 100, spm: 700 },
  { id: 'eoc05-l', name: 'Poolin EOC05, 4 × 9.25 in', w: 100, h: 235, spm: 700 },
  { id: 'eoc06-s', name: 'Poolin EOC06, 5.5 × 5.5 in', w: 140, h: 140, spm: 860 },
  { id: 'eoc06-m', name: 'Poolin EOC06, 7.9 × 7.9 in', w: 200, h: 200, spm: 860 },
  { id: 'eoc06-l', name: 'Poolin EOC06, 7.9 × 11 in', w: 200, h: 280, spm: 860 },
  { id: 'g57', name: 'Other machine, 5 × 7 in', w: 130, h: 180, spm: 700 },
  { id: 'g610', name: 'Other machine, 6 × 10 in', w: 160, h: 260, spm: 700 }
];
const TYPES = [
  ['auto', 'Automatic', '<path d="M8 22 18 6l6 10 5-6 7 12"/><circle cx="33" cy="6" r="2"/>', 'Picks satin for lettering and lines, fill for larger shapes.'],
  ['fill', 'Fill (tatami)', '<path d="M4 5h36M4 11h36M4 17h36M4 23h36" stroke-dasharray="9 3"/>', 'Rows of stitches. Best for areas wider than 7 mm.'],
  ['satin', 'Satin column', '<path d="M4 23 8 5l3 18 4-18 3 18 4-18 3 18 4-18 3 18 4-18 3 18"/>', 'Glossy side-to-side stitches. Best for lettering, 1 to 7 mm wide. Shapes over 12 mm wide are filled instead.'],
  ['contour', 'Contour fill', '<ellipse cx="22" cy="14" rx="19" ry="12"/><ellipse cx="22" cy="14" rx="13" ry="8"/><ellipse cx="22" cy="14" rx="7" ry="4"/>', 'Rows follow the outline of the shape.'],
  ['border', 'Fill + satin edge', '<path d="M10 9h24M10 14h24M10 19h24"/><rect x="4" y="3" width="36" height="22" rx="3" stroke-width="4"/>', 'Filled, with a raised satin border. Good for badges.'],
  ['outline', 'Satin outline', '<rect x="5" y="4" width="34" height="20" rx="8" stroke-width="5" stroke-dasharray="2 1.4"/>', 'Only the edge, in satin.'],
  ['run', 'Running outline', '<rect x="5" y="4" width="34" height="20" rx="8" stroke-dasharray="6 3"/>', 'One thin line around the shape.'],
  ['bean', 'Triple outline', '<rect x="5" y="4" width="34" height="20" rx="8" stroke-width="3" stroke-dasharray="7 2"/>', 'A bolder line, each stitch sewn three times.'],
  ['center', 'Centre line', '<path d="M5 20c8-18 14 10 34-12" stroke-width="2.6" stroke-dasharray="6 2"/>', 'One triple line down the middle. Best for fine line art.'],
  ['applique', 'Appliqué', '<path d="M9 7h26v14H9z" fill="currentColor" fill-opacity=".25" stroke="none"/><path d="M7 5h30v18H7z" stroke-width="3" stroke-dasharray="1.6 1.2"/>', 'A piece of fabric sewn on in place of a fill. The machine marks the spot, stops for the fabric, then sews the edge.']
];
const NAMES = [['Black', '#000000'], ['White', '#ffffff'], ['Grey', '#808080'], ['Silver', '#c4c4c4'], ['Charcoal', '#3a3a3a'], ['Red', '#d8202a'], ['Dark red', '#8b1420'], ['Pink', '#f59ab5'], ['Hot pink', '#e6307f'], ['Orange', '#f0801e'], ['Peach', '#f8c8a4'], ['Yellow', '#f9d830'], ['Gold', '#c8982c'], ['Cream', '#f6ecd0'], ['Brown', '#6f4424'], ['Tan', '#c29a6c'], ['Green', '#2c9440'], ['Dark green', '#14502c'], ['Lime', '#96cc3c'], ['Teal', '#148a8a'], ['Sky blue', '#74bfec'], ['Blue', '#1e5cc0'], ['Navy', '#16264e'], ['Purple', '#6c3498'], ['Lilac', '#b89adc']];
const SAMPLE = '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 200 200"><path fill="#d8202a" d="M100 62C60 38 24 62 30 104c6 40 44 74 70 84 26-10 64-44 70-84 6-42-30-66-70-42z"/><path fill="#2c9440" d="M100 70C84 86 66 84 54 74c12-2 16-8 18-14-14 2-24-4-30-14 18-4 36-2 48 6-2-14-2-26 4-38l12 0c-4 12-4 24-2 38 12-8 34-12 54-6-6 10-16 16-32 14 4 6 10 12 20 14-14 10-32 12-46-4z"/><g fill="#f9d830"><ellipse cx="62" cy="100" rx="4" ry="6.500"/><ellipse cx="88" cy="106" rx="4" ry="6.500"/><ellipse cx="114" cy="106" rx="4" ry="6.500"/><ellipse cx="140" cy="100" rx="4" ry="6.500"/><ellipse cx="74" cy="128" rx="4" ry="6.500"/><ellipse cx="101" cy="132" rx="4" ry="6.500"/><ellipse cx="128" cy="128" rx="4" ry="6.500"/><ellipse cx="88" cy="154" rx="4" ry="6.500"/><ellipse cx="114" cy="154" rx="4" ry="6.500"/></g></svg>';

const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const threadName = h => { const l = Trace.rgb2lab(...Preview.rgb(h)); let b, bd = Infinity; for (const [n, x] of NAMES) { const q = Trace.rgb2lab(...Preview.rgb(x)), d = (l[0] - q[0]) ** 2 + (l[1] - q[1]) ** 2 + (l[2] - q[2]) ** 2; if (d < bd) { bd = d; b = n; } } return b; };

let S = { w: 90, hoop: 'eoc07-s', preset: 'balanced', fabric: 'woven', thread: '40', fabcol: '#f3f1ea', unit: 'mm', ncol: 0, bg: 'auto', order: null, layers: {}, shapes: [],
  items: [], ax: 0, ay: 0, noArt: false }; /* items: added text and drawings (js/items.js), their colour and stitches in layers[id]; ax, ay: the picture's place, mm from the centre */
/* prefs without v were saved when the EOC05 hoop was the default, so their hoop is not a choice */
try { const p = JSON.parse(localStorage.getItem('fe-prefs') || '{}'); for (const k of ['hoop', 'preset', 'fabric', 'thread', 'fabcol', 'unit']) if (typeof p[k] === 'string' && !(k === 'hoop' && !p.v)) S[k] = p[k]; } catch {}
if (!FABRICS[S.fabric]) S.fabric = 'woven';
if (!PRESETS[S.preset]) S.preset = 'balanced';
if (!THREADS[S.thread]) S.thread = '40';
let art = null, name = 'strawberry', fileLabel = 'Sample design: strawberry';
let seg = null, grid = null, sh = null, P = null, segKey = '', gridKey = '';
let sel = null;             /* {label} (a colour of the picture, or an added layer's id) or {label, x, y} (x, y are 0..1 across the design) */
let past = [], future = [], lastTag = '';
const hoop = () => HOOPS.find(h => h.id === S.hoop) || HOOPS[0];

/* ---------- history ---------- */
function change(fn, tag) {
  if (!tag || tag !== lastTag) { past.push(JSON.stringify(S)); if (past.length > 60) past.shift(); }
  lastTag = tag || ''; future = []; openErr = ''; fn(); refresh(tag ? 160 : 0);
}
function step(from, to) {
  if (!from.length) return;
  const { unit } = S; to.push(JSON.stringify(S)); S = { ...JSON.parse(from.pop()), unit }; lastTag = ''; sliding = false; sel = sel && isItem(sel.label) ? sel : null; refresh(0);
}

/* ---------- added layers ---------- */
const isItem = l => typeof l === 'string', itemOf = l => S.items.find(q => q.id === l);
const itemName = it => { if (it.kind !== 'text') return Items.NAME[it.kind]; const t = it.text.trim().replace(/\s+/g, ' '); return t ? `Text “${t.length > 18 ? t.slice(0, 17) + '…' : t}”` : 'Empty text'; };
const itemLayers = () => Object.fromEntries(S.items.map(q => [q.id, S.layers[q.id] || {}]));
let ink = '#16264e'; /* the colour the next added layer starts with */

/* ---------- pipeline ---------- */
let timer = 0, stale = true;      /* stale: P does not match S yet */
let working = '', openErr = '', buildErr = '', sliding = false;
function refresh(wait) {
  stale = true;
  $('undo').disabled = !past.length; $('redo').disabled = !future.length;
  try { localStorage.setItem('fe-prefs', JSON.stringify({ v: 2, hoop: S.hoop, preset: S.preset, fabric: S.fabric, thread: S.thread, fabcol: S.fabcol, unit: S.unit })); } catch {}
  clearTimeout(timer);
  timer = setTimeout(() => { busy('Working out the stitches…'); timer = setTimeout(rebuild, 20); }, wait || 0);
}
function rebuild() {
  clearTimeout(timer); stale = false; buildErr = '';
  try { build(); } catch (e) { console.error(e); P = null; buildErr = 'That picture could not be converted. Try fewer colours or a simpler picture.'; panel(); draw(); }
  busy('');
}
/* progress and problems share one line; a problem stays until it is dealt with */
function busy(progress) {
  working = progress; const t = working || openErr || buildErr;
  const b = $('busy'); b.textContent = ''; if (t) { const s = document.createElement('span'); s.textContent = t; b.append(s); } }

const settings = label => ({ ...Stitch.preset(PRESETS[S.preset] ? S.preset : 'balanced', S.fabric, S.thread), angle: label % 2 ? 135 : 45, ...(isItem(label) && itemOf(label)?.kind === 'text' ? { holes: 'keep' } : {}), ...(S.layers[label] || {}).set });
const edited = () => Object.values(S.layers).some(q => Object.keys(q.set || {}).length) || S.shapes.some(q => Object.keys(q.set).some(k => k !== 'off'));
const colorOf = l => (S.layers[l] || {}).color || (isItem(l) ? '#16264e' : hex(seg.colors[l]));
/* fabric colour of an applique piece: its own, its colour's, or the artwork's */
const fabOf = p => { if (isItem(p.label)) return settings(p.label).fab || colorOf(p.label); const own = S.shapes.find(q => { const s = shapeAt(q.label, q.x, q.y); return s && s.id === p.id; }); return (own && own.set.fab) || settings(p.label).fab || hex(seg.colors[p.label]); };
const isOn = l => { const q = S.layers[l] || {}; return q.on === undefined ? l !== seg.enclosed : q.on; };
function shapeAt(label, x, y) {
  if (!grid || !sh) return null;
  const X = Math.min(grid.W - 1, Math.max(0, Math.floor(x * grid.W))), Y = Math.min(grid.H - 1, Math.max(0, Math.floor(y * grid.H))), id = sh.id[Y * grid.W + X];
  return id >= 0 && (label === null || sh.list[id].label === label) ? sh.list[id] : null;
}

/* plans of the last build, so moving one layer does not work out the others again */
let plans = new Map(), fresh = new Map();
const memo = (key, f) => { const v = plans.has(key) ? plans.get(key) : f(); fresh.set(key, v); return v; };
const fontMissing = new Set();
function planItem(it) {
  const l = it.id, set = settings(l), color = colorOf(l), font = it.kind === 'text' ? Items.font(it, () => refresh(0)) : '';
  if (font === 'fail') fontMissing.add(Items.fontOf(it).name);
  return memo(JSON.stringify([{ ...it, x: 0, y: 0 }, set, color, font]), () => {
    const q = Items.raster(it, l); if (!q) return null;
    return Stitch.plan(q.grid, q.sh, [{ label: l, color, set: q.line ? { ...set, line: q.line, lineWidth: Math.max(0.5, it.thick) } : set }]);
  });
}
function build() {
  if (!art) return;
  const k1 = [art.key, S.ncol, S.bg].join(); let none = '';
  if (S.noArt) { seg = { colors: [], enclosed: -1, transparent: true }; grid = sh = null; segKey = gridKey = ''; none = 'Nothing to stitch yet. Add text, draw a shape or open a picture.'; }
  else {
    if (k1 !== segKey) { seg = Trace.segment(art.data, art.w, art.h, { colors: S.ncol, background: S.bg }); segKey = k1; gridKey = ''; }
    const k2 = k1 + ',' + S.w;
    if (k2 !== gridKey) {
      grid = Trace.toGrid(seg, art.w, art.h, S.w); sh = grid && Trace.shapes(grid, 0.6); gridKey = grid ? k2 : '';
    }
    if (!grid) none = 'Nothing to stitch in the picture. ' + (seg.transparent ? 'Open another one.' : 'Set Background to "Stitch it" or open another one.');
  }
  if (!grid && !S.items.length) { P = null; stop(); buildErr = none; panel(); draw(); return; }
  const area = {}; if (sh) for (const s of sh.list) area[s.label] = (area[s.label] || 0) + s.n;
  const have = Object.keys(area).map(Number).sort((a, b) => area[b] - area[a]).concat(S.items.map(q => q.id));
  let order = (S.order || []).filter(l => have.includes(l)); if (order.every(isItem)) order = have.filter(l => !isItem(l)).concat(order); /* a picture that comes back goes under the added layers */
  for (const l of have) if (!order.includes(l)) order.push(l);
  S.order = order;
  if (sel && sel.x !== undefined && !shapeAt(sel.label, sel.x, sel.y)) sel = { label: sel.label };
  if (!sel || !order.includes(sel.label)) sel = { label: order.find(isOn) ?? order[0] };
  const special = new Map();
  for (const q of S.shapes) { const s = shapeAt(q.label, q.x, q.y); if (s) special.set(s.id, q.set); }
  const on = order.filter(isOn), layers = on.filter(l => !isItem(l)).map(l => ({ label: l, color: colorOf(l), set: settings(l) }));
  /* neighbouring picture colours are planned together, each added layer on its own */
  const parts = []; let run = [], before = []; fresh = new Map(); fontMissing.clear();
  const flush = () => {
    if (!run.length) return; const now = run, was = before;
    parts.push({ dx: Math.round(S.ax * 10), dy: Math.round(S.ay * 10), plan: memo(JSON.stringify([gridKey, now, layers, was, [...special]]), () =>
      Stitch.plan(grid, sh, now, s => special.get(s.id), now.length < layers.length ? { layers, before: was } : undefined)) });
    before = was.concat(now.map(q => q.label)); run = [];
  };
  for (const l of on) {
    if (!isItem(l)) { run.push(layers.find(q => q.label === l)); continue; }
    flush(); const it = itemOf(l), plan = planItem(it); if (plan) parts.push({ plan, dx: Math.round(it.x * 10), dy: Math.round(it.y * 10) });
  }
  flush(); plans = fresh;
  const atEnd = !P || pos >= P.cmds.length;
  P = Stitch.join(parts);
  P.colorAt = P.layerAt.map(q => ({ at: q.at, hex: colorOf(q.label), label: q.label }));
  if (!P.colorAt.length) P.colorAt = [{ at: 0, hex: '#000000' }];
  P.laid = P.pieces.map(p => ({ at: p.at, hex: fabOf(p), paths: p.paths.map(q => q.map(([x, y]) => [(x - p.cx) * 10 + p.dx, (y - p.cy) * 10 + p.dy])) }));
  P.per = {}; P.colorAt.forEach((q, i) => { const end = i + 1 < P.colorAt.length ? P.colorAt[i + 1].at : P.cmds.length; let n = 0; for (let j = q.at; j < end; j++) if (P.cmds[j].c === ST) n++; P.per[q.label] = n; });
  P.steps.forEach((q, i) => { const end = i + 1 < P.steps.length ? P.steps[i + 1].at : P.cmds.length; q.sewn = 0; for (let j = q.at; j < end; j++) if (P.cmds[j].c === ST) q.sewn++; });
  let n = 0; P.nth = Uint32Array.from(P.cmds, c => (n += c.c === ST));
  stop(); pos = atEnd ? P.cmds.length : Math.min(pos, P.cmds.length);
  buf.key = ''; panel(); draw();
}

/* ---------- artwork in ---------- */
let artN = 0;
function setArt(img, w, h, label) {
  const k = Math.min(1, 1200 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
  art = { data: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height, canvas: c, key: ++artN };
  fileLabel = label;
}
const load = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
const svgImage = e => load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(e)));
async function loadSvg(text) {
  const d = new DOMParser().parseFromString(text, 'image/svg+xml'), e = d.documentElement;
  if (e.localName !== 'svg') throw new Error('not svg');
  const vb = (e.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), boxed = vb.length === 4 && vb[2] > 0 && vb[3] > 0;
  const PX = { '': 1, px: 1, mm: 96 / 25.4, cm: 96 / 2.54, in: 96, pt: 96 / 72, pc: 16 };
  const units = a => { const m = /^\s*([\d.]+(?:e[+-]?\d+)?)\s*([a-z]*)\s*$/i.exec(e.getAttribute(a) || ''); return m && PX[m[2].toLowerCase()] ? m[1] * PX[m[2].toLowerCase()] : 0; };
  let w = boxed ? vb[2] : units('width'), h = boxed ? vb[3] : units('height');
  if (!boxed && !(w > 0 && h > 0)) { /* no usable size: draw a wide area once and see where the art is */
    const n = 1000, area = 4000, c = document.createElement('canvas'); c.width = c.height = n;
    e.setAttribute('viewBox', `0 0 ${area} ${area}`); e.setAttribute('width', n); e.setAttribute('height', n);
    const g = c.getContext('2d'); g.drawImage(await svgImage(e), 0, 0);
    const d = g.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = -1, y1 = -1;
    for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 8) { const x = i % n, y = (i - x) / n; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) throw new Error('empty svg');
    const q = area / n; w = (x1 - x0 + 3) * q; h = (y1 - y0 + 3) * q; e.setAttribute('viewBox', `${(x0 - 1) * q} ${(y0 - 1) * q} ${w} ${h}`);
  } else if (!boxed) e.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const k = 1200 / Math.max(w, h); e.setAttribute('width', w * k); e.setAttribute('height', h * k);
  return [await svgImage(e), w * k, h * k];
}
let opening = 0; /* only the newest open may finish */
async function openFile(f) {
  if (!f) return;
  const me = ++opening, late = () => me !== opening;
  openErr = ''; busy('Opening the picture…');
  try {
    if (/svg/.test(f.type) || /\.svg$/i.test(f.name)) { const [i, w, h] = await loadSvg(await f.text()); if (late()) return; setArt(i, w, h, f.name); }
    else { const u = URL.createObjectURL(f), i = await load(u).finally(() => URL.revokeObjectURL(u)); if (late()) return; setArt(i, i.naturalWidth, i.naturalHeight, f.name); }
  } catch { if (!late()) { openErr = `${f.name} could not be opened. Use a PNG, JPG, WebP or SVG file.`; busy(''); } return; }
  name = f.name.replace(/\.[^.]+$/, ''); past = []; future = []; sel = null;
  S = { ...S, order: null, layers: itemLayers(), shapes: [], ncol: 0, bg: 'auto', ax: 0, ay: 0, noArt: false }; /* added text and drawings stay */
  fitHoop(); pos = Infinity; view.fit = true; refresh(0);
}
function ratio() { /* height / width of the design without its background */
  const s = Trace.segment(art.data, art.w, art.h, { colors: S.ncol, background: S.bg });
  seg = s; segKey = [art.key, S.ncol, S.bg].join(); gridKey = '';
  const b = Trace.box(s.lab, art.w, art.h); return b ? b.h / b.w : 1;
}
function fitHoop() { const h = hoop(), r = ratio(); const w = Math.min(h.w - 6, (h.h - 6) / r); S.w = Math.max(1, w < 20 ? Math.floor(w * 10) / 10 : Math.floor(w)); S.ax = S.ay = 0; }

/* ---------- drawing ---------- */
const cv = $('view'), ctx = cv.getContext('2d'), buf = { c: document.createElement('canvas'), key: '', n: 0 };
const view = { s: 0.5, x: 0, y: 0, fit: true, real: false, moved: false }; /* s = css px per 0.1 mm; real: the hoop has its true size on this screen */
let mode = 'real', pos = Infinity, playing = 0, settle = 0, tile = { hex: '', c: null };
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
function fitView() {
  const h = hoop(), top = 112, W = cv.clientWidth, H = cv.clientHeight, m = 24, low = W <= 520 ? 64 : m; /* small screens have buttons along the bottom */
  view.s = Math.max(0.05, Math.min((W - 2 * m) / (h.w * 10 + 120), (H - top - low) / (h.h * 10 + 120)));
  view.x = W / 2; view.y = top + (H - top - low) / 2;
}
function centre() { view.moved = false; view.x = cv.clientWidth / 2; view.y = cv.clientHeight / 2; }
function setReal() { view.fit = false; view.real = true; centre(); draw(); }
let queued = false, typing = '';
function draw(moving, tick) {
  if (tick && buf.hold) { /* zooming while it plays: keep the quick path */ } else if (moving) { clearTimeout(settle); settle = setTimeout(() => { buf.hold = false; draw(); }, 140); buf.hold = true; } else buf.hold = false;
  if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); }
}
function paint() {
  const d = dpr(), W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  if (view.fit) fitView(); else if (view.real) view.s = Real.pxPerMm() / 10; /* asked each time: the window may be on another screen now */
  zoomState();
  const g = ctx, h = hoop(), v = { s: view.s * d, x: view.x * d, y: view.y * d }, hw = h.w * 5 * v.s, hh = h.h * 5 * v.s;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  if (tile.hex !== S.fabcol) tile = { hex: S.fabcol, c: Preview.fabric(S.fabcol) };
  const rr = (k, r) => { g.beginPath(); g.roundRect(v.x - hw - k, v.y - hh - k, 2 * (hw + k), 2 * (hh + k), r); };
  const showH = $('showHoop').checked, ring = 46 * v.s, rad = Math.min(hw, hh) * 0.28;
  const cloth = g.createPattern(tile.c, 'repeat'); cloth.setTransform(new DOMMatrix([d, 0, 0, d, v.x % (8 * d), v.y % (8 * d)]));
  if (showH) {
    rr(ring + 5 * v.s, rad + ring); g.fillStyle = '#0003'; g.save(); g.translate(0, 10 * v.s); g.fill(); g.restore();
    rr(ring, rad + ring); g.fillStyle = '#e9b872'; g.fill();
    rr(ring * 0.5, rad + ring * 0.5); g.strokeStyle = '#b87f3d'; g.lineWidth = Math.max(1, 5 * v.s); g.stroke();
    g.fillStyle = '#c9cfd2'; g.fillRect(v.x - 40 * v.s, v.y - hh - ring - 34 * v.s, 80 * v.s, 44 * v.s); g.fillStyle = '#8d979c'; g.fillRect(v.x - 62 * v.s, v.y - hh - ring - 22 * v.s, 124 * v.s, 14 * v.s);
    rr(0, rad); g.fillStyle = cloth; g.fill(); g.strokeStyle = '#0004'; g.lineWidth = 1.5 * d; g.stroke();
    g.setLineDash([5 * d, 5 * d]); g.strokeStyle = '#8888'; g.lineWidth = d; g.strokeRect(v.x - hw, v.y - hh, 2 * hw, 2 * hh);
    g.beginPath(); g.moveTo(v.x - 30 * v.s, v.y); g.lineTo(v.x + 30 * v.s, v.y); g.moveTo(v.x, v.y - 30 * v.s); g.lineTo(v.x, v.y + 30 * v.s); g.stroke(); g.setLineDash([]);
  } else { g.fillStyle = cloth; g.fillRect(0, 0, cv.width, cv.height); }
  if (P) paintDesign(g, v, d);
  paintTools(g, v, d);
  if (view.real) ruler(g, d, W, H);
}
function paintArt(g, v, ax, ay) {
    const [cx, cy, cw, ch] = grid.crop, w = grid.widthMm * 10 * v.s, hgt = grid.heightMm * 10 * v.s; g.imageSmoothingEnabled = true;
    g.drawImage(art.canvas, cx, cy, cw, ch, v.x + ax * 10 * v.s - w / 2, v.y + ay * 10 * v.s - hgt / 2, w, hgt);
}
function paintDesign(g, v, d) {
  const n = Math.min(pos, P.cmds.length);
  if (mode === 'art') {
    if (grid) paintArt(g, v, S.ax, S.ay);
    for (const l of S.order) if (isItem(l) && isOn(l)) paintItem(g, v, itemOf(l), colorOf(l));
  } else if (mode === 'heat') Preview.heat(g, P.stats.cell, v);
  else {
    const o = { mode, jumps: $('showJump').checked, needle: $('showNeedle').checked }, key = [v.s, v.x, v.y, cv.width, cv.height, mode, o.jumps, o.needle].join();
    if (buf.key && buf.key !== key && buf.hold) { /* moving: reuse the last picture until the view settles */
      const b = buf.v, k = v.s / b.s; g.drawImage(buf.c, v.x - b.x * k, v.y - b.y * k, buf.c.width * k, buf.c.height * k);
    } else {
      const bg = buf.c.getContext('2d');
      if (buf.key !== key || n < buf.n) { buf.c.width = cv.width; buf.c.height = cv.height; buf.key = key; buf.v = v; buf.n = 0; }
      if (n > buf.n) { Preview.stitches(bg, P.cmds, buf.n, n, P.colorAt, v, { ...o, pieces: P.laid, thick: THREADS[S.thread].k }); buf.n = n; }
      g.drawImage(buf.c, 0, 0);
    }
    if (n < P.cmds.length && n > 0) { const c = P.cmds[n - 1], x = c.x * v.s + v.x, y = c.y * v.s + v.y; g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1.5 * d; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4 * d, y - 12 * d); g.lineTo(x - 4 * d, y - 40 * d); g.lineTo(x + 4 * d, y - 40 * d); g.lineTo(x + 4 * d, y - 12 * d); g.closePath(); g.fill(); g.stroke(); }
  }
  if (sel && sel.x !== undefined) {
    const s = shapeAt(sel.label, sel.x, sel.y);
    if (s) { const k = 10 / grid.ppm * v.s, x = v.x + S.ax * 10 * v.s - grid.W / 2 * k + s.x0 * k, y = v.y + S.ay * 10 * v.s - grid.H / 2 * k + s.y0 * k, p = 6 * d; g.lineWidth = 2 * d; for (const [c, q] of [['#fff', 0], ['#d93a22', 6 * d]]) { g.strokeStyle = c; g.setLineDash([6 * d, 6 * d]); g.lineDashOffset = q; g.strokeRect(x - p, y - p, (s.x1 - s.x0 + 1) * k + 2 * p, (s.y1 - s.y0 + 1) * k + 2 * p); } g.setLineDash([]); g.lineDashOffset = 0; }
  }
  $('scrub').value = n;
  $('count').textContent = `${(n ? P.nth[n - 1] : 0).toLocaleString()} of ${P.stats.stitches.toLocaleString()} stitches`;
  if (P.pieces.length) { const i = Math.max(0, P.steps.findLastIndex(q => q.at < Math.max(n, 1))); $('count').textContent += `. Step ${i + 1} of ${P.steps.length}: ${stepName(P.steps[i])}`; }
}

/* ---------- added layers on the canvas ---------- */
function paintItem(g, v, it, color, alpha = 1) {
  const z = v.s * 10; g.save(); g.globalAlpha = alpha; g.translate(v.x + it.x * z, v.y + it.y * z); g.rotate(it.rot * Math.PI / 180); g.scale(z, z);
  g.fillStyle = g.strokeStyle = color; Items.paint(g, it); g.restore();
}
/* what can be grabbed on the selected layer, in hoop mm: k 'c' corner, 't' turn, 'a' and 'b' line ends */
function grips(it, s) {
  const at = (k, x, y) => { const q = Items.turn(it, x, y); return { k, x: it.x + q[0], y: it.y + q[1] }; };
  if (it.kind === 'line') return [at('a', -it.w / 2, 0), at('b', it.w / 2, 0)];
  const b = Items.size(it), m = 6 / (s * 10) + (Items.isLine(it) ? it.thick / 2 : 0), w = b.w / 2 + m, h = b.h / 2 + m;
  return [at('c', -w, -h), at('c', w, -h), at('c', w, h), at('c', -w, h), at('t', 0, -h - 26 / (s * 10))];
}
function paintTools(g, v, d) {
  const z = v.s * 10, X = x => v.x + x * z, Y = y => v.y + y * z, live = act && act.now;
  if (act && act.kind === 'pic' && live && grid) { g.globalAlpha = 0.6; paintArt(g, v, live.ax, live.ay); g.globalAlpha = 1; return; }
  if (act && act.pts && act.kind === 'draw') { g.save(); g.strokeStyle = ink; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 2 * z; g.beginPath(); act.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.stroke(); g.restore(); return; }
  const it = live && live.kind ? live : sel && isItem(sel.label) && tool === 'select' && itemOf(sel.label); if (!it) return;
  if (live) paintItem(g, v, it, act.kind === 'draw' ? ink : colorOf(it.id), 0.75);
  if (act && act.kind === 'draw') return;
  const q = grips(it, view.s), c = q.filter(p => p.k !== 't'), t = q.find(p => p.k === 't');
  g.lineWidth = 2 * d;
  if (it.kind !== 'line') for (const [col, off] of [['#fff', 0], ['#d93a22', 6 * d]]) { g.strokeStyle = col; g.setLineDash([6 * d, 6 * d]); g.lineDashOffset = off; g.beginPath(); c.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p.x), Y(p.y))); g.closePath(); g.stroke(); }
  g.setLineDash([]); g.lineDashOffset = 0; g.strokeStyle = '#d93a22'; g.fillStyle = '#fff';
  if (t) { g.beginPath(); g.moveTo(X((c[0].x + c[1].x) / 2), Y((c[0].y + c[1].y) / 2)); g.lineTo(X(t.x), Y(t.y)); g.stroke(); }
  for (const p of q) { g.beginPath(); if (p.k === 'c') g.rect(X(p.x) - 5 * d, Y(p.y) - 5 * d, 10 * d, 10 * d); else g.arc(X(p.x), Y(p.y), 6.5 * d, 0, 7); g.fill(); g.stroke(); }
}
/* a ruler to hold a real one against */
function ruler(g, d, W, H) {
  const inch = S.unit === 'in', one = Real.pxPerMm() * (inch ? 25.4 : 1) * d, major = inch ? 1 : 10, n = Math.min(inch ? 4 : 100, Math.floor((W - 52) * d / one / major) * major), sub = inch ? 8 : 1; if (n < major) return;
  const x = 28 * d, h = 34 * d, y = (H - (W < 520 ? 156 : 72)) * d - h; g.fillStyle = '#fff'; g.strokeStyle = '#172022'; g.lineWidth = d; g.beginPath(); g.roundRect(x - 12 * d, y, n * one + 26 * d, h, 4 * d); g.fill();
  g.beginPath(); for (let i = 0; i <= n * sub; i++) { const u = Math.round(x + i / sub * one) + 0.5, big = i % (major * sub) === 0, mid = i % (inch ? 4 : 5) === 0; g.moveTo(u, y); g.lineTo(u, y + (big ? 14 : mid ? 10 : 6) * d); } g.stroke();
  g.fillStyle = '#172022'; g.font = `600 ${11 * d}px system-ui,sans-serif`; g.textBaseline = 'bottom'; g.textAlign = 'center';
  for (let i = 0; i <= n; i += major * (inch ? 1 : 2)) g.fillText(i || (inch ? 'in' : 'mm'), x + i * one, y + h - 3 * d);
}
function zoomState() {
  $('zfit').setAttribute('aria-pressed', view.fit); $('zreal').setAttribute('aria-pressed', view.real); $('realbar').hidden = !view.real; $('stage').classList.toggle('real', view.real);
  if (view.real) { const q = Real.now(), t = `Real size${q.how ? ', set for ' + q.how : q.known ? '' : ' is only a guess here'}`; if ($('realText').textContent !== t) $('realText').textContent = t; }
}

/* ---------- simulator ---------- */
function stop() { cancelAnimationFrame(playing); playing = 0; $('play').textContent = 'Play'; }
function play() {
  if (playing) return stop();
  if (!P || !P.cmds.length) return;
  if (mode === 'heat' || mode === 'art') setMode('real');
  if (pos >= P.cmds.length) pos = 0;
  $('play').textContent = 'Pause'; let t0 = performance.now(), acc = pos;
  const tick = t => { acc += (t - t0) / 60000 * +$('speed').value; t0 = t; pos = Math.min(P.cmds.length, Math.floor(acc)); draw(false, true); if (pos >= P.cmds.length) stop(); else playing = requestAnimationFrame(tick); };
  playing = requestAnimationFrame(tick);
}
function hopColor(dir) {
  if (!P) return; stop(); const n = Math.min(pos, P.cmds.length), at = [...new Set([...P.colorAt.map(c => c.at), ...P.steps.map(c => c.at)])].sort((a, b) => a - b).concat(P.cmds.length);
  pos = dir > 0 ? at.find(a => a > n) ?? P.cmds.length : at.filter(a => a < n).pop() ?? 0; draw();
}
function setMode(m) { mode = m; for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === m); $('key').hidden = m !== 'heat'; $('shows').hidden = m === 'heat'; draw(); }

/* ---------- panel ---------- */
const el = (t, a = {}, ...kids) => { const e = document.createElement(t); for (const k in a) k.startsWith('on') ? e[k] = a[k] : k in e && k !== 'list' ? e[k] = a[k] : e.setAttribute(k, a[k]); e.append(...kids); return e; };
const show = mm => S.unit === 'in' ? +(mm / 25.4).toFixed(2) : +mm.toFixed(1), unit = v => S.unit === 'in' ? v * 25.4 : v;
const size = mm => `${show(mm)} ${S.unit}`;
const shapeSet = () => sel.x === undefined ? null : S.shapes.find(q => { const a = shapeAt(q.label, q.x, q.y), b = shapeAt(sel.label, sel.x, sel.y); return a && b && a.id === b.id; });
function edit(k, v, tag) {
  const label = sel.label, live = sel;
  change(() => {
    if (live.x === undefined) { const q = S.layers[label] = S.layers[label] || {}; q.set = { ...q.set, [k]: v }; }
    else { let q = shapeSet(); if (!q) S.shapes.push(q = { ...live, set: {} }); q.set = { ...q.set, [k]: v }; }
  }, tag && tag + label + (live.x || ''));
}

/* ---------- presets ---------- */
/* One small sample (heart, letter, thin line), really sewn with every preset on the chosen fabric. */
let demo = null, pics = {}, picKey = '';
function demoGrid() {
  const c = document.createElement('canvas'); c.width = 440; c.height = 320; const g = c.getContext('2d'); /* sewn about 31 x 22 mm */
  g.fillStyle = '#fff'; g.fillRect(0, 0, 440, 320); g.lineJoin = g.lineCap = 'round';
  g.fillStyle = '#d8202a'; g.beginPath(); g.moveTo(118, 228); g.bezierCurveTo(-60, 110, 50, -40, 118, 50); g.bezierCurveTo(186, -40, 296, 110, 118, 228); g.fill();
  g.strokeStyle = '#1e5cc0'; g.lineWidth = 44; g.beginPath(); g.moveTo(262, 206); g.lineTo(336, 32); g.lineTo(410, 206); g.moveTo(292, 150); g.lineTo(380, 150); g.stroke();
  g.lineWidth = 15; g.beginPath(); g.moveTo(16, 280); g.bezierCurveTo(90, 220, 130, 340, 220, 280); g.bezierCurveTo(310, 220, 350, 340, 424, 280); g.stroke();
  const seg = Trace.segment(g.getImageData(0, 0, 440, 320).data, 440, 320, {}), grid = Trace.toGrid(seg, 440, 320, 31);
  return { seg, grid, sh: Trace.shapes(grid, 0.6) };
}
function demoPic(id) {
  demo = demo || demoGrid();
  const { seg, grid, sh } = demo, labels = [...new Set(sh.list.map(q => q.label))].filter(l => l !== seg.enclosed);
  const plan = Stitch.plan(grid, sh, labels.map(label => ({ label, color: String(label), set: { ...Stitch.preset(id, S.fabric, S.thread), angle: label % 2 ? 135 : 45 } })));
  const dark = Preview.rgb(S.fabcol).reduce((a, b) => a + b) < 330;
  const at = plan.layerAt.map(q => { const c = seg.colors[q.label], red = c[0] > c[2]; return { at: q.at, hex: red ? (dark ? '#f59ab5' : '#d8202a') : (dark ? '#f6ecd0' : '#1e5cc0') }; });
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d');
  g.fillStyle = g.createPattern(Preview.fabric(S.fabcol), 'repeat'); g.fillRect(0, 0, 640, 480);
  Preview.stitches(g, plan.cmds, 0, plan.cmds.length, at, { s: 1.85, x: 320, y: 240 }, { mode: 'real', thick: THREADS[S.thread].k });
  return { src: c.toDataURL('image/png'), n: plan.stats.stitches };
}
/* one picture at a time, so the page never stalls */
function drawPics() {
  const key = S.fabric + S.fabcol + S.thread; if (key === picKey) return;
  picKey = key; const got = {}, todo = Object.keys(PRESETS);
  const next = () => {
    if (key !== picKey) return;
    if (todo.length) { const id = todo.shift(); got[id] = demoPic(id); setTimeout(next, 10); return; }
    pics = got;
    for (const id in pics) { const b = $('ps-' + id), im = el('img', { src: pics[id].src, alt: '' }); b.firstChild.replaceWith(im); }
    presetInfo(); if (tipFor) showTip(tipFor);
  };
  setTimeout(next, 60);
}
function presetText(id) {
  const p = PRESETS[id], names = a => { const t = a.map(f => FABRICS[f].short).join(', '); return t[0].toUpperCase() + t.slice(1); }, out = [];
  if (pics[id]) out.push(el('img', { src: pics[id].src, alt: `Sample sewn with ${p.name}` }));
  out.push(el('h3', {}, p.name), el('p', {}, p.note), el('p', {}, el('b', {}, 'Good for: '), p.good), el('p', {}, el('b', {}, 'Best fabrics: '), names(p.on) + '.'));
  const bad = p.not.includes(S.fabric);
  if (p.not.length) out.push(el('p', { className: bad ? 'warn' : '' }, el('b', {}, bad ? 'Not ideal for your fabric: ' : 'Avoid on: '), `${names(p.not)}. ${p.why}`));
  if (pics[id] && id !== 'balanced') { const r = Math.round((pics[id].n / pics.balanced.n - 1) * 20) * 5; out.push(el('p', {}, el('b', {}, 'Stitches: '), r ? `about ${Math.abs(r)}% ${r > 0 ? 'more' : 'fewer'} than Balanced in this sample.` : 'about the same as Balanced in this sample.')); }
  return out;
}
function presetInfo() {
  $('presetInfo').className = 'info';
  $('presetInfo').replaceChildren(...presetText(S.preset), ...(edited() ? [el('p', {}, 'Some colours or shapes have their own settings. Press the preset again to clear them.')] : []));
}
function presetCards() {
  for (const id in PRESETS) $('ps-' + id).setAttribute('aria-pressed', id === S.preset);
  presetInfo(); drawPics();
}
/* a preset applies to the whole design: stitch edits go, colours and left-out shapes stay */
function usePreset(id) {
  if (id === S.preset && !edited()) return;
  change(() => {
    S.preset = id;
    for (const l in S.layers) S.layers[l] = { ...S.layers[l], set: {} };
    S.shapes = S.shapes.filter(q => q.set.off).map(q => ({ ...q, set: { off: true } }));
  });
}
let tipFor = '';
function hideTip() { if (!tipFor) return; $('ps-' + tipFor).removeAttribute('aria-describedby'); tipFor = ''; $('tip').hidden = true; }
function showTip(id) {
  hideTip(); tipFor = id; const t = $('tip'), b = $('ps-' + id), r = b.getBoundingClientRect(), side = $('presets').getBoundingClientRect().left;
  t.className = 'info'; t.replaceChildren(...presetText(id)); t.hidden = false; b.setAttribute('aria-describedby', 'tip');
  const w = t.offsetWidth, h = t.offsetHeight, fit = (v, max) => Math.max(8, Math.min(v, max - 8));
  if (side > w + 24) { t.style.left = side - w - 24 + 'px'; t.style.top = fit(r.top, innerHeight - h) + 'px'; } /* beside the panel */
  else if (r.bottom + 16 + h < innerHeight || r.top > h + 16) { t.style.left = fit(r.left + r.width / 2 - w / 2, innerWidth - w) + 'px'; t.style.top = (r.top > h + 16 ? r.top - h - 8 : r.bottom + 8) + 'px'; }
  else { t.style.left = fit(r.left > innerWidth - r.right ? r.left - w - 8 : r.right + 8, innerWidth - w) + 'px'; t.style.top = fit(r.top, innerHeight - h) + 'px'; } /* no room above or below: beside the card */
}
/* touch has no hover: there the same details stand under the cards for the chosen preset */
const presetCard = id => el('button', { id: 'ps-' + id, 'aria-pressed': false, onclick: () => usePreset(id),
  onpointerenter: e => { if (e.pointerType === 'mouse') showTip(id); }, onpointerleave: hideTip,
  onfocus: e => { if (e.target.matches(':focus-visible')) showTip(id); }, onblur: hideTip }, el('i'), PRESETS[id].name);

const LINE = { run: ['Running line', 'One thin line of stitches along your line.'], bean: ['Triple line', 'A bolder line, each stitch sewn three times.'], satin: ['Satin line', 'Glossy side-to-side stitches as wide as your line.'] };
const typeName = (t, l) => { const it = isItem(l) && itemOf(l); return it && Items.isLine(it) && LINE[t] ? LINE[t][0] : TYPES.find(q => q[0] === t)[1]; };
let homed = null;
function itemPanel() {
  const it = P && sel && isItem(sel.label) && itemOf(sel.label); $('item').hidden = !it;
  /* the stitch settings follow the layer's own box to the top while one is selected */
  const home = it ? 'item' : 'colours'; if (home !== homed) { homed = home; $(home).after($('edit')); }
  if (!it) return;
  const line = Items.isLine(it), text = it.kind === 'text', b = Items.size(it), put = (i, v) => { if (typing !== i && $(i).value !== String(v)) $(i).value = v; };
  $('itemName').textContent = itemName(it); $('textOpts').hidden = !text; $('lineOpts').hidden = it.kind !== 'line' && it.kind !== 'free'; $('closedRow').hidden = it.kind !== 'free'; $('thickRow').hidden = !line;
  $('iw').parentNode.hidden = text; $('ih').parentNode.hidden = text || it.kind === 'line'; $('isize').parentNode.hidden = !text; $('iwName').textContent = it.kind === 'line' ? 'Length' : 'Width';
  if (text) {
    fontCards(); put('itext', it.text); for (const f of Items.FONTS) $('f-' + f.id).setAttribute('aria-pressed', f.id === Items.fontOf(it).id);
    put('igap', it.gap); put('ilead', it.lead); put('icurve', it.curve); $('leadRow').hidden = !it.text.includes('\n');
    for (const a of $('ialign').children) a.setAttribute('aria-pressed', a.dataset.a === it.align); $('alignRow').hidden = !it.text.includes('\n');
    $('igapV').textContent = `${it.gap > 0 ? '+' : ''}${it.gap.toFixed(1)} mm`; $('ileadV').textContent = Math.round(it.lead * 100) + '%'; $('icurveV').textContent = it.curve ? `${Math.abs(it.curve)}° ${it.curve > 0 ? 'up' : 'down'}` : 'Straight';
    put('isize', show(it.size)); $('isizeNote').textContent = `The text is ${size(b.w)} wide and ${size(b.h)} high.${it.size < 5 ? ' Letters under 5 mm are hard to sew cleanly.' : ''}`;
  } else { put('iw', show(it.w)); put('ih', show(it.h || 0)); put('ithick', it.thick || 2); $('ithickV').textContent = (it.thick || 2).toFixed(1) + ' mm'; $('iclosed').checked = !!it.closed; }
  put('ix', show(it.x)); put('iy', show(it.y)); put('irot', Math.round(it.rot)); $('irotV').textContent = Math.round(it.rot) + '°';
  const c = colorOf(it.id); $('icol').value = c; for (const w of $('swatches').children) w.setAttribute('aria-pressed', w.dataset.c === c);
}
/* each font named in itself; loaded only once text is used */
function fontCards() {
  if ($('fonts').children.length) return; Items.loadSheet().catch(() => {});
  $('fonts').replaceChildren(...Items.FONTS.map(f => { const b = el('button', { id: 'f-' + f.id, onclick: () => { Items.retry(); setItem({ font: f.id }); } }, f.name); b.style.fontFamily = f.css; b.style.fontWeight = f.weight; return b; }));
}
function setItem(v, tag) { const l = sel.label; change(() => { S.items = S.items.map(q => q.id === l ? { ...q, ...v } : q); }, tag && tag + l); }
function addItem(v, color) {
  const id = 'a' + (Math.max(0, ...S.items.map(q => +q.id.slice(1))) + 1), it = { id, x: 0, y: 0, rot: 0, ...v };
  change(() => { S.items = [...S.items, it]; S.layers[id] = { color: color || ink }; if (S.order) S.order = [...S.order, id]; }); sel = { label: id }; setTool('select'); $('aside').scrollTop = 0; return id;
}
function dropItem() { const l = sel.label; change(() => { S.items = S.items.filter(q => q.id !== l); S.order = S.order.filter(q => q !== l); delete S.layers[l]; sel = null; }); }
function copyItem() {
  const { id, ...it } = itemOf(sel.label), own = S.layers[id]; addItem({ ...it, x: it.x + 5, y: it.y + 5 }, own.color); S.layers[sel.label] = { ...own, set: { ...own.set } };
}
function addText() {
  const h = hoop(), size = 12; addItem({ kind: 'text', text: 'Your text', font: 'figtree', size, gap: 0, lead: 1, align: 'center', curve: 0, y: grid ? h.h / 2 - size : 0 });
  rebuild(); $('itext').focus({ preventScroll: innerWidth > 860 }); $('itext').select();
}
const plain = (kind, w, h) => kind === 'line' ? { kind, w, thick: 2 } : { kind, w, h };

function panel() {
  presetCards(); itemPanel();
  $('fname').textContent = S.noArt ? 'No picture' : fileLabel;
  $('picSize').hidden = $('colourRow').hidden = !grid; $('noart').textContent = S.noArt ? 'Bring the picture back' : 'Remove the picture'; $('movepic').setAttribute('aria-pressed', tool === 'pic');
  $('fabric').value = S.fabric; $('thread').value = S.thread; $('threadNote').textContent = THREADS[S.thread].note; $('fabcol').value = S.fabcol; $('hoop').value = S.hoop; $('unit').value = S.unit; $('ncol').value = S.ncol; $('bg').value = S.bg;
  $('bg').disabled = !!(seg && seg.transparent); $('bg').title = $('bg').disabled ? 'This picture already has a transparent background' : '';
  syncSave();
  if (!P) { /* nothing to show: no design, or it failed */
    for (const i of ['layers', 'types', 'opts', 'facts', 'bands']) $(i).replaceChildren();
    $('scope').textContent = 'Stitch settings'; $('scopeNote').textContent = ''; $('count').textContent = ''; $('scrub').max = $('scrub').value = 0;
    $('applique').hidden = true; $('reset').disabled = true;
    for (const i of ['omit', 'whole', 'reset', 'prevs', 'nexts']) $(i).hidden = true;
    $('checks').replaceChildren(el('li', { className: 'bad' }, buildErr || 'Nothing to stitch.')); return;
  }
  const item = isItem(sel.label) && itemOf(sel.label), line = item && Items.isLine(item);
  $('reset').hidden = false; $('prevs').hidden = $('nexts').hidden = !grid || !!item;
  for (const i of ['width', 'height']) { $(i).step = S.unit === 'in' ? 0.05 : 1; $(i).min = S.unit === 'in' ? 0.05 : 1; }
  if (grid) for (const [i, v] of [['width', grid.widthMm], ['height', grid.heightMm], ['picx', S.ax], ['picy', S.ay]]) if (typing !== i) $(i).value = show(v);
  $('backing').textContent = `Use ${FABRICS[S.fabric].backing}.`;

  const keep = document.activeElement && document.activeElement.id;
  $('layers').replaceChildren(...S.order.map((l, i) => {
    const on = isOn(l), c = colorOf(l), nm = l === seg.enclosed && !(S.layers[l] || {}).color ? 'Enclosed background' : isItem(l) ? itemName(itemOf(l)) : threadName(c), set = settings(l);
    const move = d => change(() => { const o = S.order; [o[i], o[i + d]] = [o[i + d], o[i]]; });
    return el('li', { className: (sel.label === l ? 'on ' : '') + (on ? '' : 'off') },
      el('input', { type: 'color', id: 'c' + l, value: c, 'aria-label': isItem(l) ? `Thread colour of ${nm}` : `Thread colour ${i + 1}`, onchange: e => change(() => { S.layers[l] = { ...S.layers[l], color: e.target.value }; }) }),
      el('button', { className: 'pick', id: 'p' + l, 'aria-pressed': sel.label === l, onclick: () => { sel = { label: l }; setTool('select'); panel(); draw(); } }, nm, el('small', {}, on ? `${isItem(l) ? threadName(c) + ', ' : ''}${typeName(set.type, l)}, ${P.pieces.some(p => p.label === l) ? '3 steps, ' : ''}${(P.per[l] || 0).toLocaleString()} stitches` : 'Not stitched')),
      el('input', { type: 'checkbox', id: 'k' + l, checked: on, title: 'Stitch this colour', 'aria-label': `Stitch ${nm}`, onchange: e => change(() => { S.layers[l] = { ...S.layers[l], on: e.target.checked }; }) }),
      el('button', { className: 'mv', id: 'u' + l, disabled: !i, title: 'Sew earlier', 'aria-label': `Sew ${nm} earlier`, onclick: () => move(-1) }, '↑'),
      el('button', { className: 'mv', id: 'd' + l, disabled: i === S.order.length - 1, title: 'Sew later', 'aria-label': `Sew ${nm} later`, onclick: () => move(1) }, '↓'));
  }));

  const one = sel.x !== undefined && shapeAt(sel.label, sel.x, sel.y), q = one && shapeSet(), set = { ...settings(sel.label), ...(q ? q.set : {}) };
  const made = one && P.objects.find(o => o.id === one.id && o.label === one.label), nm = threadName(colorOf(sel.label)), t = TYPES.find(x => x[0] === set.type);
  $('scope').textContent = item ? `Stitches: ${itemName(item)}` : one ? `Stitches: one ${nm.toLowerCase()} shape` : `Stitches: all ${nm.toLowerCase()}`;
  $('scopeNote').textContent = (one || item ? '' : 'Click a shape in the preview to change just that one. ') + (line && LINE[set.type] ? LINE[set.type][1] : t[3]);
  $('types').replaceChildren(...TYPES.filter(q => !line || !/center|applique/.test(q[0])).map(([id, , svg]) => { const b = el('button', { id: 't-' + id, 'aria-pressed': set.type === id, onclick: () => edit('type', id) }); b.innerHTML = `<svg viewBox="0 0 44 28" aria-hidden="true">${svg}</svg>`; b.append(typeName(id, sel.label)); return b; }));
  const eff = made ? made.type : set.type, has = (...a) => set.type === 'auto' && !made || a.includes(eff), rows = [];
  const slide = (k, n, a, b, st, f) => rows.push(el('label', {}, el('span', { className: 'val' }, n, el('b', {}, f(set[k]))), el('input', { type: 'range', id: 'o-' + k, min: a, max: b, step: st, value: set[k], oninput: e => { e.target.previousSibling.lastChild.textContent = f(+e.target.value); sliding = true; edit(k, +e.target.value, k); }, onchange: () => { lastTag = ''; } })));
  const pick = (k, n, list) => { const s = el('select', { id: 'o-' + k, onchange: e => edit(k, isNaN(+e.target.value) ? e.target.value : +e.target.value) }, ...list.map(([v, x]) => el('option', { value: v }, x))); s.value = set[k]; rows.push(el('label', {}, n, s)); };
  if (!set.passes) set.passes = eff === 'run' ? 1 : 3;
  if (!line) slide('grow', item ? item.kind === 'text' ? 'Letter thickness' : 'Thicker or thinner' : 'Line thickness', -0.5, 1.5, 0.05, v => v ? `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(2)} mm per side` : 'As drawn');
  if (set.type === 'applique' && has('applique')) {
    pick('method', 'Fabric piece', [['trim', 'Trim in the hoop, after tacking'], ['precut', 'Cut first, using the pattern']]);
    pick('finish', 'Edge stitch', [['satin', 'Satin, covers the raw edge'], ['zigzag', 'Zigzag, open and light'], ['blanket', 'Blanket stitch, hand-sewn look'], ['raw', 'Raw edge, one bold line']]);
    pick('holes', 'Holes in the shape', [['auto', 'Automatic, covers outlined drawings'], ['fill', 'Cover them, one outer line only'], ['keep', 'Keep them open']]);
    if (set.finish !== 'raw') slide('awidth', 'Edge width', 2, 6, 0.1, v => v.toFixed(1) + ' mm');
    rows.push(el('label', {}, 'Fabric colour, for the preview', el('input', { type: 'color', id: 'o-fab', value: set.fab || (item ? colorOf(sel.label) : hex(seg.colors[sel.label])), onchange: e => edit('fab', e.target.value) })));
    if (set.finish === 'satin') { slide('spacing', 'Row spacing (lower is denser)', 0.2, 1.5, 0.02, v => v.toFixed(2) + ' mm'); slide('pull', 'Pull compensation', 0, 0.8, 0.05, v => v.toFixed(2) + ' mm'); pick('underlay', 'Underlay', [[0, 'None'], [1, 'Light'], [2, 'Medium'], [3, 'Heavy']]); }
  }
  if (has('run', 'bean', 'center', 'bean-center')) pick('passes', 'Line weight', [[1, 'Light, one pass'], [3, 'Bold, three passes'], [5, 'Extra bold, five passes']]);
  if (has('fill', 'border', 'satin', 'contour')) pick('cover', 'Coverage', [[1, 'Standard'], [2, 'Full, closer rows'], [3, 'Double, two layers']]);
  if (has('fill', 'satin')) pick('edge', 'Edges', [[1, 'Sharp, with an edge line'], [0, 'Soft, no edge line']]);
  if (has('fill', 'border')) pick('pattern', 'Fill pattern', [['tatami', 'Tatami (standard)'], ['brick', 'Brick'], ['twill', 'Twill diagonal'], ['chevron', 'Chevron'], ['smooth', 'Smooth, long stitches']]);
  if (has('fill', 'border')) slide('angle', 'Stitch angle', 0, 175, 5, v => v + '°');
  if (has('fill', 'border', 'satin', 'contour', 'outline')) slide('spacing', 'Row spacing (lower is denser)', 0.2, 1.5, 0.02, v => v.toFixed(2) + ' mm');
  if (has('fill', 'border', 'contour')) slide('length', 'Stitch length', 1.5, 6, 0.1, v => v.toFixed(1) + ' mm');
  if (has('border', 'outline')) slide('border', 'Edge width', 1, 6, 0.1, v => v.toFixed(1) + ' mm');
  if (has('fill', 'border', 'satin', 'outline')) slide('pull', 'Pull compensation', 0, 0.8, 0.05, v => v.toFixed(2) + ' mm');
  if (has('fill', 'border', 'satin', 'contour')) pick('underlay', 'Underlay', [[0, 'None'], [1, 'Light'], [2, 'Medium, with edge run'], [3, 'Heavy, for stretchy or fluffy fabric']]);
  /* keep a slider alive while it is being dragged */
  if (!(sliding && document.activeElement && document.activeElement.type === 'range' && $('opts').contains(document.activeElement))) $('opts').replaceChildren(...rows);
  sliding = false;
  $('omit').hidden = $('whole').hidden = !one; $('omit').textContent = set.off ? 'Stitch this shape' : 'Leave out this shape';
  $('reset').disabled = one ? !q : !Object.keys((S.layers[sel.label] || {}).set || {}).length;
  if (keep && $(keep) && document.activeElement !== $(keep)) { let k = $(keep); if (k.disabled && /^[ud]a?\d/.test(keep)) k = $((keep[0] === 'u' ? 'd' : 'u') + keep.slice(1)); k.focus({ preventScroll: true }); }

  const s = P.stats, h = hoop(), min = s.stitches / (h.spm * 0.7) + Math.max(0, s.colors - 1) * 1.5 + s.trims * 0.1 + (P.steps.length - s.colors) * 2;
  $('facts').replaceChildren(...[['Sewn size', `${show(s.width)} × ${show(s.height)} ${S.unit}`], ['Stitches', s.stitches.toLocaleString()], ['Time, about', min < 60 ? `${Math.max(1, Math.round(min))} min` : `${Math.floor(min / 60)} h ${Math.round(min % 60)} min`], ['Threads', s.colors], ['Trims', s.trims], ['Top thread', `${s.threadM.toFixed(1)} m`]].map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, String(b)))));
  const C = [], over = Math.max(-s.box[0], s.box[2]) > h.w * 5 || Math.max(-s.box[1], s.box[3]) > h.h * 5;
  const say = (bad, good, text) => C.push(bad ? [good === null ? 'tip' : 'bad', text] : good ? ['', good] : null);
  say(!s.stitches, '', 'Nothing is switched on to stitch.');
  say(over, `Fits the ${size(h.w)} × ${size(h.h)} hoop.`, `${S.items.length || S.ax || S.ay ? 'Reaches outside' : 'Larger than'} the ${size(h.w)} × ${size(h.h)} hoop. ${S.items.length || S.ax || S.ay ? 'Move or shrink the part that sticks out.' : 'Press Fit to hoop.'}`);
  say(s.dense > 16, 'Density is safe for the needle.', `Up to ${s.dense} needle holes in one square mm. Set Coverage to Standard, raise the row spacing or use lighter underlay; see the Density view.`);
  if (s.dense <= 16 && s.hot) say(true, null, `${s.hot} small ${s.hot === 1 ? 'spot is' : 'spots are'} dense (up to ${s.peak} needle holes in one square mm), usually where strokes meet. Shown red in the Density view.`);
  const thin = P.objects.filter(o => o.width < 0.8).length;
  say(thin, 'No details too thin to sew.', `${thin} ${thin === 1 ? 'detail is' : 'details are'} under 0.8 mm wide and may look rough. Make the design larger or remove them.`);
  if (fontMissing.size) say(true, '', `The ${[...fontMissing].join(' and ')} font could not be loaded, so a plain one is used. Check the internet connection and pick the font again.`);
  if (grid && Math.max(art.w, art.h) < 250) say(true, null, `This picture is only ${art.w} × ${art.h} pixels, so small details and lettering will look rough. Use a larger one if you have it.`);
  if (P.objects.length > 350) say(true, null, `${P.objects.length} separate shapes. This looks like a photo or shaded picture; try fewer colours.`);
  if (s.colors > 8) say(true, null, `${s.colors} threads means ${s.colors - 1} thread changes by hand on a single-needle machine.`);
  if (!P.pieces.length && S.order.includes(seg.enclosed) && !isOn(seg.enclosed)) say(true, null, 'Background colour inside the design is left as bare fabric. Tick "Enclosed background" to stitch it.');
  if (P.pieces.length) say(true, null, 'Appliqué needs the machine to stop at every colour change. Try it on scrap fabric first.');
  if (P.small) say(true, null, `${P.small} ${P.small === 1 ? 'shape is' : 'shapes are'} too small for fabric (under 6 mm) and will be stitched instead.`);
  for (const p of P.pieces) if (p.buried.length && !isItem(p.label)) { const under = [...new Set((isItem(p.label) ? [] : p.buried).map(id => threadName(colorOf(sh.list[id].label)).toLowerCase()))].join(' and '); say(true, '', `The ${threadName(colorOf(p.label)).toLowerCase()} fabric would cover the ${under} stitches. Move ${threadName(colorOf(p.label))} above ${under} in Thread colours.`); }
  $('applique').hidden = !P.pieces.length; $('steps').replaceChildren(...stepList().map(t => el('li', {}, t)));
  $('checks').replaceChildren(...C.filter(Boolean).map(([c, t2]) => el('li', { className: c }, t2)));

  const tot = P.cmds.length || 1; $('scrub').max = P.cmds.length;
  const cuts = new Map(P.colorAt.map(c => [c.at, { at: c.at, hex: c.hex }])); for (const q of P.steps) cuts.set(q.at, { at: q.at, hex: colorOf(q.label), stop: q.at > 0, name: stepName(q) });
  $('bands').replaceChildren(...[...cuts.values()].sort((a, b) => a.at - b.at).map((c, i, all) => { const b = el('div', { className: c.stop ? 'stop' : '', title: c.name || '' }); b.style.background = c.hex; b.style.width = ((i + 1 < all.length ? all[i + 1].at : tot) - c.at) / tot * 100 + '%'; return b; }));
  syncSave();
}

/* ---------- save ---------- */
/* what one block of the file is */
const stepName = q => threadName(colorOf(q.label)) + (q.kind === 'fabric' ? ', appliqué tack-down' : q.kind !== 'thread' ? ', appliqué border' : q.outline ? ', appliqué outline' : '');
/* the machine's stops in plain words */
function stepList() {
  return P.steps.map((q, i) => {
    const nm = threadName(colorOf(q.label)).toLowerCase(), mine = P.pieces.filter(p => p.label === q.label), pcs = `${q.n} fabric ${q.n === 1 ? 'piece' : 'pieces'}`;
    if (q.kind === 'thread') return `${q.outline ? 'Outline. ' : ''}${!i ? 'Start with' : q.same ? 'Machine stops. Keep the' : 'Machine stops. Change to'} ${nm} thread.${q.outline ? ' It sews an outline showing where the fabric goes.' : ''}`;
    if (q.kind === 'edge') return 'Border. Machine stops. Check that the fabric lies flat and covers the outline. Keep the same thread and sew the edge.';
    if (q.kind === 'trim') return 'Border. Machine stops. Take the hoop off but keep the fabric in it. Trim close to the stitches, within 1 mm. Put the hoop back, keep the same thread and sew the edge.';
    const cut = mine.filter(p => p.method === 'precut').length;
    return `Tack-down. Machine stops. Lay ${pcs} (${threadName(fabOf(mine[0])).toLowerCase()}) over the outline${cut === mine.length ? ', cut from the pattern, and hold with a little spray adhesive' : cut ? '. Pre-cut pieces go on the line, the others overlap it by 10 mm' : ', about 10 mm bigger all round'}. Continue to tack ${q.n === 1 ? 'it' : 'them'} down with the same thread.`;
  });
}
function cutPattern() {
  const seen = {}, pre = P.pieces.every(p => p.method === 'precut');
  return Pattern.pdf(P.pieces.map(p => { const nm = threadName(fabOf(p)); seen[nm] = (seen[nm] || 0) + 1; return { name: `${nm} ${seen[nm]}`, paths: p.paths }; }), title().replace(/\s+/g, ' '), pre ? 'Cut on the line.' : 'The line is where the fabric is stitched to. For trimming in the hoop, cut about 10 mm bigger all round.');
}
function threadList() {
  const h = hoop(), s = P.stats;
  return [`${title().replace(/\s+/g, ' ')}: thread order`, '', ...P.steps.map((q, i) => `${i + 1}. ${stepName(q).replace('appliqué', 'applique')} (${colorOf(q.label)})  ${q.sewn} stitches`), '',
    `Size: ${(s.width).toFixed(1)} x ${(s.height).toFixed(1)} mm`, `Hoop: ${h.name}`, `Preset: ${PRESETS[S.preset].name}${edited() ? ', with changes' : ''}`, `Fabric: ${FABRICS[S.fabric].name}. Use ${FABRICS[S.fabric].backing}.`, `Thread: ${THREADS[S.thread].name}. ${THREADS[S.thread].note}`, `Stitches: ${s.stitches}`, '',
    ...(P.pieces.length ? ['Applique steps:', ...stepList().map((t, i) => `${i + 1}. ${t}`), ''] : []),
    'DST files hold no colours, so the machine screen may show different ones.', 'Follow this list when it stops for a thread change.', ''].join('\r\n');
}
async function picture() {
  const s = P.stats, k = Math.min(1400 / Math.max(s.width, s.height, 1), 24) / 10, c = document.createElement('canvas'); c.width = s.width * 10 * k + 60; c.height = s.height * 10 * k + 60;
  const g = c.getContext('2d'); g.fillStyle = S.fabcol; g.fillRect(0, 0, c.width, c.height);
  Preview.stitches(g, P.cmds, 0, P.cmds.length, P.colorAt, { s: k, x: 30 - s.box[0] * k, y: 30 - s.box[1] * k }, { mode: 'real', pieces: P.laid, thick: THREADS[S.thread].k });
  return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer());
}
/* where files go: 'local' is a normal download; on claude.ai it is 'wait' until the page is told, then an object or 'none' */
let host = window.claude?.use ? 'wait' : 'local', saving = false;
function syncSave() {
  $('save').disabled = saving || host === 'wait' || host === 'none' || !P || !P.stats.stitches;
  $('save').textContent = host === 'local' ? 'Download DST' : saving ? 'Saving…' : host === 'wait' ? 'Preparing download…' : host === 'none' ? 'Saving not available here' : 'Download ZIP with DST';
  if (host === 'local' && P && P.pieces.length) $('save').textContent = 'Download ZIP with DST';
  $('pattern').disabled = $('save').disabled;
}
const give = (data, file) => { const a = el('a', { href: URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' })), download: file }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const title = () => S.noArt ? (S.items.find(q => q.kind === 'text')?.text || 'design') : name;
const fileBase = () => title().normalize('NFD').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'design';
async function savePattern() {
  if (saving) return; if (stale) rebuild();
  if (host === 'wait' || host === 'none' || !P || !P.pieces.length) return;
  const file = fileBase() + '-cutting-pattern.pdf'; if (host === 'local') return give(cutPattern(), file);
  saving = true; openErr = ''; busy(''); syncSave();
  try { await host.save({ filename: file, data: cutPattern() }); } catch (e) { if (e?.code !== 'declined') { openErr = 'The pattern could not be saved on its own here. It is also inside the ZIP.'; busy(''); } }
  saving = false; syncSave();
}
async function save() {
  if (saving) return;
  if (stale) rebuild(); /* a change made a moment ago must be in the file */
  if (host === 'wait' || host === 'none' || !P || !P.stats.stitches) return;
  const base = fileBase(), dst = DST.write(P.cmds, base);
  if (host === 'local' && !P.pieces.length) return give(dst, base + '.dst');
  saving = true; openErr = ''; busy(''); syncSave();
  try {
    const zip = DST.zip([{ name: base + '.dst', data: dst }, { name: base + '-threads.txt', data: threadList() }, { name: base + '-preview.png', data: await picture() }, ...(P.pieces.length ? [{ name: base + '-cutting-pattern.pdf', data: cutPattern() }] : [])]);
    if (host === 'local') give(zip, base + '-embroidery.zip'); else await host.save({ filename: base + '-embroidery.zip', data: zip });
  }
  catch (e) { if (e?.code !== 'declined') { openErr = 'The file could not be saved here. Open this page in a computer browser and try again.'; busy(''); } }
  saving = false; syncSave();
}

/* ---------- wiring ---------- */
for (const h of HOOPS) $('hoop').append(el('option', { value: h.id }, h.name));
for (const k in FABRICS) $('fabric').append(el('option', { value: k }, FABRICS[k].name));
for (const k of ['30', '40', '60']) $('thread').append(el('option', { value: k }, THREADS[k].name));
$('ncol').append(el('option', { value: 0 }, 'Automatic')); for (let i = 1; i <= 15; i++) $('ncol').append(el('option', { value: i }, i));
$('open').onclick = () => $('file').click();
$('file').onchange = e => { openFile(e.target.files[0]); e.target.value = ''; };
$('save').onclick = save; $('pattern').onclick = savePattern;
$('undo').onclick = () => step(past, future); $('redo').onclick = () => step(future, past);
$('hoop').onchange = e => { if (view.real) centre(); else view.fit = true; change(() => { S.hoop = e.target.value; }); };
$('presets').append(...Object.keys(PRESETS).map(presetCard));
for (const e of ['scroll', 'resize']) addEventListener(e, () => { if (tipFor) showTip(tipFor); }, true); /* follow the card */
addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
$('fabric').onchange = e => change(() => { S.fabric = e.target.value; });
$('thread').onchange = e => change(() => { S.thread = e.target.value; });
$('fabcol').onchange = e => change(() => { S.fabcol = e.target.value; });
$('unit').onchange = e => { S.unit = e.target.value; refresh(0); };
for (const i of ['width', 'height']) {
  $(i).oninput = () => { typing = i; };
  $(i).onchange = e => {
    typing = ''; if (!grid) return;
    const v = unit(+e.target.value), r = grid.heightMm / grid.widthMm, w = i === 'width' ? v : v / r;
    if (w >= 1 && w * r >= 1 && Math.max(w, w * r) >= 5 && Math.max(w, w * r) <= 400) change(() => { S.w = w; });
    else { openErr = `That would make the design ${size(w)} × ${size(w * r)}. The longer side can be ${size(5)} to ${size(400)}.`; busy(''); panel(); }
  };
}
$('fit').onclick = () => change(fitHoop);
const recolour = f => change(() => { f(); S.order = null; S.layers = itemLayers(); S.shapes = []; sel = null; });
$('ncol').onchange = e => recolour(() => { S.ncol = +e.target.value; });
$('bg').onchange = e => recolour(() => { S.bg = e.target.value; });
$('reset').onclick = () => change(() => { if (sel.x === undefined) S.layers[sel.label] = { ...S.layers[sel.label], set: {} }; else { const q = shapeSet(); S.shapes = S.shapes.filter(x => x !== q); } });
$('omit').onclick = () => { const q = shapeSet(); edit('off', !(q && q.set.off)); };
const nextShape = d => { /* the same choice a click makes, for keyboards */
  if (!P) return;
  if (!sh) return;
  const all = sh.list.filter(s => isOn(s.label)).sort((a, b) => S.order.indexOf(a.label) - S.order.indexOf(b.label) || a.id - b.id), now = sel.x !== undefined && shapeAt(sel.label, sel.x, sel.y);
  if (!all.length) return;
  const s = all[now ? (all.indexOf(now) + d + all.length) % all.length : d > 0 ? 0 : all.length - 1];
  sel = { label: s.label, x: (s.seed % grid.W + 0.5) / grid.W, y: (Math.floor(s.seed / grid.W) + 0.5) / grid.H }; panel(); draw();
};
$('prevs').onclick = () => nextShape(-1); $('nexts').onclick = () => nextShape(1);
$('whole').onclick = () => { sel = { label: sel.label }; panel(); draw(); };
$('modes').onclick = e => { if (e.target.dataset.mode) setMode(e.target.dataset.mode); };
for (const i of ['showHoop', 'showJump', 'showNeedle']) $(i).onchange = () => draw();
$('play').onclick = play; $('prevc').onclick = () => hopColor(-1); $('nextc').onclick = () => hopColor(1);
$('scrub').oninput = e => { stop(); if (mode === 'heat' || mode === 'art') setMode('real'); pos = +e.target.value; draw(); };

const zoomAt = (k, x, y) => { const s = Math.min(8, Math.max(0.04, view.s * k)), q = s / view.s; view.fit = view.real = false; view.x = x - (x - view.x) * q; view.y = y - (y - view.y) * q; view.s = s; draw(true); };
const pan = (x, y) => { view.fit = false; view.moved = true; view.x += x; view.y += y; draw(true); };
$('zin').onclick = () => zoomAt(1.5, cv.clientWidth / 2, cv.clientHeight / 2); $('zout').onclick = () => zoomAt(1 / 1.5, cv.clientWidth / 2, cv.clientHeight / 2);
$('zfit').onclick = () => { view.fit = true; view.real = false; draw(); };
$('zreal').onclick = () => { if (Real.now().known) setReal(); else calibrate(); };
/* at real size the wheel moves the hoop, so that the size cannot change by accident; a pinch still zooms */
cv.addEventListener('wheel', e => { e.preventDefault(); const u = e.deltaMode ? 30 : 1; if (view.real && !e.ctrlKey) return pan(-e.deltaX * u, -e.deltaY * u); const r = cv.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.0016)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

/* ---------- full screen ---------- */
function setBig(on) {
  $('stage').classList.toggle('big', on); $('big').textContent = on ? 'Close full screen' : 'Full screen';
  if (on) $('stage').requestFullscreen?.().catch(() => {}); /* refused: it still fills the page */
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
$('big').onclick = () => setBig(!$('stage').classList.contains('big'));
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) setBig(false); });

/* ---------- real size: setting the screen ---------- */
let cal = 0, calHow = '';
function calShow(from) {
  const side = Math.min(innerWidth - 90, 640), tall = 85.6 * cal > side; $('card').style.width = (tall ? 53.98 : 85.6) * cal + 'px'; $('card').style.height = (tall ? 85.6 : 53.98) * cal + 'px'; $('card').style.borderRadius = 3.18 * cal + 'px';
  if (from !== 'inch') $('calInch').value = (Real.ofInches(1) / cal).toFixed(1); if (from !== 'range') $('calRange').value = cal;
}
function calibrate() { cal = Real.pxPerMm(); calHow = Real.now().how; calShow(); $('cal').showModal(); }
$('check').onclick = calibrate;
$('calInch').oninput = e => { const v = +e.target.value; if (v >= 4 && v <= 120) { cal = Real.ofInches(v); calHow = `a ${v}-inch screen`; calShow('inch'); } };
$('calRange').oninput = e => { cal = +e.target.value; calHow = 'this screen with a card'; calShow('range'); };
for (const [i, k] of [['calLess', -0.02], ['calMore', 0.02]]) $(i).onclick = () => { cal = Math.max(1.5, cal + k); calHow = 'this screen with a card'; calShow(); };
$('calDone').onclick = () => { Real.set(cal, calHow); $('cal').close(); setReal(); };
$('calCancel').onclick = () => $('cal').close();

/* ---------- tools ---------- */
let tool = 'select', act = null; /* act: what the pointer is doing; act.now: the layer as it would become */
const HINT = { free: 'Draw on the hoop with the mouse, a pen or a finger.', line: 'Drag on the hoop from one end of the line to the other.', pic: 'Drag the picture to its new place.' };
function setTool(t) {
  tool = t; act = null; for (const b of $('tools').querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === t); $('movepic').setAttribute('aria-pressed', t === 'pic');
  $('hint').textContent = t === 'select' ? '' : HINT[t] || 'Drag on the hoop to draw it, or click once.'; cv.className = t === 'select' ? '' : t === 'pic' ? 'move' : 'cross'; draw();
}
$('tools').onclick = e => {
  const b = e.target.closest('button'), t = b && b.dataset.tool; if (!t) return;
  if (!e.detail && t !== 'select' && t !== 'free') return addItem(plain(t, 30, 30)); /* from the keyboard: straight to the middle */
  setTool(t === tool ? 'select' : t);
};
$('addText').onclick = addText;
$('movepic').onclick = () => { setTool(tool === 'pic' ? 'select' : 'pic'); if (tool === 'pic' && innerWidth <= 860) cv.scrollIntoView({ block: 'center' }); };
$('noart').onclick = () => { setTool('select'); change(() => { S.noArt = !S.noArt; sel = null; }); };
$('swatches').append(...NAMES.map(([n, c]) => { const b = el('button', { title: n, 'aria-label': n, onclick: () => recolourItem(c) }); b.dataset.c = c; b.style.background = c; return b; }));
const recolourItem = c => { ink = c; const l = sel.label; change(() => { S.layers[l] = { ...S.layers[l], color: c }; }); };
$('icol').onchange = e => recolourItem(e.target.value);
$('itext').oninput = e => setItem({ text: e.target.value.slice(0, 300) }, 'text');
for (const [i, k] of [['igap', 'gap'], ['ilead', 'lead'], ['icurve', 'curve'], ['irot', 'rot'], ['ithick', 'thick']]) { $(i).oninput = e => { let v = +e.target.value; if (k === 'curve' && Math.abs(v) < 10) v = 0; setItem({ [k]: v }, k); }; $(i).onchange = () => { lastTag = ''; }; }
$('ialign').onclick = e => { if (e.target.dataset.a) setItem({ align: e.target.dataset.a }); };
$('iclosed').onchange = e => setItem({ closed: e.target.checked });
for (const [i, k, lo, hi] of [['isize', 'size', 3, 150], ['iw', 'w', 2, 400], ['ih', 'h', 2, 400], ['ix', 'x', -250, 250], ['iy', 'y', -250, 250]]) {
  $(i).oninput = () => { typing = i; }; $(i).onblur = () => { if (typing === i) { typing = ''; panel(); } };
  $(i).onchange = e => { typing = ''; const v = unit(+e.target.value); if (e.target.value === '' || !(v >= lo - 0.01 && v <= hi + 0.01)) { openErr = `Enter a value from ${size(lo)} to ${size(hi)}.`; busy(''); panel(); } else setItem({ [k]: v }); };
}
for (const [i, k] of [['picx', 'ax'], ['picy', 'ay']]) { $(i).oninput = () => { typing = i; }; $(i).onchange = e => { typing = ''; const v = unit(+e.target.value); if (Math.abs(v) <= 250) change(() => { S[k] = Math.round(v * 10) / 10; }); else panel(); }; }
$('idel').onclick = dropItem; $('icopy').onclick = copyItem; $('imid').onclick = () => setItem({ x: 0, y: 0 });
$('idone').onclick = () => { sel = { label: S.order.find(l => !isItem(l)) ?? sel.label }; panel(); draw(); };

/* ---------- pointer ---------- */
const touch = new Map(); let moved = 0;
const mmAt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.s / 10, (e.clientY - r.top - view.y) / view.s / 10]; };
const tenth = v => Math.round(v * 10) / 10, bound = (v, a, b) => Math.min(b, Math.max(a, v));
function begin(e) {
  const [x, y] = mmAt(e), at = { from: [x, y], now: null }, px = n => n / (view.s * 10);
  if (tool === 'pic') return { ...at, kind: 'pic', ax: S.ax, ay: S.ay };
  if (tool !== 'select') return { ...at, kind: 'draw', pts: tool === 'free' ? [[x, y]] : null };
  const it = sel && isItem(sel.label) && itemOf(sel.label), reach = px(e.pointerType === 'mouse' ? 10 : 20);
  if (it && P) { const g = grips(it, view.s).map(q => ({ ...q, d: Math.hypot(q.x - x, q.y - y) })).sort((a, b) => a.d - b.d)[0]; if (g.d <= reach) return { ...at, kind: 'grip', grip: g.k, it }; }
  const over = P && [...S.order].reverse().find(l => isItem(l) && isOn(l) && Items.hit(itemOf(l), x, y, px(e.pointerType === 'mouse' ? 4 : 10)));
  return over ? { ...at, kind: 'move', it: itemOf(over) } : null;
}
function drag(a, e) {
  const [x, y] = mmAt(e), [fx, fy] = a.from, snap = v => Math.abs(v) < 5 / (view.s * 10) ? 0 : tenth(v), { it } = a;
  if (a.kind === 'pic') a.now = { ax: snap(a.ax + x - fx), ay: snap(a.ay + y - fy) };
  else if (a.pts) a.pts.push([x, y]);
  else if (a.kind === 'draw' && tool === 'line') a.now = lineTo(fx, fy, x, y, e.shiftKey, { kind: 'line', thick: 2 });
  else if (a.kind === 'draw') { let w = Math.abs(x - fx), h = Math.abs(y - fy); if (e.shiftKey) w = h = Math.max(w, h); w = bound(w, 2, 400); h = bound(h, 2, 400); a.now = { ...plain(tool, tenth(w), tenth(h)), rot: 0, x: tenth(fx + (x < fx ? -w : w) / 2), y: tenth(fy + (y < fy ? -h : h) / 2) }; }
  else if (a.kind === 'move') a.now = { ...it, x: snap(it.x + x - fx), y: snap(it.y + y - fy) };
  else if (a.grip === 't') { let r = Math.atan2(x - it.x, it.y - y) * 180 / Math.PI; const n = Math.round(r / 45) * 45; if (Math.abs(r - n) < 3) r = n; r = Math.round(r); a.now = { ...it, rot: r <= -180 ? r + 360 : r }; }
  else if (a.grip === 'c') {
    const k = Math.hypot(x - it.x, y - it.y) / (Math.hypot(fx - it.x, fy - it.y) || 1);
    if (it.kind === 'text') { const n = tenth(bound(it.size * k, 3, 150)); a.now = { ...it, size: n, gap: tenth(it.gap * n / it.size) }; }
    else { const q = bound(k, 2 / Math.max(it.w, it.h), 400 / Math.max(it.w, it.h)); a.now = { ...it, w: tenth(it.w * q), h: tenth(it.h * q) }; }
  } else { const o = grips(it, view.s).find(q => q.k !== a.grip); a.now = a.grip === 'b' ? lineTo(o.x, o.y, x, y, e.shiftKey, it) : lineTo(x, y, o.x, o.y, e.shiftKey, it); }
}
function lineTo(x0, y0, x1, y1, straight, it) {
  let w = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); if (straight) a = Math.round(a / (Math.PI / 4)) * Math.PI / 4;
  w = bound(w, 2, 400); return { ...it, w, rot: a * 180 / Math.PI, x: x0 + Math.cos(a) * w / 2, y: y0 + Math.sin(a) * w / 2 };
}
function finish(a) {
  if (a.kind === 'pic') { if (a.now) change(() => { S.ax = a.now.ax; S.ay = a.now.ay; }); return; }
  if (a.kind === 'draw') {
    if (a.pts) { const q = Items.fromPoints(a.pts); if (q) addItem({ kind: 'free', thick: 2, closed: false, ...q }); else draw(); return; }
    const { kind, ...v } = moved > 5 && a.now || { ...plain(tool, 30, 30), x: tenth(a.from[0]), y: tenth(a.from[1]) }; addItem({ kind, ...v }); return;
  }
  sel = { label: a.it.id }; if (moved > 5 && a.now) setItem(a.now); else { panel(); draw(); }
}
cv.onpointerdown = e => {
  if (e.button > 0) return; cv.setPointerCapture(e.pointerId);
  if (!touch.size) { moved = 0; act = begin(e); } else act = null; /* a second finger always zooms */
  touch.set(e.pointerId, [e.clientX, e.clientY]);
};
cv.onpointermove = e => {
  const a = touch.get(e.pointerId);
  if (!a) { if (tool === 'select' && e.pointerType === 'mouse') { const q = begin(e); cv.style.cursor = !q ? '' : q.kind === 'move' ? 'move' : q.grip === 'c' ? 'nwse-resize' : 'crosshair'; } else cv.style.cursor = ''; return; }
  const b = [e.clientX, e.clientY], o = [...touch].find(([i]) => i !== e.pointerId); moved += Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (act && (moved > 5 || act.pts)) { drag(act, e); draw(); }
  else if (moved > 5 && !act) { const r = cv.getBoundingClientRect();
    if (o) { const c = o[1], k = Math.hypot(b[0] - c[0], b[1] - c[1]) / (Math.hypot(a[0] - c[0], a[1] - c[1]) || 1); zoomAt(k, (b[0] + c[0]) / 2 - r.left, (b[1] + c[1]) / 2 - r.top); }
    else pan(b[0] - a[0], b[1] - a[1]); }
  touch.set(e.pointerId, b);
};
cv.onpointercancel = e => { touch.delete(e.pointerId); act = null; draw(); };
cv.onpointerup = e => {
  if (!touch.delete(e.pointerId)) return; const a = act; act = null; if (a) return finish(a);
  if (moved > 5 || !P || !sel) return;
  const [mx, my] = mmAt(e), x = grid && (mx - S.ax) / grid.widthMm + 0.5, y = grid && (my - S.ay) / grid.heightMm + 0.5;
  const s = grid && x >= 0 && y >= 0 && x < 1 && y < 1 && shapeAt(null, x, y);
  sel = s ? { label: s.label, x, y } : { label: isItem(sel.label) ? S.order.find(l => !isItem(l)) ?? sel.label : sel.label }; panel(); draw();
};
cv.onkeydown = e => {
  const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], it = P && sel && isItem(sel.label) && itemOf(sel.label);
  if (m) { e.preventDefault(); const k = e.shiftKey ? 5 : 1; if (it) setItem({ x: tenth(it.x + m[0] * k), y: tenth(it.y + m[1] * k) }, 'nudge'); else pan(-40 * m[0], -40 * m[1]); }
  else if (e.key === '+' || e.key === '=') $('zin').click(); else if (e.key === '-') $('zout').click(); else if (e.key === ' ') { e.preventDefault(); play(); }
};
addEventListener('keydown', e => {
  const typingIn = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName), it = P && sel && isItem(sel.label) && itemOf(sel.label); if ($('cal').open) return;
  if (e.key === 'Escape') { if (tool !== 'select') setTool('select'); else if ($('stage').classList.contains('big')) setBig(false); }
  else if (it && !typingIn && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); dropItem(); }
  else if (it && !typingIn && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); copyItem(); }
});
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? step(future, past) : step(past, future); } });
let over = 0;
addEventListener('dragenter', e => { e.preventDefault(); over++; $('drop').hidden = false; });
addEventListener('dragleave', () => { if (--over <= 0) { over = 0; $('drop').hidden = true; } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); over = 0; $('drop').hidden = true; openFile(e.dataTransfer.files[0]); });
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])][0]; if (f) openFile(f); });
const sized = new ResizeObserver(() => { if (view.real && !view.moved) centre(); draw(); }); sized.observe(cv);

/* the font is a nicety: never let a slow network hold the app up */
document.head.append(el('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;800&display=swap' }));

/* ---------- start ---------- */
async function start(saved) {
  try {
    if (saved && saved.art) { const i = await load(saved.art); if (opening) return; setArt(i, i.naturalWidth, i.naturalHeight, saved.fileLabel); name = saved.name; S = { ...S, ...saved.S }; }
    else throw null;
  } catch { /* first visit, or a saved picture that no longer opens */
    const [i, w, h] = await loadSvg(SAMPLE); if (opening) return;
    setArt(i, w, h, 'Sample design: strawberry'); name = 'strawberry'; fitHoop();
  }
  refresh(0);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S, name, fileLabel, art: art && art.canvas.toDataURL('image/png') }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
if (window.claude?.use) {
  window.claude.use('downloads').then(d => { host = d || 'none'; }, () => { host = 'none'; }).then(syncSave);
}
}
