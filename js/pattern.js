/* Cutting patterns: fabric pieces at real size as a small PDF. Units: mm, y down. No DOM. */
(function (root) {
'use strict';
const PW = 215.9, PH = 279.4, M = 13, TOP = 34, GAP = 8, LABEL = 7; /* US Letter; the used area also fits A4 */

/* pieces: [{name, paths: [[[x, y], ...], ...]}] -> pages [{w, h, big, items: [{name, paths, x, y}]}] */
function layout(pieces, mirror) {
  const W = Math.min(PW, 210) - 2 * M, H = PH - TOP - M, pages = [], todo = pieces.map(p => {
    let q = p.paths.map(a => a.map(([x, y]) => [mirror ? -x : x, y]));
    const box = () => { const f = q.flat(), xs = f.map(v => v[0]), ys = f.map(v => v[1]), a = xs.reduce((m, v) => Math.min(m, v), Infinity), b = ys.reduce((m, v) => Math.min(m, v), Infinity); return [a, b, xs.reduce((m, v) => Math.max(m, v), -Infinity) - a, ys.reduce((m, v) => Math.max(m, v), -Infinity) - b]; };
    let b = box();
    if ((b[2] > W || b[3] + LABEL > H) && b[3] <= W && b[2] + LABEL <= H) { q = q.map(a => a.map(([x, y]) => [-y, x])); b = box(); }
    return { name: p.name, w: b[2], h: b[3], paths: q.map(a => a.map(([x, y]) => [x - b[0], y - b[1]])) };
  }).sort((a, b) => b.h - a.h);
  let page = null, x = 0, y = 0, row = 0;
  for (const p of todo) {
    if (p.w > W || p.h + LABEL > H) { pages.push({ w: Math.max(PW, p.w + 2 * M), h: p.h + TOP + LABEL + M, big: true, items: [{ ...p, x: M, y: TOP }] }); continue; }
    if (page && x + p.w > W) { x = 0; y += row + GAP; row = 0; }
    if (!page || y + p.h + LABEL > H) { page = { w: PW, h: PH, items: [] }; pages.push(page); x = y = row = 0; }
    page.items.push({ ...p, x: M + x, y: TOP + y });
    x += p.w + GAP; row = Math.max(row, p.h + LABEL);
  }
  return pages;
}

function pdf(pieces, title, note) {
  const k = 72 / 25.4, n = v => v.toFixed(2), clean = s => String(s).normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/[\\()]/g, '\\$&');
  const objs = ['', ''], kids = [];
  for (const mirror of [false, true]) for (const pg of layout(pieces, mirror)) {
    const X = x => n(x * k), Y = y => n((pg.h - y) * k), out = [];
    const text = (x, y, size, s) => out.push(`BT /F1 ${size} Tf ${X(x)} ${Y(y)} Td (${clean(s)}) Tj ET`);
    text(M, 12, 13, `${title}: cutting pattern${mirror ? ', MIRRORED for iron-on adhesive' : ''}`);
    text(M, 18, 9, note);
    text(M, 23, 9, `Print at 100% (actual size). This line must measure 50 mm:${pg.big ? ' (Page is larger than Letter: use bigger paper or the Poster setting.)' : ''}`);
    out.push(`0.6 w ${X(M)} ${Y(28)} m ${X(M + 50)} ${Y(28)} l S ${X(M)} ${Y(26.5)} m ${X(M)} ${Y(29.5)} l S ${X(M + 50)} ${Y(26.5)} m ${X(M + 50)} ${Y(29.5)} l S`);
    for (const it of pg.items) {
      for (const p of it.paths) out.push('0.7 w ' + p.map(([x, y], i) => `${X(it.x + x)} ${Y(it.y + y)} ${i ? 'l' : 'm'}`).join(' ') + ' h S');
      text(it.x, it.y + it.h + 4.5, 8, it.name);
    }
    const s = out.join('\n');
    kids.push(objs.length + 1);
    objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n(pg.w * k)} ${n(pg.h * k)}]/Contents ${objs.length + 2} 0 R/Resources<</Font<</F1<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>>>>>>>`, `<</Length ${s.length}>>\nstream\n${s}\nendstream`);
  }
  objs[0] = '<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>'; objs[1] = `<</Type/Pages/Count ${kids.length}/Kids[${kids.map(i => i + ' 0 R').join(' ')}]>>`;
  let s = '%PDF-1.4\n'; const at = [];
  objs.forEach((o, i) => { at.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = s.length;
  s += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`;
  return new TextEncoder().encode(s);
}
const api = { layout, pdf };
if (typeof module === 'object') module.exports = api; else root.Pattern = api;
})(typeof self !== 'undefined' ? self : this);
