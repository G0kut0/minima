// Estilos del cartel. Cada escena dibuja el fotograma t (segundos); la imagen fija es el fotograma FIJA.
// Todo va en proporción al ancho (u = 1 %), así que la miniatura, la imagen y el vídeo salen del mismo código.
import { dibujar, fuente, encaja, pinta, recorta } from './cartel.js?v=631b238e';
import { agua } from './agua.js?v=631b238e';

export const DURACION = 6, FIJA = 5.2;
export const ESTILOS = {
  fondo: 'Fondo', poyete: 'Poyete', podio: 'Podio', marcador: 'Marcador', burbujas: 'Burbujas', atardecer: 'Atardecer',
  placa: 'Placa', agua: 'Agua', noche: 'Noche',
};
export const esLiso = (estilo) => !ESCENAS[estilo];
const TINTA = '#07121f', PLACA = '#ffd60a', TAU = Math.PI * 2;

const entre = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const tramo = (t, a, b) => { const k = entre((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const sale = (k) => 1 - (1 - entre(k)) ** 3;
const rebote = (k) => { // caída con dos botes
  k = entre(k); if (k < .55) return (k / .55) ** 2;
  if (k < .82) return 1 - .09 * (1 - ((k - .685) / .135) ** 2);
  return 1 - .025 * (1 - ((k - .91) / .09) ** 2);
};
const azar = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let k = Math.imul(s ^ s >>> 15, 1 | s); k = k + Math.imul(k ^ k >>> 7, 61 | k) ^ k; return ((k ^ k >>> 14) >>> 0) / 4294967296; };
const nuevo = (W, H) => { const l = document.createElement('canvas'); l.width = W; l.height = H; return l; };

// Capas que se reutilizan entre fotogramas. Con tope de píxeles, para no llenar la memoria del móvil.
const capas = new Map();
function capa(clave, W, H, fn) {
  clave = `${clave}|${W}x${H}`;
  let l = capas.get(clave);
  if (l) capas.delete(clave); else { l = nuevo(W, H); fn(l.getContext('2d'), l); }
  capas.set(clave, l);
  let total = 0; for (const c of capas.values()) total += c.width * c.height;
  for (const [k, v] of capas) { if (total < 14e6 || v === l) break; total -= v.width * v.height; v.width = v.height = 0; capas.delete(k); }
  return l;
}

// Una línea de cifras que llena la caja, estirada lo justo. y es el borde de arriba.
function linea(x, texto, X, Y, AN, AL, lado = 0, max = 1.6) {
  x.save();
  x.font = fuente(1000); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const m = x.measureText(texto), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const sy = AL / x.measureText('0123456789').actualBoundingBoxAscent, sx = Math.min(AN / w, sy * max);
  x.translate(X + (AN - w * sx) * lado, Y + AL); x.scale(sx, sy);
  x.fillText(texto, m.actualBoundingBoxLeft, 0);
  x.restore();
  return w * sx;
}
const partes = (d) => { const [a, b] = d.tiempo.split(','); return [a, ',' + b]; };
function dosLineas(x, d, X, Y, AN, AL, lados = [0, 1]) {
  const hueco = AL * .05, h = (AL - hueco) / 2.16;
  partes(d).forEach((t, i) => linea(x, t, X, Y + i * (h + hueco), AN, h, lados[i]));
}
function cabeza(x, d, W, y, color) {
  const u = W / 100;
  x.save(); x.fillStyle = color; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  pinta(x, d.prueba.toUpperCase(), 6 * u, y, 58 * u, 8 * u);
  const s = `${d.piscina} M`, e = encaja(x, s, 24 * u, 8 * u);
  x.font = fuente(e.px); x.textAlign = 'right'; x.fillText(s, 94 * u, y + e.sube);
  x.restore();
}
function pie(x, d, W, y, color, extra = '') {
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
const PIE = 18.5; // alto del pie, en u
// Oscurece la zona del pie para que el nombre se lea encima de cualquier fondo.
function velo(x, W, H, y, u, rgb, k) {
  const g = x.createLinearGradient(0, y - 7 * u, 0, y + 1.5 * u); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},${k})`);
  x.fillStyle = g; x.fillRect(0, y - 7 * u, W, H);
}

// --- Fondo de piscina: el tiempo es un mosaico bajo la línea negra; pasa la sombra de un nadador ---
function nadador(x, cx, cy, L, fase) {
  x.save(); x.translate(cx, cy); x.scale(L, L); x.fillStyle = x.strokeStyle = '#001428'; x.lineCap = x.lineJoin = 'round';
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
  x.restore();
}
function fondo(x, W, H, d, t) {
  const u = W / 100, historia = d.arriba > 0, yPie = H - d.abajo - (PIE + (historia ? 0 : 5)) * u;
  const cols = 90, a = W / cols, filas = Math.ceil(H / a), fT = Math.round((d.arriba + (historia ? 35 : 26) * u) / a);
  const suelo = capa(`fondo${d.tiempo}${historia}`, W, H, (c) => {
    const m = nuevo(cols, filas), q = m.getContext('2d', { willReadFrequently: true });
    q.fillRect(41, 0, 8, fT); q.fillRect(31, fT, 28, 7);
    const y0 = fT + 11, alto = Math.floor(yPie / a) - y0 - 2;
    dosLineas(q, d, 5, y0, cols - 10, alto);
    const px = q.getImageData(0, 0, cols, filas).data, r = azar(7), j = Math.max(1, a * .1);
    c.fillStyle = '#a5e6ea'; c.fillRect(0, 0, W, H);
    for (let f = 0; f < filas; f++) for (let i = 0; i < cols; i++) {
      const v = r(), on = px[(f * cols + i) * 4 + 3] > 115;
      c.fillStyle = on ? `hsl(218 78% ${9 + v * 7}%)` : `hsl(${187 + v * 7} ${64 + v * 12}% ${57 + v * 7}%)`;
      c.fillRect(i * a + j / 2, f * a + j / 2, a - j, a - j);
    }
  });
  const capaB = capa('fondo-b', W, H, () => {}), b = capaB.getContext('2d');
  b.drawImage(suelo, 0, 0);
  // La sombra se pinta pequeña y se amplía: sale desenfocada, como una sombra de verdad a dos metros.
  const w = 200, h = Math.round(w * H / W), som = capa('fondo-s', w, h, () => {}), s = som.getContext('2d');
  const yFin = fT * a - 19 * u, y = H * 1.25 + (yFin - H * 1.25) * sale(tramo(t, 0, 4.6) * .97 + .03 * t / DURACION);
  s.clearRect(0, 0, w, h); nadador(s, w * .7, y * w / W, w * .8, t * 4.4);
  b.globalAlpha = .7; b.imageSmoothingQuality = 'high'; b.drawImage(som, 1.5 * u, 2 * u, W, H); b.globalAlpha = 1;
  const paso = tramo(t, .2, 1.4) * (1 - tramo(t, 2, 4.4));
  x.drawImage(agua(capaB, { modo: 0, t, fuerza: .55 + 3.2 * paso, luz: 1 + .5 * paso, tinte: [.72, 1, 1.02] }), 0, 0);
  // Velo para que el texto blanco se lea siempre.
  velo(x, W, H, yPie, u, '2,38,78', .88);
  const g2 = x.createLinearGradient(0, d.arriba + 14 * u, 0, d.arriba - 4 * u); g2.addColorStop(0, 'rgba(2,38,78,0)'); g2.addColorStop(1, 'rgba(2,38,78,.6)');
  x.fillStyle = g2; x.fillRect(0, 0, W, d.arriba + 14 * u);
  cabeza(x, d, W, d.arriba + (historia ? 0 : 6) * u, '#fff'); pie(x, d, W, yPie, '#fff');
}

// --- Luces de sala: haces que salen de arriba ---
function haz(x, X, Y, ang, largo, ancho, color, k) {
  if (k <= 0) return;
  x.save(); x.translate(X, Y); x.rotate(ang); x.globalCompositeOperation = 'lighter'; x.globalAlpha = k;
  const g = x.createLinearGradient(0, 0, 0, largo); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  for (const f of [1, .62, .3]) { x.fillStyle = g; x.beginPath(); x.moveTo(-ancho * .04 * f, 0); x.lineTo(ancho * .04 * f, 0); x.lineTo(ancho * f / 2, largo); x.lineTo(-ancho * f / 2, largo); x.fill(); }
  x.restore();
}
function foco(x, X, Y, R, k) {
  const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(.18, `rgba(190,225,255,${k * .55})`); g.addColorStop(1, 'rgba(90,150,255,0)');
  x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R); x.restore();
}
const parpadeo = (t, a) => (t < a ? 0 : t < a + .06 ? 1 : t < a + .12 ? .25 : 1); // un foco que arranca

// --- Poyete: de noche, visto desde el agua ---
function unPoyete(x, u, cx, yBase, an, al, numero, luz) {
  x.save(); x.translate(cx, yBase);
  const s = an / 2, sup = an * .115;
  // Pata y plataforma inclinada, con la banda antideslizante y la aleta de salida
  x.fillStyle = '#0c1a30'; x.fillRect(-s * .8, -al * .25, s * 1.6, al * .25);
  x.fillStyle = '#16294a'; x.beginPath(); x.moveTo(-s * .62, -al - sup * 1.9); x.lineTo(s * .62, -al - sup * 1.9); x.lineTo(s * .7, -al - sup); x.lineTo(-s * .7, -al - sup); x.fill();
  let g = x.createLinearGradient(0, -al - sup, 0, -al); g.addColorStop(0, '#1d2c44'); g.addColorStop(1, '#3a4d6d');
  x.fillStyle = g; x.beginPath(); x.moveTo(-s * .9, -al - sup); x.lineTo(s * .9, -al - sup); x.lineTo(s, -al); x.lineTo(-s, -al); x.fill();
  x.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { const k = (j + .5) / 4, w = s * (.86 + .1 * k); x.fillRect(-w + (i + .5) * 2 * w / 26, -al - sup * (1 - k), u * .28, u * .28); }
  // Frente
  g = x.createLinearGradient(0, -al, 0, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(.75, '#dbe6f5'); g.addColorStop(1, '#9fb4d0');
  x.fillStyle = g; x.beginPath(); x.moveTo(-s, -al); x.lineTo(s, -al); x.lineTo(s * .95, -al * .06); x.lineTo(-s * .95, -al * .06); x.fill();
  x.fillStyle = '#0b45d9'; x.beginPath(); x.moveTo(-s, -al); x.lineTo(s, -al); x.lineTo(s * .985, -al * .77); x.lineTo(-s * .985, -al * .77); x.fill();
  x.fillStyle = PLACA; x.fillRect(-s, -al - u * .1, 2 * s, u * .8);
  x.fillStyle = '#fff'; const e = encaja(x, String(numero), an * .3, al * .145); x.font = fuente(e.px); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  x.fillText(String(numero), -s * .86 + e.izq, -al * .957 + e.sube);
  x.fillStyle = `rgba(3,9,22,${1 - luz})`; x.fillRect(-s * 1.05, -al - sup * 2, s * 2.1, al + sup * 2.1);
  x.restore();
}
function poyete(x, W, H, d, t) {
  const u = W / 100, historia = d.arriba > 0, yPie = H - d.abajo - (PIE + (historia ? 0 : 5)) * u;
  const yAgua = Math.round(yPie - (historia ? 13 : 5) * u), an = 74 * u, yB = yAgua - 5 * u, al = yB - d.arriba - (historia ? 26 : 25) * u;
  const l = capa('poyete', W, H, () => {}), c = l.getContext('2d');
  const enc = [.5, .8, 1.1, 1.4].map((k) => parpadeo(t, k)), sala = (enc[0] + enc[1] + enc[2] + enc[3]) / 4;
  let g = c.createLinearGradient(0, 0, 0, yAgua); g.addColorStop(0, '#030814'); g.addColorStop(1, '#0c2a66');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // Grada desenfocada
  const r = azar(11); for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(${120 + r() * 120},${160 + r() * 80},255,${(.03 + r() * .09) * (.4 + .6 * sala)})`; const q = (.6 + r() * 1.6) * u; c.beginPath(); c.arc(r() * W, d.arriba + r() * (yAgua - d.arriba), q, 0, TAU); c.fill(); }
  const yF = Math.max(3 * u, d.arriba - 13 * u);
  [[12, .34], [38, .1], [62, -.1], [88, -.34]].forEach(([X, ang], i) => { haz(c, X * u, yF, -ang + Math.sin(t * .5 + i) * .02, H * .75, 34 * u, 'rgba(90,150,255,.30)', enc[i]); foco(c, X * u, yF, 13 * u, enc[i]); });
  // Muro y bordillo
  c.fillStyle = '#0a1c3d'; c.fillRect(0, yB, W, yAgua - yB); c.fillStyle = `rgba(150,190,255,${.12 + .4 * sala})`; c.fillRect(0, yB, W, u * .7);
  c.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 25; i++) c.fillRect(i * 4 * u, yB, u * .25, yAgua - yB);
  const n = Number(d.calle);
  if (n > 0) unPoyete(c, u, 50 * u - an * 1.12, yB, an * .94, al * .9, n - 1, .16 + .2 * sala);
  if (n < 9) unPoyete(c, u, 50 * u + an * 1.12, yB, an * .94, al * .9, n + 1, .16 + .2 * sala);
  unPoyete(c, u, 50 * u, yB, an, al, d.calle, .2 + .8 * sala);
  const k = tramo(t, 1.45, 1.75);
  c.save(); c.globalAlpha = .1 + .9 * k; c.fillStyle = TINTA; dosLineas(c, d, 50 * u - an * .43, yB - al * .72, an * .86, al * .64); c.restore();
  c.textAlign = 'right'; c.fillStyle = `rgba(255,255,255,${.3 + .7 * k})`; const e = encaja(c, d.prueba.toUpperCase(), an * .58, al * .1); c.font = fuente(e.px); c.fillText(d.prueba.toUpperCase(), 50 * u + an * .43, yB - al * .935 + e.sube); c.textAlign = 'left';
  const des = t > 1.4 && t < 1.75 ? (1 - (t - 1.4) / .35) * .75 : 0; // destello de la salida
  if (des) { c.fillStyle = `rgba(225,240,255,${des})`; c.fillRect(0, 0, W, H); }
  x.drawImage(agua(l, { modo: 1, t, linea: yAgua / H, fuerza: 1 + 1.6 * tramo(t, 1.4, 1.8) * (1 - tramo(t, 2, 4)), luz: .15 + .85 * sala, tinte: [.5, .72, 1] }), 0, 0);
  velo(x, W, H, yPie, u, '2,8,24', .76);
  const s = `${d.piscina} M`; x.fillStyle = `rgba(255,255,255,${.35 + .65 * sala})`; x.textAlign = 'center'; x.font = fuente(5 * u); if (!historia) x.fillText(s, 50 * u, 9.5 * u); else x.fillText(s, 50 * u, d.arriba + 5 * u); x.textAlign = 'left';
  pie(x, d, W, yPie, '#fff', `Calle ${d.calle}`);
}

// --- Podio: las cifras, en volumen, de pie en el escalón ---
const METAL = { 1: ['#fff3b0', '#ffc91f', '#b87900', '#5c3900'], 2: ['#f6f9fc', '#a9b7c8', '#66768a', '#2f3946'], 3: ['#ffc797', '#cf7434', '#87400f', '#401c06'] };
function escalon(x, u, X, Y, AN, H, num, pro) {
  let g = x.createLinearGradient(0, Y, 0, H); g.addColorStop(0, pro ? '#1b4bd0' : '#122f7e'); g.addColorStop(1, '#061236');
  x.fillStyle = g; x.fillRect(X, Y, AN, H - Y);
  x.fillStyle = pro ? '#e9f1ff' : '#7f97c9'; x.beginPath(); x.moveTo(X + 2.2 * u, Y - 3 * u); x.lineTo(X + AN - 2.2 * u, Y - 3 * u); x.lineTo(X + AN, Y); x.lineTo(X, Y); x.fill();
  x.fillStyle = pro ? METAL[num][1] : 'rgba(255,255,255,.25)'; x.fillRect(X, Y, AN, 1.1 * u);
}
function podio(x, W, H, d, t) {
  const u = W / 100, historia = d.arriba > 0, n = Number(d.puesto), M = METAL[n], yPie = H - d.abajo - (PIE + (historia ? 0 : 5)) * u;
  const Y = yPie - (historia ? 27 : 17) * u, X = 14 * u, AN = 72 * u;
  let g = x.createRadialGradient(50 * u, Y - 20 * u, 5 * u, 50 * u, Y - 20 * u, H * .75); g.addColorStop(0, '#1d4fd6'); g.addColorStop(.5, '#0a2473'); g.addColorStop(1, '#030a24');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const luz = tramo(t, .1, .7);
  for (const [px, a] of [[-4, -.42], [22, -.16], [78, .16], [104, .42]]) haz(x, px * u, -4 * u, a + Math.sin(t * .8 + px) * .05, H * .85, 46 * u, 'rgba(150,190,255,.26)', luz);
  // El orden real del podio es 2 · 1 · 3: a cada lado va el vecino que toca, más alto o más bajo.
  const lado = { 1: [[2, 10], [3, 15]], 2: [null, [1, -11]], 3: [[1, -15], null] }[n];
  lado.forEach((v, i) => { if (v) escalon(x, u, i ? X + AN : X - AN, Y + v[1] * u, AN, H, v[0], false); });
  escalon(x, u, X, Y, AN, H, n, true);
  const cara = yPie - Y - 8.5 * u; x.save(); g = x.createLinearGradient(0, Y, 0, Y + cara); g.addColorStop(0, M[0]); g.addColorStop(1, M[1]); x.fillStyle = g; linea(x, String(n), X, Y + 3.2 * u, AN, cara, .5, 1.25); x.restore();
  // Cifras: cae primero la línea de abajo y encima la otra
  const yA = d.arriba + (historia ? 16 : 20) * u, AL = Y - 1.5 * u - yA, hueco = 1.6 * u, h = (AL - hueco) / 2, prof = 2.6 * u, [a, b] = partes(d);
  [[b, yA + h + hueco, .45, 1], [a, yA, 1.05, 0]].forEach(([s, y, ini, abajo]) => {
    const k = (t - ini) / .95; if (k <= 0) return;
    const yy = y - (1 - rebote(k)) * (y + h + 10 * u);
    if (abajo) { x.fillStyle = `rgba(3,10,36,${.45 * rebote(k)})`; x.beginPath(); x.ellipse(50 * u, Y - 1.4 * u, 34 * u, 1.5 * u, 0, 0, TAU); x.fill(); }
    const pasos = Math.max(6, Math.round(prof / 2)); for (let i = pasos; i > 0; i--) { x.save(); x.translate(prof * i / pasos * .55, -prof * i / pasos * .55); x.fillStyle = i === pasos ? M[3] : M[2]; linea(x, s, 18 * u, yy, 63 * u, h, .5); x.restore(); }
    g = x.createLinearGradient(0, yy, 0, yy + h); g.addColorStop(0, M[0]); g.addColorStop(.5, M[1]); g.addColorStop(.53, M[0]); g.addColorStop(1, M[1]); x.fillStyle = g; linea(x, s, 18 * u, yy, 63 * u, h, .5);
  });
  // Confeti: sale de los dos lados y cae
  const r = azar(29), col = [PLACA, '#ffffff', '#ff4d6d', '#35d0ff', M[1]];
  for (let i = 0; i < 170; i++) {
    const lat = r() < .5 ? -1 : 1, vx = (.25 + r() * 1.05) * 62 * u, vy = (1.3 + r()) * H * .52, ini = 1.9 + r() * 1.5, q = t - ini, tam = (1 + r() * 1.5) * u, giro = r() * TAU, c = col[Math.floor(r() * 5)], fr = 1.4;
    if (q <= 0) continue;
    const f = (1 - Math.exp(-fr * q)) / fr, px = (lat < 0 ? -3 * u : W + 3 * u) - lat * vx * f + Math.sin(q * 3 + giro) * 2 * u, py = H * .66 - vy * f + H * .2 * (q - f);
    if (py > H + 3 * u) continue;
    x.save(); x.translate(px, py); x.rotate(giro + q * 2.6); x.scale(1, Math.cos(q * 6 + giro)); x.fillStyle = c; x.fillRect(-tam / 2, -tam * .3, tam, tam * .6); x.restore();
  }
  velo(x, W, H, yPie, u, '3,10,36', .92);
  cabeza(x, d, W, d.arriba + (historia ? 0 : 6) * u, '#fff'); pie(x, d, W, yPie, '#fff', ['Oro', 'Plata', 'Bronce'][n - 1]);
}

// --- Marcador: panel de LED donde corre el crono ---
const reloj = (tiempo, k) => { // mismas cifras que el tiempo final, contando desde cero
  const n = Number(tiempo.replace(/\D/g, '')), m = tiempo.match(/^(?:(\d+):)?(\d+),(\d+)$/), total = (Number(m[1] ?? 0) * 60 + Number(m[2])) * 100 + Number(m[3]);
  if (k >= 1 || !n) return tiempo;
  const c = Math.floor(total * k), mm = Math.floor(c / 6000), ss = Math.floor(c / 100) % 60, cc = String(c % 100).padStart(2, '0');
  return m[1] === undefined ? `${String(Math.floor(c / 100)).padStart(m[2].length, '0')},${cc}` : `${String(mm).padStart(m[1].length, '0')}:${String(ss).padStart(2, '0')},${cc}`;
};
function marcador(x, W, H, d, t) {
  const cols = 168, F = cols / 120, a = W / cols, filas = Math.round(H / a), T = Math.round(d.arriba / a / F), B = Math.round(d.abajo / a / F);
  const l = capa('marcador', cols, filas, () => {}), c = l.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0a0f16'; c.fillRect(0, 0, cols, filas); c.scale(F, F); // se compone en una rejilla de 120
  const fin = t >= 3, visto = !fin || t > 4.4 || Math.floor((t - 3) / .23) % 2 === 0, y0 = T + (T ? 0 : 7), yF = filas / F - B - (B ? 0 : 7);
  const txt = (s, X, Y, AN, AL, color, lado = 0) => { c.fillStyle = color; c.save(); c.textAlign = 'left'; const e = encaja(c, s, AN, AL); c.font = fuente(e.px); const w = c.measureText(s).width; c.fillText(s, X + (AN - w) * lado, Y + e.sube); c.restore(); };
  txt(d.prueba.toUpperCase(), 6, y0, 74, 12, PLACA); txt(`${d.piscina} M`, 80, y0, 34, 12, PLACA, 1);
  c.fillStyle = '#1d5cff'; c.fillRect(6, y0 + 16, 108, 2);
  const yN = yF - 40, d2 = { ...d, tiempo: reloj(d.tiempo, entre((t - .3) / 2.7)) };
  if (visto) { c.fillStyle = fin ? '#ffffff' : '#ffb000'; dosLineas(c, d2, 6, y0 + 23, 108, yN - y0 - 28); }
  c.fillStyle = '#1d5cff'; c.fillRect(6, yN, 108, 2);
  const nom = (d.nombre || 'Tu nombre').toUpperCase(); txt(String(d.calle), 6, yN + 6, 12, 13, PLACA); txt(nom, 20, yN + 6, 94, 13, '#ffffff');
  if (d.puntos && fin) txt(`${d.puntos} PTS`, 72, yN + 25, 42, 11, '#35d0ff', 1);
  if (d.logro && t > 3.3 && (t > 4.6 || Math.floor(t * 5) % 2)) txt('MÍNIMA', 20, yN + 22.5, 48, 13.5, '#38ff7a');
  else if (!d.logro) txt((d.detalle || 'Final').toUpperCase(), 20, yN + 26, 48, 9, '#7f93ad');
  x.imageSmoothingEnabled = false; x.drawImage(l, 0, 0, W, filas * a);
  x.imageSmoothingEnabled = true;
  x.drawImage(capa('rejilla', W, H, (q) => { // máscara: deja pasar la luz solo por los puntos
    q.fillStyle = '#04070b'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-out';
    q.beginPath(); for (let f = 0; f < filas; f++) for (let i = 0; i < cols; i++) { const X = (i + .5) * a, Y = (f + .5) * a; q.moveTo(X + a * .42, Y); q.arc(X, Y, a * .42, 0, TAU); } q.fill();
  }), 0, 0);
  x.save(); x.globalCompositeOperation = 'lighter'; x.imageSmoothingQuality = 'high'; x.globalAlpha = .34; x.drawImage(l, 0, 0, W, filas * a);
  const p = capa('brillo', 30, Math.round(30 * filas / cols), () => {}), q = p.getContext('2d'); q.drawImage(l, 0, 0, p.width, p.height); x.globalAlpha = .4; x.drawImage(p, 0, 0, W, filas * a); x.restore();
  const u = W / 100; x.save(); x.fillStyle = '#8fa3bd'; x.font = `700 ${2.8 * u}px Texto, sans-serif`; x.textAlign = 'left';
  const yT = B ? H - d.abajo + 3.5 * u : H - 2.6 * u; x.fillText(recorta(x, [d.logro && d.detalle, d.logro].filter(Boolean).join(' · '), 72 * u), 5 * u, yT);
  if (d.firma) { x.textAlign = 'right'; x.font = fuente(3.6 * u); x.fillText(d.firma, 95 * u, yT); } x.restore();
}

// --- Burbujas: bajo el agua, con rayos de sol ---
function burbuja(x, X, Y, R, k = 1) {
  const g = x.createRadialGradient(X - R * .25, Y - R * .3, R * .1, X, Y, R); g.addColorStop(0, `rgba(255,255,255,${.05 * k})`); g.addColorStop(.72, `rgba(170,230,255,${.13 * k})`); g.addColorStop(.93, `rgba(225,250,255,${.75 * k})`); g.addColorStop(1, 'rgba(225,250,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, TAU); x.fill();
  x.fillStyle = `rgba(255,255,255,${.9 * k})`; x.beginPath(); x.ellipse(X - R * .38, Y - R * .42, R * .2, R * .11, -.7, 0, TAU); x.fill();
}
function burbujas(x, W, H, d, t) {
  const u = W / 100, historia = d.arriba > 0, yPie = H - d.abajo - (PIE + (historia ? 0 : 5)) * u, l = capa('burbujas', W, H, () => {}), c = l.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#22a7d8'); g.addColorStop(.35, '#0a66b8'); g.addColorStop(.75, '#053a86'); g.addColorStop(1, '#021d4f'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // Una cortina de burbujas sube y va dejando ver el tiempo
  const y0 = d.arriba + (historia ? 15 : 20) * u, AL = yPie - 6 * u - y0, frente = yPie + 12 * u - (yPie + 24 * u - y0) * tramo(t, .5, 2.5);
  c.save(); c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 40; i++) c.lineTo(i * W / 40, frente + Math.sin(i * 1.1 + t * 5) * 2.4 * u + Math.sin(i * .37 - t * 3) * 3 * u); c.lineTo(W, H); c.clip();
  c.fillStyle = 'rgba(1,24,66,.4)'; c.save(); c.translate(1.1 * u, 1.5 * u); dosLineas(c, d, 6 * u, y0, 88 * u, AL); c.restore();
  const b = c.createLinearGradient(0, y0, 0, y0 + AL); b.addColorStop(0, '#ffffff'); b.addColorStop(1, '#bfeaff'); c.fillStyle = b; dosLineas(c, d, 6 * u, y0, 88 * u, AL); c.restore();
  x.drawImage(agua(l, { modo: 2, t, fuerza: .5 + 2.6 * tramo(t, .3, 1) * (1 - tramo(t, 2, 4)), luz: 1, tinte: [.5, .85, 1] }), 0, 0);
  const r = azar(41);
  if (t < 3.2) for (let i = 0; i < 90; i++) { const px = r() * W, R = (.6 + r() ** 3 * 4.6) * u, dy = (r() - .4) * 15 * u; burbuja(x, px + Math.sin(t * 4 + i) * u, frente + dy, R, 1 - tramo(t, 2.4, 3.2)); }
  for (let i = 0; i < 34; i++) { const px = r() * W, R = (.5 + r() ** 3 * 4) * u, v = (.1 + R / u * .025) * H, py = H * 1.1 - ((v * t + r() * H * 1.2) % (H * 1.2)); burbuja(x, px + Math.sin(t * 2 + i) * 1.4 * u, py, R, R > 2.6 * u ? .55 : .9); }
  cabeza(x, d, W, d.arriba + (historia ? 0 : 6) * u, '#fff'); pie(x, d, W, yPie, '#fff');
}

// --- Atardecer: piscina exterior desde el poyete, con las corcheras hasta el fondo ---
function atardecer(x, W, H, d, t) {
  const u = W / 100, historia = d.arriba > 0, yPie = H - d.abajo - (PIE + (historia ? 0 : 5)) * u, yH = Math.round(yPie - (historia ? 24 : 15) * u);
  const l = capa('atardecer', W, H, () => {}), c = l.getContext('2d'), sube = sale(t / 3);
  let g = c.createLinearGradient(0, 0, 0, yH); g.addColorStop(0, '#f0476b'); g.addColorStop(.45, '#ff8a5c'); g.addColorStop(1, '#ffe0a0'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const R = 37 * u, yS = yH - R * .55 + (1 - sube) * 30 * u;
  g = c.createRadialGradient(50 * u, yS, R * .6, 50 * u, yS, R * 2.6); g.addColorStop(0, 'rgba(255,240,190,.75)'); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(0, 0, W, yH);
  c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(50 * u, yS, R, 0, TAU); c.fill();
  // Horizonte: árboles, sombrillas y la torre de saltos
  const r = azar(5); c.fillStyle = '#8d2f55'; c.beginPath(); c.moveTo(0, yH); for (let i = 0; i <= 50; i++) c.lineTo(i * 2 * u, yH - (3.2 + 2 * Math.sin(i * .8) + r() * 2.4) * u * (.55 + Math.abs(i - 25) / 28)); c.lineTo(W, yH); c.fill();
  // Cifras a contraluz, que salen del agua
  const y0 = d.arriba + (historia ? 15 : 20) * u, AL = (yH + 0 * u - y0) / .985; c.save(); c.beginPath(); c.rect(0, 0, W, yH); c.clip(); c.translate(0, (1 - sale((t - .5) / 2.3)) * (AL + 4 * u)); c.fillStyle = '#2a0b3d'; dosLineas(c, d, 7 * u, y0, 86 * u, AL); c.restore();
  x.drawImage(agua(l, { modo: 1, t, linea: yH / H, fuerza: 1.1 + 1.4 * (1 - tramo(t, 1.5, 4)), luz: 1, tinte: [.86, .62, .82] }), 0, 0);
  // Corcheras en perspectiva, de lejos a cerca
  const fuga = yH + .4 * u, col = ['#e5243b', '#ffffff', '#1558e0'];
  for (const k of [-3.1, -1, 1, 3.1]) for (let i = 90; i >= 0; i--) {
    const z = 1 + i * .06 + i * i * .0022, s = 1 / z, px = 50 * u + k * 47 * u * s, py = fuga + (H - fuga) * 1.08 * s + Math.sin(t * 2.2 + z * 1.7 + k) * 1.1 * u * s, R2 = 3 * u * s;
    if (px < -5 * u || px > W + 5 * u) continue;
    const co = col[z > 9 ? 0 : Math.floor(i / 5) % 2 ? 1 : 2];
    x.fillStyle = 'rgba(42,11,61,.35)'; x.beginPath(); x.ellipse(px + R2 * .3, py + R2 * .7, R2 * 1.15, R2 * .5, 0, 0, TAU); x.fill();
    x.fillStyle = co; x.beginPath(); x.ellipse(px, py, R2, R2 * .8, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,225,170,.5)'; x.beginPath(); x.ellipse(px, py - R2 * .35, R2 * .6, R2 * .25, 0, 0, TAU); x.fill();
  }
  velo(x, W, H, yPie, u, '42,11,61', .92);
  cabeza(x, d, W, d.arriba + (historia ? 0 : 6) * u, '#2a0b3d'); pie(x, d, W, yPie, '#fff3cf');
}

const ESCENAS = { fondo, poyete, podio, marcador, burbujas, atardecer };
export function pintarCartel(lienzo, d, t = FIJA) {
  const escena = ESCENAS[d.estilo];
  if (!escena) return dibujar(lienzo, { ...d, color: d.estilo, t });
  const { ancho: W } = d, H = d.arriba + d.alto + d.abajo;
  if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
  const x = lienzo.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalAlpha = 1; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  escena(x, W, H, d, t);
}
