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
