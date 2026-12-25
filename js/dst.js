/* Tajima DST writer/reader and a small ZIP writer. Units: 0.1 mm, y down on the way in. */
(function (root) {
'use strict';
const ST = 0, JUMP = 1, TRIM = 2, COLOR = 3;

function record(x, y, jump) {
  y = -y;
  let b0 = 0, b1 = 0, b2 = jump ? 0x83 : 0x03;
  const T = [[81, 2, 2, 3, 5, 4], [27, 1, 2, 3, 5, 4], [9, 0, 2, 3, 5, 4], [3, 1, 0, 1, 7, 6], [1, 0, 0, 1, 7, 6]];
  const b = [b0, b1, b2];
  for (const [v, k, xp, xm, yp, ym] of T) {
    const lim = (v - 1) / 2;
    if (x > lim) { b[k] |= 1 << xp; x -= v; } else if (x < -lim) { b[k] |= 1 << xm; x += v; }
    if (y > lim) { b[k] |= 1 << yp; y -= v; } else if (y < -lim) { b[k] |= 1 << ym; y += v; }
  }
  if (x || y) throw new Error('DST move longer than 12.1 mm');
  return b;
}

/* cmds: [{x, y, c}] with x,y in 0.1 mm integers, origin = hoop centre. */
function write(cmds, name) {
  const body = []; let x = 0, y = 0, n = 0, co = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  const put = r => { body.push(r[0], r[1], r[2]); n++; };
  for (const s of cmds) {
    if (s.c === COLOR) { put([0, 0, 0xC3]); co++; continue; }
    if (s.c === TRIM) { put(record(2, 2, true)); put(record(-4, -4, true)); put(record(2, 2, true)); continue; }
    const k = Math.max(1, Math.ceil(Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) / 121)), sx = x, sy = y;
    for (let i = 1; i <= k; i++) {
      const tx = Math.round(sx + (s.x - sx) * i / k), ty = Math.round(sy + (s.y - sy) * i / k);
      put(record(tx - x, ty - y, s.c === JUMP || i < k)); x = tx; y = ty;
    }
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  body.push(0, 0, 0xF3); n++;
  const p = (v, k) => String(v).padStart(k), sg = v => (v < 0 ? '-' : '+') + p(Math.abs(v), 5);
  const label = (name || 'design').normalize('NFD').replace(/[^\x20-\x7e]/g, '').slice(0, 16).padEnd(16);
  const head = `LA:${label}\rST:${p(n, 7)}\rCO:${p(co, 3)}\r+X:${p(x1, 5)}\r-X:${p(-x0, 5)}\r+Y:${p(-y0, 5)}\r-Y:${p(y1, 5)}\r` +
    `AX:${sg(x)}\rAY:${sg(-y)}\rMX:${sg(0)}\rMY:${sg(0)}\rPD:******\r\x1a`;
  const out = new Uint8Array(512 + body.length).fill(0x20, 0, 512);
  for (let i = 0; i < head.length; i++) out[i] = head.charCodeAt(i);
  out.set(body, 512);
  return out;
}

function read(u8) {
  const out = []; let x = 0, y = 0;
  for (let i = 512; i + 2 < u8.length; i += 3) {
    const a = u8[i], b = u8[i + 1], c = u8[i + 2];
    if (c === 0xF3) { out.push({ x, y, c: 'end' }); break; }
    if (c === 0xC3) { out.push({ x, y, c: COLOR }); continue; }
    const t = (v, k) => v >> k & 1;
    x += 81 * (t(c, 2) - t(c, 3)) + 27 * (t(b, 2) - t(b, 3)) + 9 * (t(a, 2) - t(a, 3)) + 3 * (t(b, 0) - t(b, 1)) + t(a, 0) - t(a, 1);
    y -= 81 * (t(c, 5) - t(c, 4)) + 27 * (t(b, 5) - t(b, 4)) + 9 * (t(a, 5) - t(a, 4)) + 3 * (t(b, 7) - t(b, 6)) + t(a, 7) - t(a, 6);
    out.push({ x, y, c: c & 0x80 ? JUMP : ST });
  }
  return out;
}

const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; });
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0, dirLen = 0;
  const le = (...f) => { const o = []; for (const [v, n] of f) for (let i = 0; i < n; i++) o.push(v / 2 ** (8 * i) & 255); return new Uint8Array(o); };
  for (const f of files) {
    const d = typeof f.data === 'string' ? enc.encode(f.data) : f.data, nm = enc.encode(f.name);
    let c = -1; for (const v of d) c = CRC[(c ^ v) & 255] ^ c >>> 8; c = (c ^ -1) >>> 0;
    const meta = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5C21, 2], [c, 4], [d.length, 4], [d.length, 4], [nm.length, 2], [0, 2]];
    const h = le([0x04034b50, 4], ...meta);
    const e = le([0x02014b50, 4], [20, 2], ...meta, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]);
    parts.push(h, nm, d); dir.push(e, nm); at += h.length + nm.length + d.length; dirLen += e.length + nm.length;
  }
  parts.push(...dir, le([0x06054b50, 4], [0, 4], [files.length, 2], [files.length, 2], [dirLen, 4], [at, 4], [0, 2]));
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

const api = { write, read, zip, ST, JUMP, TRIM, COLOR };
if (typeof module === 'object') module.exports = api; else root.DST = api;
})(typeof self !== 'undefined' ? self : this);
