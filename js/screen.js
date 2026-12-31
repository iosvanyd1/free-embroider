/* How large a millimetre is on this screen. Browsers do not say, so it is worked out from known Macs, the screen's diagonal or a bank card held to it. */
(function (root) {
'use strict';
/* Macs by the size of their desktop at the usual display setting: [width, height, inches, name] */
const MACS = [[1440, 900, 13.3, '13-inch MacBook'], [1280, 800, 13.3, '13-inch MacBook'], [1470, 956, 13.6, '13-inch MacBook Air'], [1710, 1112, 15.3, '15-inch MacBook Air'], [1512, 982, 14.2, '14-inch MacBook Pro'],
  [1728, 1117, 16.2, '16-inch MacBook Pro'], [1792, 1120, 16, '16-inch MacBook Pro'], [1680, 1050, 15.4, '15-inch MacBook Pro'], [2240, 1260, 23.5, '24-inch iMac'], [2560, 1440, 27, '27-inch iMac or display']];
const KEY = 'fe-screen', PLAIN = 96 / 25.4;
const id = () => `${screen.width}x${screen.height}`, mac = () => /Macintosh/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1);
/* pixels per CSS pixel without the browser's own zoom, so a zoomed page still comes out right */
const base = () => { const d = window.devicePixelRatio || 1; return mac() ? (d > 1.4 ? 2 : 1) : d; };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
let mine = read(); /* {screen id: {v: device pixels per mm, how}} */
const fromInches = inch => Math.hypot(screen.width, screen.height) / inch / 25.4 * base();
function guess() {
  const m = mac() && MACS.find(q => q[0] === screen.width && q[1] === screen.height);
  return m ? { v: fromInches(m[2]), how: m[3], known: true } : { v: PLAIN * base(), how: '', known: false };
}
const now = () => mine[id()]?.v > 0 ? { ...mine[id()], known: true } : guess();
const pxPerMm = () => now().v / (window.devicePixelRatio || 1); /* CSS pixels */
function set(cssPxPerMm, how) { mine = { ...mine, [id()]: { v: cssPxPerMm * (window.devicePixelRatio || 1), how } }; try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch {} }
const inches = () => Math.hypot(screen.width, screen.height) * base() / now().v / 25.4;
root.Real = { now, pxPerMm, set, inches, ofInches: inch => fromInches(inch) / (window.devicePixelRatio || 1) };
})(self);
