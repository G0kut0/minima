// Dibuja el cartel en un canvas. Todo son proporciones del ancho, así que vale
// lo mismo para Instagram (1080 px) que para un A3 a 300 ppp (3508 px).
const COLORES = {
  placa: { fondo: '#ffd60a', tinta: '#07121f', franja: '#07121f', sobre: '#ffd60a' },
  agua: { fondo: '#0b45d9', tinta: '#ffffff', franja: '#ffffff', sobre: '#0b45d9' },
  noche: { fondo: '#07121f', tinta: '#ffd60a', franja: '#ffd60a', sobre: '#07121f' },
};
export const fuente = (px) => `900 ${px}px Cartel, Impact, sans-serif`;

// Mayor tamaño con el que el texto cabe en ancho x alto. Devuelve el tamaño y sus medidas reales.
export function encaja(x, texto, ancho, alto) {
  x.font = fuente(1000);
  const m = x.measureText(texto);
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const k = Math.min(ancho / w, alto / h);
  return { px: 1000 * k, sube: m.actualBoundingBoxAscent * k, alto: h * k, izq: m.actualBoundingBoxLeft * k };
}
export function pinta(x, texto, izq, arriba, ancho, alto) {
  const e = encaja(x, texto, ancho, alto);
  x.font = fuente(e.px);
  x.fillText(texto, izq + e.izq, arriba + e.sube);
  return e.alto;
}

export function dibujar(lienzo, { ancho, alto, color, prueba, piscina, tiempo, nombre, detalle, puntos, logro, firma, arriba = 0, abajo = 0, t = 9 }) {
  const entra = (a) => (1 - Math.min(1, Math.max(0, (t - a) / .6))) ** 3; // 1: fuera; 0: en su sitio
  const c = COLORES[color] ?? COLORES.placa;
  lienzo.width = ancho; lienzo.height = arriba + alto + abajo;
  const x = lienzo.getContext('2d');
  const u = ancho / 100, m = 6 * u, util = ancho - 2 * m;
  x.fillStyle = c.fondo; x.fillRect(0, 0, ancho, lienzo.height);
  // En una historia, Instagram tapa los extremos con sus botones: ahí solo va color.
  x.fillStyle = c.franja; x.fillRect(0, arriba + alto - 1, ancho, abajo + 1);
  x.translate(0, arriba);
  x.textBaseline = 'alphabetic';

  // Franja inferior, con nombre y datos
  const franja = 27 * u, yF = alto - franja;
  x.fillStyle = c.franja; x.fillRect(0, yF, ancho, franja);

  // Cabecera: prueba y piscina
  x.fillStyle = c.tinta;
  const cab = 8.5 * u;
  pinta(x, prueba.toUpperCase(), m, m, util * .7, cab);
  const dcha = `${piscina} M`;
  const e = encaja(x, dcha, util * .25, cab);
  x.font = fuente(e.px);
  x.textAlign = 'right'; x.fillText(dcha, ancho - m, m + e.sube); x.textAlign = 'left';
  x.fillRect(m, m + cab + 3 * u, util, 1.2 * u);

  // El tiempo, en dos líneas que llenan todo el ancho
  const [entero, cent] = tiempo.split(',');
  const y0 = m + cab + 7.5 * u, hueco = 4 * u;
  const libre = yF - y0 - 3 * u;
  const COMA = .2; // lo que la coma baja de la línea, en proporción a la altura de las cifras
  const linea = (libre - hueco) / (2 + COMA);
  // Se estira en horizontal o vertical lo justo para llenar el bloque, como una letra de cartel.
  for (const [i, t] of [entero, ',' + cent].entries()) {
    x.font = fuente(1000);
    const cifras = x.measureText('0123456789');
    const med = x.measureText(t);
    const w = med.actualBoundingBoxLeft + med.actualBoundingBoxRight;
    x.save();
    x.beginPath(); x.rect(0, y0 - u, ancho, yF - y0 + u); x.clip();
    const sy = linea / cifras.actualBoundingBoxAscent;
    const sx = Math.min(util / w, sy * 1.6);
    // La primera línea va a la izquierda y las centésimas a la derecha, para que el bloque llene la caja.
    x.translate((i ? ancho - m - w * sx : m) + (i ? 1 : -1) * entra(.3 + i * .25) * ancho, y0 + i * (linea + hueco) + linea);
    x.scale(sx, sy);
    x.fillText(t, med.actualBoundingBoxLeft, 0);
    x.restore();
  }

  // Pie
  x.globalAlpha = 1 - entra(1);
  x.fillStyle = c.sobre;
  pinta(x, (nombre || 'Tu nombre').toUpperCase(), m, yF + 4 * u, util * .74, 9 * u);
  x.font = `700 ${2.9 * u}px Texto, sans-serif`;
  if (detalle) x.fillText(recorta(x, detalle, util * .74), m, yF + 17.5 * u);
  if (logro) x.fillText(recorta(x, logro, util * .74), m, yF + 21.8 * u);
  if (puntos) {
    x.textAlign = 'right';
    x.font = fuente(11 * u); x.fillText(String(puntos), ancho - m, yF + 12.4 * u);
    x.font = `700 ${2.9 * u}px Texto, sans-serif`; x.fillText('puntos', ancho - m, yF + 17.5 * u);
    x.textAlign = 'left';
  }
  if (firma) { x.textAlign = 'right'; x.font = fuente(3.6 * u); x.fillText(firma, ancho - m, yF + 21.8 * u); x.textAlign = 'left'; }
}
export function recorta(x, t, w) {
  if (x.measureText(t).width <= w) return t;
  while (t && x.measureText(t + '…').width > w) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}
