const test = require('node:test'), assert = require('node:assert');
const { S, D, picture, convert, coverage } = require('./helpers.js');
const W = [255, 255, 255], R = [210, 30, 40], B = [20, 70, 170], K = [0, 0, 0];
const badge = picture(400, 400, (x, y) => {
  const r = Math.hypot(x - 200, y - 200);
  if (r > 180) return W; if (r > 120) return R;
  if (Math.abs(y - 200) < 12 && Math.abs(x - 200) < 80) return K;
  return B;
});

test('DST records survive a round trip for every legal move', () => {
  for (let v = -121; v <= 121; v++) {
    const [a] = D.read(D.write([{ x: v, y: -v, c: D.ST }], 't')); assert.deepEqual([a.x, a.y, a.c], [v, -v, D.ST]);
  }
});
test('long moves are split into legal records and land in the right place', () => {
  const out = D.read(D.write([{ x: 1000, y: -633, c: D.JUMP }, { x: 1010, y: -633, c: D.ST }], 't')).filter(c => c.c !== 'end');
  assert.deepEqual([out.at(-1).x, out.at(-1).y], [1010, -633]);
});
test('header is 512 bytes with matching stitch and colour counts', () => {
  const { plan } = convert(badge, 400, 400, 60), f = D.write(plan.cmds, 'badge'), head = Buffer.from(f.slice(0, 512)).toString('latin1');
  assert.match(head, /^LA:badge {11}\rST: *\d+\rCO: *2\r/);
  assert.equal(+head.match(/ST: *(\d+)/)[1], (f.length - 512) / 3);
  assert.deepEqual([...f.slice(-3)], [0, 0, 0xF3]);
});
test('blended edges do not become extra threads', () => assert.equal(convert(badge, 400, 400, 60).labels.length, 3));
test('size is close to what was asked for', () => { const s = convert(badge, 400, 400, 60).plan.stats; assert.ok(Math.abs(s.width - 60) < 1.2 && Math.abs(s.height - 60) < 1.2, `${s.width} x ${s.height}`); });

for (const type of ['auto', 'fill', 'satin', 'contour', 'border', 'outline', 'run', 'bean', 'center'])
  test(`${type}: legal stitch lengths, stays on the shape${/auto|fill|satin|contour|border/.test(type) ? ', no bare patches' : ''}`, () => {
    const c = convert(badge, 400, 400, 60, { type });
    assert.ok(c.plan.stats.stitches > 50); assert.ok(c.plan.stats.longest <= 7.2, 'longest ' + c.plan.stats.longest);
    for (const o of c.plan.objects) {
      const q = coverage(c, o); assert.ok(q.outside < 0.05, `outside ${q.outside}`);
      if (/auto|fill|satin|contour|border/.test(type)) assert.ok(q.bare < 0.04, `${o.type} ${o.label} bare ${q.bare}`);
    }
  });
test('every fill angle and pattern covers the shape', () => {
  for (const pattern in S.PATTERNS) for (const angle of [0, 30, 90, 135]) { const c = convert(badge, 400, 400, 60, { type: 'fill', pattern, angle }); for (const o of c.plan.objects) assert.ok(coverage(c, o).bare < 0.02, pattern + angle); }
});
test('denser spacing gives more stitches', () => assert.ok(convert(badge, 400, 400, 60, { spacing: 0.3 }).plan.stats.stitches > convert(badge, 400, 400, 60, { spacing: 0.5 }).plan.stats.stitches));
test('neighbours with the same thread sew without a colour stop', () => {
  const c = convert(badge, 400, 400, 60), p = S.plan(c.grid, c.sh, c.labels.map(label => ({ label, set: S.DEFAULTS, color: '#111111' })));
  assert.equal(p.stats.colors, 1);
});
test('blank and transparent pictures do not crash', () => {
  assert.throws(() => convert(picture(50, 50, () => [0, 0, 0, 0]), 50, 50, 40)); /* toGrid gives null: the app shows a message */
  assert.ok(convert(picture(120, 120, (x, y) => Math.hypot(x - 60, y - 60) < 40 ? [...R, 255] : [0, 0, 0, 0]), 120, 120, 40).plan.stats.stitches > 100);
});
test('zip holds the files with correct checksums', () => {
  const z = Buffer.from(D.zip([{ name: 'a.txt', data: '123456789' }])); assert.equal(z.readUInt32LE(14), 0xCBF43926); assert.equal(z.subarray(35, 44).toString(), '123456789');
});
test('dense rows never lose an end point, which would leave a wedge-shaped gap', () => {
  const dots = picture(300, 300, (x, y) => [[70, 80], [200, 70], [90, 210], [220, 210]].some(([a, b]) => Math.hypot(x - a, (y - b) * 0.7) < 22) ? K : W);
  for (const angle of [45, 60, 135, 150]) {
    const spacing = 0.3, c = convert(dots, 300, 300, 40, { angle, spacing });
    for (const o of c.plan.objects) assert.ok(coverage(c, o, 0.3).bare < 0.001, `${angle} ${spacing} ${coverage(c, o, 0.3).bare}`);
  }
});

test('line thickness widens and thins a stroke by the amount asked', () => {
  const bar = picture(400, 200, (x, y) => x > 40 && x < 360 && y > 80 && y < 120 ? K : W); /* 40 x 5 mm */
  const high = grow => convert(bar, 400, 200, 40, { grow, pull: 0 }).plan.stats.height;
  assert.ok(Math.abs(high(0.5) - high(0) - 1) < 0.35, `${high(0)} ${high(0.5)}`);
  assert.ok(Math.abs(high(0) - high(-0.5) - 1) < 0.35, `${high(0)} ${high(-0.5)}`);
  assert.ok(convert(bar, 400, 200, 8, { grow: -0.5 }).plan.stats.stitches > 5, 'thin strokes must not vanish');
});
test('double coverage adds a second layer under the first', () => {
  for (const type of ['fill', 'satin', 'contour']) {
    const n = cover => convert(badge, 400, 400, 60, { type, cover }).plan.stats.stitches;
    assert.ok(n(3) > n(1) * 1.3, type); assert.ok(n(2) > n(1) * 1.05, type);
  }
});
test('satin keeps its spacing on the outside of a bend', () => {
  const ring = picture(300, 300, (x, y) => { const r = Math.hypot(x - 150, y - 150); return r > 70 && r < 140 ? K : W; }); /* a tight 10 mm ring */
  const c = convert(ring, 300, 300, 10, { type: 'satin', pull: 0, edge: 0 }), pts = c.plan.cmds.filter(q => q.c === D.ST && Math.hypot(q.x, q.y) > 47).map(q => Math.atan2(q.y, q.x)).sort((a, b) => a - b);
  const gaps = pts.slice(1).map((v, i) => (v - pts[i]) * 5).filter(v => v > 0.05).sort((a, b) => a - b), mid = gaps[gaps.length >> 1];
  assert.ok(mid < 0.42, `typical outer gap ${mid.toFixed(2)} mm`);
});

test('every preset sews legally on every fabric, and speed and quality differ as named', () => {
  const n = {};
  for (const id in S.PRESETS) for (const fabric of ['woven', 'towel']) {
    const c = convert(badge, 400, 400, 60, S.preset(id, fabric)), s = c.plan.stats;
    assert.ok(s.stitches > 50 && s.longest <= 7.2, `${id} ${fabric}`);
    if (!/sketch|soft|fast/.test(id)) for (const o of c.plan.objects) assert.ok(coverage(c, o).bare < 0.03, `${id} ${fabric} ${coverage(c, o).bare}`);
    n[id + fabric] = s.stitches;
  }
  for (const f of ['woven', 'towel']) assert.ok(n['sketch' + f] < n['fast' + f] && n['fast' + f] < n['balanced' + f] && n['balanced' + f] < n['quality' + f] && n['quality' + f] < n['cover' + f] * 1.2, JSON.stringify(n));
});

/* ---------- reading the artwork ---------- */
const area = (c, l) => c.sh.list.filter(s => s.label === l).reduce((a, s) => a + s.n, 0) / c.grid.lab.filter(v => v !== 255).length;
const label = (c, rgb) => c.seg.colors.findIndex(q => Math.hypot(...q.map((v, i) => v - rgb[i])) < 30);
const used = c => new Set(c.sh.list.map(s => s.label)).size;
const Y = [250, 200, 20];
const logo = n => picture(n, n, (x, y) => { const r = Math.hypot(x - n / 2, y - n / 2) / n; return r > 0.4 ? W : r > 0.24 ? R : Math.abs(y / n - 0.5) < 0.05 && Math.abs(x / n - 0.5) < 0.17 ? B : Y; });

test('small logos keep exactly their own colours', () => {
  for (const n of [48, 100, 200, 400]) { const c = convert(logo(n), n, n, 60); assert.equal(used(c), 3, `${n} px: ${used(c)} colours`); for (const q of [R, Y, B]) assert.ok(label(c, q) >= 0, `${n} px lost ${q}`); }
});
test('JPEG-like noise adds no threads', () => {
  const n = 300, px = logo(n); let s = 7;
  for (let i = 0; i < px.length; i++) if (i % 4 < 3) { s = s * 16807 % 2147483647; px[i] += s % 9 - 4; }
  assert.equal(used(convert(px, n, n, 60)), 3);
});
test('a small dot in its own colour is kept', () => {
  const c = convert(picture(600, 600, (x, y) => Math.hypot(x - 360, y - 240) < 8 ? R : Math.hypot(x - 300, y - 300) < 250 ? B : W), 600, 600, 100);
  assert.ok(label(c, R) >= 0 && area(c, label(c, R)) > 0.0005);
});
test('pale thin lettering on white is kept in its own colour', () => {
  const G = [190, 190, 190], c = convert(picture(600, 400, (x, y) => y < 250 ? (x > 100 && x < 500 && y > 40 ? B : W) : y > 280 && y < 330 && x > 100 && x < 500 && x % 25 < 4 ? G : W), 600, 400, 100);
  assert.equal(c.sh.list.filter(s => s.label === label(c, G)).length, 16);
});
test('a stray pixel does not change the size', () => {
  const f = (x, y) => x > 200 && x < 300 && y > 220 && y < 270 ? R : W, a = picture(500, 500, f), b = a.slice(); b.set([60, 60, 60], (5 * 500 + 5) * 4);
  const p = convert(a, 500, 500, 80), q = convert(b, 500, 500, 80);
  assert.deepEqual([p.grid.W, p.grid.H], [q.grid.W, q.grid.H]); assert.ok(Math.abs(p.grid.W / p.grid.H - 2) < 0.05);
});
test('white inside the design is told apart from the background, or kept on request', () => {
  const px = picture(300, 300, (x, y) => { const r = Math.hypot(x - 150, y - 150); return r < 40 || r > 120 ? W : B; });
  const c = convert(px, 300, 300, 50); assert.equal(c.labels.length, 1); assert.equal(used(c), 2); assert.equal(c.seg.enclosed, label(c, W));
  assert.equal(convert(px, 300, 300, 50, {}, { background: 'keep' }).labels.length, 2);
});
test('a chosen number of colours is respected and never eats into the background', () => {
  const c = convert(logo(300), 300, 300, 60, {}, { colors: 2 }); assert.equal(c.labels.length, 2); assert.ok(c.grid.lab[0] === 255);
});
test('an icon with see-through rounded corners keeps its main colour', () => {
  const c = convert(picture(300, 300, (x, y) => { const u = Math.max(0, Math.abs(x - 150) - 110), v = Math.max(0, Math.abs(y - 150) - 110); return Math.hypot(u, v) > 40 ? [0, 0, 0, 0] : Math.hypot(x - 150, y - 150) < 60 ? [...Y, 255] : [...B, 255]; }), 300, 300, 60);
  assert.equal(c.labels.length, 2); assert.ok(area(c, label(c, B)) > 0.6);
});
test('one-pixel line art still gives a design', () => assert.ok(convert(picture(500, 500, (x, y) => Math.abs(Math.hypot(x - 250, y - 250) - 200) < 0.6 ? K : W), 500, 500, 100).plan.stats.stitches > 100));

/* ---------- sewing faults found in review ---------- */
function sewn(w, h, f, set) { /* f in mm */
  const g = { ppm: 10, W: w * 10, H: h * 10, widthMm: w, heightMm: h, lab: new Uint8Array(w * h * 100).fill(255) };
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (f((x + 0.5) / 10, (y + 0.5) / 10)) g.lab[y * g.W + x] = 0;
  const sh = require('../js/trace.js').shapes(g, 0.6), t = Date.now(), plan = S.plan(g, sh, [{ label: 0, set: { ...S.DEFAULTS, ...set } }]);
  return { grid: g, sh, plan, ms: Date.now() - t };
}
const cross = (x, y) => Math.abs(x - y) < 3 || Math.abs(x + y - 40) < 3;
test('a block crossed by a bar has no bare ends', () => {
  for (const type of ['auto', 'satin']) { const c = sewn(40, 14, (x, y) => Math.abs(y - 7) < 0.8 || (Math.abs(x - 20) < 2.2 && Math.abs(y - 7) < 5), { type }); assert.ok(coverage(c, c.plan.objects[0]).bare < 0.02, type); }
});
test('fill never sews across a notch or slit', () => {
  const longest = (c, f) => { let worst = 0, { cmds } = c.plan;
    for (let i = 1; i < cmds.length; i++) { const a = cmds[i - 1], b = cmds[i]; if (b.c !== D.ST) continue; const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)); let run = 0;
      for (let k = 0; k <= n; k++) { const x = (a.x + (b.x - a.x) * k / n) / 10 + c.grid.widthMm / 2, y = (a.y + (b.y - a.y) * k / n) / 10 + c.grid.heightMm / 2; const near = [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([u, v]) => f(x + u, y + v)); run = near ? 0 : run + 1; worst = Math.max(worst, run / 10); } }
    return worst; };
  assert.ok(longest(sewn(40, 40, cross, { type: 'fill' }), cross) < 0.8);
  for (let o = 0; o < 2.4; o += 0.3) { const slit = (x, y) => x > 0 && y > 0 && x < 40 && y < 20 && !(x < 35 && Math.abs(y - 9 - o) < 1); assert.ok(longest(sewn(40, 20, slit, { type: 'fill', angle: 90 }), slit) < 0.8, 'slit at ' + o); }
});
test('every thread end is locked', () => {
  for (const type of ['contour', 'center', 'fill', 'satin', 'run', 'border']) for (const f of [cross, (x, y) => Math.hypot(x % 10 - 5, y % 10 - 5) < 0.6]) {
    const { cmds } = sewn(40, 40, f, { type }).plan;
    cmds.forEach((c, i) => { if (c.c === D.ST && (i === cmds.length - 1 || cmds[i + 1].c === D.TRIM)) for (let k = 0; k < 4; k++) { const a = cmds[i - k], b = cmds[i - k - 1], d = Math.hypot(a.x - b.x, a.y - b.y); assert.ok(d > 0 && d < 12, `${type} at ${i}`); } });
  }
});
test('dots under 1.2 mm are sewn as more than one hole', () => {
  for (const type of ['run', 'bean', 'contour']) { const { cmds } = sewn(8, 8, (x, y) => Math.hypot(x - 4, y - 4) < 0.5, { type }).plan; assert.ok(new Set(cmds.filter(c => c.c === D.ST).map(c => c.x + ',' + c.y)).size >= 3, type); }
});
test('centre line on a large solid shape is quick', () => assert.ok(sewn(100, 100, () => true, { type: 'center' }).ms < 5000));
test('every preset says what it is for and names real fabrics, none both good and bad', () => {
  for (const [id, p] of Object.entries(S.PRESETS)) {
    assert.ok(p.note && p.good && p.on.length, id); assert.ok(!p.not.length || p.why, id);
    for (const f of [...p.on, ...p.not]) assert.ok(S.FABRICS[f].short, `${id} ${f}`);
    assert.ok(!p.on.some(f => p.not.includes(f)), id);
  }
});
test('fill rows are evenly spaced in the file, so no fabric shows between them', () => {
  for (const [id, most] of [['balanced', 0.36], ['quality', 0.29]]) for (const angle of [45, 135]) {
    const { cmds } = sewn(40, 40, () => true, { ...S.preset(id, 'woven'), angle, type: 'fill', underlay: 0, edge: 0 }).plan, at = new Map();
    for (let i = 1; i < cmds.length; i++) { const a = cmds[i - 1], b = cmds[i]; if (b.c !== D.ST || a.c !== D.ST || Math.hypot(b.x - a.x, b.y - a.y) < 15) continue;
      const v = q => (angle === 45 ? q.y - q.x : q.y + q.x) * Math.SQRT1_2 / 10; if (Math.abs(v(a) - v(b)) < 0.01) at.set(Math.round(v(a) * 1000), v(a)); }
    const rows = [...at.values()].sort((a, b) => a - b), mid = rows.filter(v => Math.abs(v) < 15), gaps = mid.slice(1).map((v, i) => v - mid[i]);
    assert.ok(mid.length > 60 && Math.max(...gaps) < most, `${id} ${angle}: ${mid.length} rows, widest ${Math.max(...gaps).toFixed(3)}`);
  }
});
test('thread weight: thinner thread gets closer rows, thicker gets wider, 40 wt is the default', () => {
  for (const id in S.PRESETS) for (const f in S.FABRICS) {
    assert.deepEqual(S.preset(id, f), S.preset(id, f, '40'));
    assert.ok(S.preset(id, f, '60').spacing < S.preset(id, f).spacing && S.preset(id, f).spacing < S.preset(id, f, '30').spacing, id + f);
  }
  const n = t => convert(badge, 400, 400, 60, S.preset('quality', 'woven', t)).plan.stats; const a = n('60'), b = n('40'), c = n('30');
  assert.ok(a.stitches > b.stitches * 1.1 && b.stitches > c.stitches * 1.05, `${a.stitches} ${b.stitches} ${c.stitches}`); assert.ok(a.dense <= 16, 'dense ' + a.dense);
});

/* ---------- applique ---------- */
const PT = require('../js/pattern.js');
const count = (cmds, c) => cmds.filter(q => q.c === c).length;
test('applique: outline, stop for fabric, tack, stop to trim, then cover the edge', () => {
  const disc = (x, y) => Math.hypot(x - 20, y - 20) < 15;
  for (const finish of ['satin', 'zigzag', 'blanket', 'raw']) for (const method of ['trim', 'precut']) {
    const c = sewn(40, 40, disc, { type: 'applique', finish, method }), p = c.plan, at = p.steps.map(s => s.at), n = 3, id = finish + method;
    assert.deepEqual(p.steps.map(s => s.kind), ['thread', 'fabric', method === 'trim' ? 'trim' : 'edge'], id);
    assert.equal(count(p.cmds, D.COLOR), n - 1, id); assert.equal(p.stats.colors, 1, id); assert.equal(p.pieces.length, 1); assert.ok(p.stats.longest <= 7.2);
    for (const a of at.slice(1)) assert.equal(p.cmds[a - 1].c, D.COLOR, id); /* each step starts right after a stop */
    const r = (from, to) => { const v = p.cmds.slice(from, to).filter(q => q.c === D.ST).map(q => Math.hypot(q.x, q.y) / 10); return [Math.min(...v), Math.max(...v)]; };
    const cut = p.pieces[0].paths[0].map(([x, y]) => Math.hypot(x - 20, y - 20)), edge = cut.reduce((a, b) => a + b) / cut.length;
    assert.ok(Math.abs(r(0, at[1])[1] - edge) < 0.3, id + ' the outline is where the fabric goes');
    assert.ok(r(p.objects[0].from, p.objects[0].to)[1] <= 15.6, id + ' stays on the shape');
    if (method === 'trim' || finish !== 'satin') assert.ok(r(at[1], at[2])[1] < edge - 0.4, id + ' tacks inside the fabric edge');
    if (finish !== 'raw') { const [a, b] = r(p.objects[0].from, p.objects[0].to); assert.ok(a < edge - 1.5 && b > edge + 0.3, `${id} edge ${edge} covered ${a} to ${b}`); }
  }
});
test('applique of an outlined drawing: one loop around the outside, details stitched on top', () => {
  const head = (x, y, g) => Math.hypot(x - 300, y - 360) < 170 - g || Math.hypot(x - 130, y - 160) < 100 - g || Math.hypot(x - 470, y - 160) < 100 - g;
  const px = (t, eye) => picture(600, 600, (x, y) => head(x, y, 0) && !head(x, y, t) || eye && Math.hypot(x - 300, y - 360) < 40 ? [10, 10, 10] : W);
  const go = (t, holes, eye) => convert(px(t, eye), 600, 600, 100, { type: 'applique', holes }).plan;
  for (const t of [16, 34]) {
    const p = go(t, 'auto'); assert.equal(p.pieces.length, 1); assert.equal(p.pieces[0].paths.length, 1, 'stroke ' + t); assert.equal(p.small, 0);
    const a = p.cmds.slice(0, p.steps[1].at).filter(q => q.c === D.ST); let d = 0; for (let i = 1; i < a.length; i++) d += Math.hypot(a[i].x - a[i - 1].x, a[i].y - a[i - 1].y) / 10;
    const r = p.pieces[0].paths[0]; let once = 0; for (let i = 1; i < r.length; i++) once += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
    assert.ok(d < once * 1.06, `sewn ${d} of ${once}`);
  }
  assert.ok(go(34, 'keep').pieces[0].paths.length > 1);
  const e = go(34, 'auto', true); assert.equal(e.pieces.length, 1); assert.equal(e.objects.length, 2); assert.notEqual(e.objects[1].type, 'applique');
});
test('two applique layers in one thread: six blocks in the DST file', () => {
  const c = convert(picture(600, 300, (x, y) => Math.hypot(x - 150, y - 150) < 110 ? R : Math.hypot(x - 450, y - 150) < 110 ? Y : W), 600, 300, 100), la = c.labels.map(label => ({ label, color: '#aa0000', set: { ...S.DEFAULTS, type: 'applique' } }));
  const one = l => S.plan(c.grid, c.sh, [l]);
  for (const p of [S.plan(c.grid, c.sh, la), S.join(la.map(l => ({ plan: one(l), dx: 0, dy: 0 })))]) {
    assert.deepEqual(p.steps.map(q => [q.kind, !!q.same]), [['thread', false], ['fabric', false], ['trim', false], ['thread', true], ['fabric', false], ['trim', false]]); assert.equal(p.stats.colors, 1);
    const f = D.write(p.cmds, 'x'), blocks = [0]; for (const q of D.read(f)) if (q.c === D.COLOR) blocks.push(0); else if (q.c === D.ST) blocks[blocks.length - 1]++;
    assert.equal(blocks.length, 6); assert.ok(blocks.every(n => n > 50), blocks.join()); assert.match(Buffer.from(f.slice(0, 120)).toString('latin1'), /CO: *5\r/);
  }
});
test('applique fabric runs under sewn details but keeps open holes', () => {
  const px = hole => picture(400, 400, (x, y) => { const r = Math.hypot(x - 200, y - 200); return r > 180 ? W : r > 60 ? R : hole; });
  const run = (hole, first) => { const c = convert(px(hole), 400, 400, 80), red = label(c, R), l = [...c.labels].sort((a, b) => (b === red) - (a === red)); if (!first) l.reverse();
    return S.plan(c.grid, c.sh, l.map(k => ({ label: k, color: '#' + k, set: { ...S.DEFAULTS, type: k === red ? 'applique' : 'fill' } }))); };
  const a = run(Y, true); assert.equal(a.pieces[0].paths.length, 1); assert.equal(a.pieces[0].buried.length, 0); assert.equal(a.stats.colors, 2); assert.equal(count(a.cmds, D.COLOR), 3);
  assert.equal(run(Y, false).pieces[0].buried.length, 1, 'details sewn before the fabric are reported');
  assert.equal(run(W, true).pieces[0].paths.length, 2, 'open hole');
});
test('shapes too small for fabric are stitched, and narrow necks are covered', () => {
  const c = sewn(20, 20, (x, y) => Math.hypot(x - 10, y - 10) < 2, { type: 'applique' }); assert.equal(c.plan.small, 1); assert.equal(c.plan.pieces.length, 0); assert.ok(c.plan.stats.stitches > 30);
  const f = (x, y) => Math.hypot(x - 12, y - 15) < 9 || Math.hypot(x - 48, y - 15) < 9 || (Math.abs(y - 15) < 1.2 && x > 12 && x < 48), d = sewn(60, 30, f, { type: 'applique' }), o = d.plan.objects[0], at = new Set(d.plan.cmds.slice(o.from, o.to).filter(q => q.c === D.ST && Math.abs(q.x) < 60).map(q => Math.round(q.x / 10)));
  assert.ok(at.size >= 12, 'neck columns sewn: ' + at.size);
});
test('cutting pattern: real size, every piece on a page, mirrored copy, valid PDF offsets', () => {
  const sq = (w, h) => [[[5, 5], [5 + w, 5], [5 + w, 5 + h], [5, 5 + h]]], ps = [sq(60, 40), sq(100, 90), sq(220, 100), sq(200, 300)].map((paths, i) => ({ name: 'P' + i, paths })), pages = PT.layout(ps);
  const items = pages.flatMap(p => p.items.map(q => ({ ...q, p }))); assert.equal(items.length, 4);
  for (const q of items) assert.ok(q.x + q.w <= q.p.w - 5 && q.y + q.h <= q.p.h, q.name);
  assert.deepEqual(items.filter(q => q.p.big).map(q => q.name), ['P3']); assert.equal(items.find(q => q.name === 'P2').h, 220);
  const s = Buffer.from(PT.pdf(ps, 'Test (1)', 'note')).toString('latin1'); assert.equal(s.match(/\/Type\/Page\//g).length, 2 * pages.length);
  s.slice(s.indexOf('xref')).match(/\d{10} 00000 n/g).forEach((l, i) => assert.ok(s.slice(+l.slice(0, 10)).startsWith(`${i + 1} 0 obj`)));
});

/* ---------- added layers ---------- */
const lined = (type, pts, w) => { const c = sewn(40, 40, (x, y) => pts.slice(1).some((b, i) => { const a = pts[i], X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y))); return Math.hypot(x - a[0] - X * t, y - a[1] - Y * t) < w / 2; }), {}); return S.plan(c.grid, c.sh, [{ label: c.sh.list[0].label, color: '#000000', set: { ...S.DEFAULTS, type, line: pts, lineWidth: w } }]); };
test('a drawn line is sewn along itself, also where it crosses itself', () => {
  const pts = [[5, 10], [35, 30], [35, 10], [5, 30]];
  for (const type of ['run', 'bean', 'satin', 'auto']) {
    const p = lined(type, pts, 3), st = p.cmds.filter(q => q.c === D.ST), thin = type === 'run' || type === 'bean'; assert.ok(p.stats.longest <= 7.2, type);
    assert.equal(p.objects[0].type, type === 'auto' ? 'satin' : type); assert.equal(p.stats.trims, 0, type);
    for (const q of st) { const x = q.x / 10 + 20, y = q.y / 10 + 20, off = Math.min(...pts.slice(1).map((b, i) => { const a = pts[i], X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y))); return Math.hypot(x - a[0] - X * t, y - a[1] - Y * t); })); assert.ok(off < (thin ? 0.3 : 1.9), `${type} ${off}`); }
    for (const [x, y] of pts) assert.ok(st.some(q => Math.hypot(q.x / 10 + 20 - x, q.y / 10 + 20 - y) < 2), `${type} reaches every corner`);
  }
});
test('joined plans keep their places, stops and counts', () => {
  const mk = (color, set = {}) => { const c = sewn(20, 20, (x, y) => Math.hypot(x - 10, y - 10) < 8, {}); return S.plan(c.grid, c.sh, [{ label: c.sh.list[0].label, color, set: { ...S.DEFAULTS, ...set } }]); };
  const a = mk('#ff0000'), b = mk('#0000ff'), f = mk('#0000ff', { type: 'applique' }), j = S.join([{ plan: a, dx: -300, dy: 0 }, { plan: b, dx: 300, dy: 50 }, { plan: b, dx: 0, dy: 0 }, { plan: f, dx: 0, dy: 300 }]);
  assert.equal(j.stats.stitches, a.stats.stitches + 2 * b.stats.stitches + f.stats.stitches); assert.equal(j.stats.colors, 2); assert.equal(count(j.cmds, D.COLOR), 1 + 3);
  assert.deepEqual(j.steps.map(q => q.kind), ['thread', 'thread', 'thread', 'fabric', 'trim']); for (const q of j.steps.slice(1)) assert.equal(j.cmds[q.at - 1].c, D.COLOR);
  assert.ok(Math.abs(j.stats.box[0] + 380) < 6 && Math.abs(j.stats.box[2] - 380) < 6); assert.equal(j.pieces[0].dy, 300); assert.equal(j.objects.length, 4);
  const back = D.read(D.write(j.cmds, 'x')).filter(q => q.c === D.ST); assert.equal(back.length, j.stats.stitches);
  assert.equal(S.join([]).stats.stitches, 0);
});
test('splitting a picture around an added layer still knows what was sewn before', () => {
  const c = convert(picture(400, 400, (x, y) => { const r = Math.hypot(x - 200, y - 200); return r > 180 ? W : r > 60 ? R : Y; }), 400, 400, 80), red = label(c, R), dot = c.labels.find(l => l !== red);
  const la = [dot, red].map(k => ({ label: k, color: '#' + k, set: { ...S.DEFAULTS, type: k === red ? 'applique' : 'fill' } }));
  assert.equal(S.plan(c.grid, c.sh, [la[1]], null, { layers: la, before: [dot] }).pieces[0].buried.length, 1);
  assert.equal(S.plan(c.grid, c.sh, [la[1]], null, { layers: la, before: [] }).pieces[0].buried.length, 0);
});
