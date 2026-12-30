/* Draws the stitch plan on a canvas: realistic thread, plain stitches or density. */
(function (root) {
'use strict';
const { ST, JUMP, TRIM, COLOR } = root.DST;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = c => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v)))).join()})`;
const shades = new Map();
/* 16 thread directions x [shadow, body, shine] */
function shade(hex) {
  let s = shades.get(hex);
  if (!s) {
    const c = rgb(hex); s = [];
    for (let i = 0; i < 16; i++) {
      const l = 0.5 + 0.5 * Math.cos((i / 16) * 2 * Math.PI - 1.9), k = 0.9 + 0.14 * l, a = 4 + 12 * l;
      s.push([css(c.map(v => v * k * 0.62)), css(c.map(v => v * k + a)), css(c.map(v => v * k + a + (255 - v) * (0.16 + 0.2 * l)))]);
    }
    shades.set(hex, s);
  }
  return s;
}

/* Draw commands [from, to) with view v = {s: px per 0.1mm, x, y}. */
function stitches(g, cmds, from, to, colorAt, v, o) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  const w = 4 * v.s * (o.thick || 1), fine = w > 2.2 && o.mode === 'real', body = Math.max(o.mode === 'line' ? 0.8 : 1, o.mode === 'line' ? Math.min(1.4, w * 0.35) : w);
  let li = 0; while (li + 1 < colorAt.length && colorAt[li + 1].at <= from) li++;
  let px = from ? cmds[from - 1].x : 0, py = from ? cmds[from - 1].y : 0, last = from ? cmds[from - 1].c : JUMP;
  for (let i = from; i < to; i++) {
    while (li + 1 < colorAt.length && colorAt[li + 1].at <= i) li++;
    const c = cmds[i];
    if (o.pieces) for (const p of o.pieces) if (p.at === i) cloth(g, p, v);
    if (c.c === ST && last !== TRIM && last !== COLOR && (c.x !== px || c.y !== py)) {
      const x0 = px * v.s + v.x, y0 = py * v.s + v.y, x1 = c.x * v.s + v.x, y1 = c.y * v.s + v.y;
      const dir = ((Math.round(Math.atan2(y1 - y0, x1 - x0) / Math.PI * 16) % 16) + 16) % 16, s = shade(colorAt[li].hex)[dir];
      const line = (st, lw, a, b) => { g.strokeStyle = st; g.lineWidth = lw; g.beginPath(); g.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a); g.lineTo(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b); g.stroke(); };
      if (o.mode === 'line') line(colorAt[li].hex, body, 0, 1);
      else {
        if (fine) line(s[0], body * 1.12, 0, 1);
        line(s[1], fine ? body * 0.86 : body, 0, 1);
        if (fine) line(s[2], body * 0.26, 0.15, 0.85);
      }
    }
    if (c.c === JUMP && o.jumps && i) {
      g.save(); g.setLineDash([4, 4]); g.strokeStyle = '#e0109a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px * v.s + v.x, py * v.s + v.y); g.lineTo(c.x * v.s + v.x, c.y * v.s + v.y); g.stroke(); g.restore();
    }
    if (o.needle && c.c === ST && v.s > 0.25) { const r = Math.min(2.4, 0.9 * v.s + 0.5); g.fillStyle = '#101010'; g.fillRect(c.x * v.s + v.x - r / 2, c.y * v.s + v.y - r / 2, r, r); }
    px = c.x; py = c.y; last = c.c;
  }
}

/* An applique piece as laid on the design. p.paths: 0.1 mm from the centre. */
function cloth(g, p, v) {
  g.save(); g.beginPath();
  for (const q of p.paths) { q.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * v.s + v.x, y * v.s + v.y)); g.closePath(); }
  g.shadowColor = '#0006'; g.shadowBlur = 6 * v.s; g.shadowOffsetY = 2 * v.s; g.fillStyle = p.hex; g.fill('evenodd');
  g.shadowColor = 'transparent'; g.fillStyle = g.createPattern(fabric(p.hex), 'repeat'); g.fill('evenodd');
  g.restore();
}

function heat(g, cell, v) {
  const stops = [[2, '#2b6fd6'], [4, '#27a7a0'], [6, '#5fb52c'], [9, '#f0c419'], [16, '#f07a13'], [1e9, '#cf1717']];
  for (const [k, n] of cell) {
    const y = ((k % 4096) + 4096) % 4096, Y = y > 2047 ? y - 4096 : y, X = (k - Y) / 4096;
    g.fillStyle = stops.find(s => n <= s[0])[1];
    g.fillRect(X * 10 * v.s + v.x, Y * 10 * v.s + v.y, 10 * v.s + 0.6, 10 * v.s + 0.6);
  }
}

/* Woven fabric tile */
function fabric(hex) {
  const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'), b = rgb(hex);
  g.fillStyle = hex; g.fillRect(0, 0, 8, 8);
  const d = b[0] + b[1] + b[2] > 380 ? -9 : 10;
  g.fillStyle = css(b.map(v => v + d));
  for (let y = 0; y < 8; y += 2) for (let x = 0; x < 8; x += 4) g.fillRect(x + (y % 4 ? 2 : 0), y, 2, 1);
  g.fillStyle = css(b.map(v => v + d / 2)); for (let x = 0; x < 8; x += 2) g.fillRect(x, 0, 1, 8);
  return c;
}
root.Preview = { stitches, heat, fabric, rgb };
})(self);
