// Piezas de dibujo que comparten todas las escenas. u = 1 % del ancho.
import { fuente, encaja, pinta, recorta } from './cartel.js?v=a0ecb86b';

export const TINTA = '#07121f', PLACA = '#ffd60a', TAU = Math.PI * 2;

export const entre = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const tramo = (t, a, b) => { const k = entre((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const sale = (k) => 1 - (1 - entre(k)) ** 3;
export const rebote = (k) => { // caída con dos botes
  k = entre(k); if (k < .55) return (k / .55) ** 2;
  if (k < .82) return 1 - .09 * (1 - ((k - .685) / .135) ** 2);
  return 1 - .025 * (1 - ((k - .91) / .09) ** 2);
};
export const azar = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let k = Math.imul(s ^ s >>> 15, 1 | s); k = k + Math.imul(k ^ k >>> 7, 61 | k) ^ k; return ((k ^ k >>> 14) >>> 0) / 4294967296; };
export const nuevo = (W, H) => { const l = document.createElement('canvas'); l.width = W; l.height = H; return l; };

// Capas que se reutilizan entre fotogramas. Con tope de píxeles, para no llenar la memoria del móvil.
export const capas = new Map();
export function capa(clave, W, H, fn) {
  clave = `${clave}|${W}x${H}`;
  let l = capas.get(clave);
  if (l) capas.delete(clave); else { l = nuevo(W, H); fn(l.getContext('2d'), l); }
  capas.set(clave, l);
  let total = 0; for (const c of capas.values()) total += c.width * c.height;
  for (const [k, v] of capas) { if (total < 14e6 || v === l) break; total -= v.width * v.height; v.width = v.height = 0; capas.delete(k); }
  return l;
}

// Una línea de cifras que llena la caja, estirada lo justo. y es el borde de arriba.
export function linea(x, texto, X, Y, AN, AL, lado = 0, max = 1.6) {
  x.save();
  x.font = fuente(1000); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const m = x.measureText(texto), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const sy = AL / x.measureText('0123456789').actualBoundingBoxAscent, sx = Math.min(AN / w, sy * max);
  x.translate(X + (AN - w * sx) * lado, Y + AL); x.scale(sx, sy);
  x.fillText(texto, m.actualBoundingBoxLeft, 0);
  x.restore();
  return w * sx;
}
export const partes = (d) => { const [a, b] = d.tiempo.split(','); return [a, ',' + b]; };
export function dosLineas(x, d, X, Y, AN, AL, lados = [0, 1]) {
  const hueco = AL * .05, h = (AL - hueco) / 2.16;
  partes(d).forEach((t, i) => linea(x, t, X, Y + i * (h + hueco), AN, h, lados[i]));
}
export function cabeza(x, d, W, y, color) {
  const u = W / 100;
  x.save(); x.fillStyle = color; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  pinta(x, d.prueba.toUpperCase(), 6 * u, y, 58 * u, 8 * u);
  const s = `${d.piscina} M`, e = encaja(x, s, 24 * u, 8 * u);
  x.font = fuente(e.px); x.textAlign = 'right'; x.fillText(s, 94 * u, y + e.sube);
  x.restore();
}
export function pie(x, d, W, y, color, extra = '') {
  const u = W / 100;
  x.save(); x.fillStyle = color; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  pinta(x, (d.nombre || 'Tu nombre').toUpperCase(), 6 * u, y, 62 * u, 8.5 * u);
  x.font = `700 ${3 * u}px Texto, sans-serif`;
  [[d.detalle, extra].filter(Boolean).join(' · '), d.logro].filter(Boolean).forEach((t, i) => x.fillText(recorta(x, t, 66 * u), 6 * u, y + (13.2 + 4.4 * i) * u));
  x.textAlign = 'right';
  if (d.puntos) {
    x.font = fuente(11 * u); x.fillText(String(d.puntos), 94 * u, y + 8.5 * u);
    x.font = `700 ${3 * u}px Texto, sans-serif`; x.fillText('puntos', 94 * u, y + 13.2 * u);
  }
  if (d.firma) { x.font = fuente(3.6 * u); x.fillText(d.firma, 94 * u, y + 17.6 * u); }
  x.restore();
}
export const PIE = 18.5; // alto del pie, en u
// Oscurece la zona del pie para que el nombre se lea encima de cualquier fondo.
export function velo(x, W, H, y, u, rgb, k) {
  const g = x.createLinearGradient(0, y - 7 * u, 0, y + 1.5 * u); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},${k})`);
  x.fillStyle = g; x.fillRect(0, y - 7 * u, W, H);
}

// Un nadador a crol visto desde arriba, de longitud L y centrado en (cx, cy).
// Con fase múltiplo de π va estirado: es la postura buena para la imagen fija.
export function nadador(x, cx, cy, L, fase, color = '#001428', gorro = color) {
  x.save(); x.translate(cx, cy); x.scale(L, L); x.fillStyle = x.strokeStyle = color; x.lineCap = x.lineJoin = 'round';
  x.rotate(Math.sin(fase) * .035);
  const tr = (a, b, g) => { x.lineWidth = g; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); };
  x.beginPath(); x.ellipse(0, -.175, .034, .05, 0, 0, TAU); x.fill();
  // Tronco en V hasta la cadera, y piernas juntas que acaban en punta
  x.beginPath(); x.moveTo(-.03, -.14); x.bezierCurveTo(-.06, -.135, -.092, -.12, -.09, -.08); x.bezierCurveTo(-.08, 0, -.045, .05, -.05, .13);
  x.bezierCurveTo(-.052, .22, -.035, .3, -.028, .36); x.lineTo(.028, .36); x.bezierCurveTo(.035, .3, .052, .22, .05, .13);
  x.bezierCurveTo(.045, .05, .08, 0, .09, -.08); x.bezierCurveTo(.092, -.12, .06, -.135, .03, -.14); x.fill();
  for (const l of [-1, 1]) {
    // k = 1: brazo estirado delante; k = -1: mano junto al muslo; en medio, el codo se abre
    const k = Math.cos(fase + (l > 0 ? 0 : Math.PI)), ab = 1 - k * k;
    const hombro = [l * .072, -.1], codo = [l * (.066 + .075 * ab), -.1 - .16 * k], mano = [l * (.045 + .05 * ab), -.11 - .33 * k];
    tr(hombro, codo, .042); tr(codo, mano, .03); tr(mano, [mano[0], mano[1] - .03 * Math.sign(k)], .024);
    const p = Math.sin(fase * 3 + (l > 0 ? 0 : Math.PI)) * .016;
    tr([l * .02, .33], [l * .02 + p * .5, .42], .03); tr([l * .02 + p * .5, .42], [l * .024 + p, .5], .018);
  }
  x.fillStyle = gorro; x.beginPath(); x.ellipse(0, -.175, .034, .05, 0, 0, TAU); x.fill();
  x.restore();
}
