const T = require('../js/trace.js'), S = require('../js/stitch.js'), D = require('../js/dst.js');
/* Paint an RGBA picture from a function (x, y) => [r,g,b,a?] with 3x3 supersampling. */
function picture(w, h, f) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = [0, 0, 0, 0];
    for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) { const c = f(x + (u + 0.5) / 3, y + (v + 0.5) / 3); for (let i = 0; i < 4; i++) s[i] += c[i] ?? 255; }
    for (let i = 0; i < 4; i++) d[(y * w + x) * 4 + i] = s[i] / 9;
  }
  return d;
}
function convert(px, w, h, mm, set = {}, opt = {}) {
  const seg = T.segment(px, w, h, opt), grid = T.toGrid(seg, w, h, mm), sh = T.shapes(grid, 0.6);
  const labels = [...new Set(sh.list.map(s => s.label))].filter(l => l !== seg.enclosed);
  const plan = S.plan(grid, sh, labels.map(label => ({ label, set: { ...S.DEFAULTS, ...set } })));
  return { seg, grid, sh, plan, labels };
}
/* Share of a shape's area further than r mm from any stitch, and share of thread outside it. */
function coverage({ grid, sh, plan }, obj, r = 0.35) {
  const { W, H, ppm } = grid, hit = new Uint8Array(W * H), R = Math.round(r * ppm); let out = 0, all = 0;
  for (let i = obj.from + 1; i < obj.to; i++) {
    const a = plan.cmds[i - 1], b = plan.cmds[i]; if (b.c !== D.ST || a.c > 1) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 1.5));
    for (let k = 0; k <= n; k++) {
      const x = Math.round((a.x + (b.x - a.x) * k / n) / 10 * ppm + W / 2), y = Math.round((a.y + (b.y - a.y) * k / n) / 10 * ppm + H / 2);
      all++; let near = false;
      for (let v = -8; v <= 8 && !near; v += 2) for (let u = -8; u <= 8; u += 2) { const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < W && Y < H && sh.id[Y * W + X] === obj.id) { near = true; break; } }
      if (!near) out++;
      for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { if (u * u + v * v > R * R) continue; const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < W && Y < H) hit[Y * W + X] = 1; }
    }
  }
  let bare = 0, n = 0; for (let i = 0; i < hit.length; i++) if (sh.id[i] === obj.id) { n++; if (!hit[i]) bare++; }
  return { bare: bare / n, outside: out / all };
}
module.exports = { T, S, D, picture, convert, coverage };
