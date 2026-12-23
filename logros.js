// Escenas que cuentan algo más que un tiempo: lo que has mejorado, lo que te falta, tu club y tu jornada entera.
import { fuente, encaja, pinta, recorta } from './cartel.js?v=a0ecb86b';
import { TINTA, PLACA, TAU, PIE, entre, tramo, sale, azar, capa, linea, dosLineas, cabeza, pie, velo, nadador } from './pincel.js?v=a0ecb86b';
import { agua } from './agua.js?v=a0ecb86b';
import { leerTiempo, escribirTiempo } from './calculo.js?v=a0ecb86b';

const base = (W, H, d) => { const u = W / 100, historia = d.arriba > 0; return { u, historia, yPie: H - d.abajo - (PIE + (historia ? 0 : 5)) * u, y0: d.arriba + (historia ? 0 : 6) * u }; };
const letra = (x, s, X, Y, px, alinea = 'left') => { x.font = `700 ${px}px Texto, sans-serif`; x.textAlign = alinea; x.fillText(s, X, Y); x.textAlign = 'left'; };

// --- Mejora: la marca de antes se tacha y la diferencia entra de golpe ---
export function mejora(x, W, H, d, t) {
  const { u, historia, yPie, y0 } = base(W, H, d), golpe = 2.7;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b45d9'); g.addColorStop(1, '#061c66'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const v = t < golpe ? 0 : Math.exp(-(t - golpe) * 7) * Math.sin((t - golpe) * 60) * 1.6 * u; // sacudida
  x.save(); x.translate(v, v * .6);
  // Estelas de velocidad: corren siempre y se disparan con el golpe
  const r = azar(17); for (let i = 0; i < 46; i++) { const y = r() * H, l = (10 + r() * 45) * u, vel = (50 + r() * 130) * u, X = W + l - ((r() * 2 * W + vel * (t + 1.6 * tramo(t, golpe - .4, golpe + .8))) % (W + 2 * l)); x.fillStyle = `rgba(140,190,255,${.05 + r() * .16})`; x.fillRect(X, y, l, (.2 + r() * .7) * u); }
  // Tres bandas entre la cabecera y el pie: antes, diferencia y ahora
  const yA = y0 + 13 * u, alto = yPie - 5 * u - yA, hA = alto * .19, hD = alto * .45, hN = alto * .22, hueco = (alto - hA - hD - hN) / 2.6;
  const sube = tramo(t, 1.2, 1.8), mezcla = (a, b) => a + (b - a) * sube;
  // La marca de antes empieza grande, se tacha y sube a su sitio
  const an = mezcla(88, 48) * u, al = mezcla(alto * .3, hA * .72), yy = mezcla(yA + alto * .3, yA + hA * .28), X = 6 * u;
  x.globalAlpha = tramo(t, .05, .4) * mezcla(1, .8); x.fillStyle = '#fff'; letra(x, 'Antes', X, yy - 1.6 * u, 3.6 * u);
  const w = linea(x, d.antes, X, yy, an, al);
  x.globalAlpha = 1; x.fillStyle = '#ff4d6d'; const raya = sale((t - .75) / .3); x.save(); x.translate(X - 1.5 * u, yy + al * .56); x.rotate(-.035); x.fillRect(0, -al * .06, (w + 3 * u) * raya, al * .12); x.restore();
  // Ahora: el crono baja desde la marca vieja
  const k = tramo(t, 1.7, golpe), a = leerTiempo(d.antes), b = leerTiempo(d.tiempo), yN = yA + hA + hD + 2 * hueco;
  if (t > 1.6) { x.globalAlpha = tramo(t, 1.6, 1.8); x.fillStyle = '#fff'; letra(x, 'Ahora', X, yN + 2.4 * u, 3.6 * u); linea(x, escribirTiempo(Math.round(a + (b - a) * k)), X, yN + 4.4 * u, 88 * u, hN - 4.4 * u); x.globalAlpha = 1; }
  // Placa amarilla, inclinada, con la diferencia
  if (t > golpe - .16) {
    const q = entre((t - golpe + .16) / .16), e = 1 + (1 - q) * 1.6, yD = yA + hA + hueco;
    x.save(); x.globalAlpha = q; x.translate(50 * u, yD + hD / 2); x.scale(e, e); x.rotate(-.045);
    x.fillStyle = 'rgba(2,10,50,.45)'; x.fillRect(-62 * u, -hD / 2 + 1.6 * u, 126 * u, hD);
    x.fillStyle = PLACA; x.fillRect(-62 * u, -hD / 2, 124 * u, hD);
    x.fillStyle = TINTA; linea(x, `−${d.mejora}`, -43 * u, -hD / 2 + hD * .12, 86 * u, hD * .66, .5, 1.9);
    x.restore();
    // Salpicadura
    const f = azar(23), z = t - golpe; if (z > 0 && z < 2.2) for (let i = 0; i < 90; i++) { const ang = f() * TAU, vel = (30 + f() * 95) * u, q2 = (1 - Math.exp(-2.6 * z)) / 2.6, R = (.3 + f() ** 2 * 1.5) * u, cx = 50 * u + Math.cos(ang) * (40 * u + vel * q2), cy = yD + hD / 2 + Math.sin(ang) * (hD * .45 + vel * q2) + 34 * u * z * z; x.fillStyle = `rgba(205,235,255,${.9 * (1 - z / 2.2)})`; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); }
  }
  x.restore();
  velo(x, W, H, yPie, u, '4,18,72', .5);
  cabeza(x, d, W, y0, '#fff'); pie(x, { ...d, detalle: [d.detalle, d.sube && `+${d.sube} puntos`].filter(Boolean).join(' · ') }, W, yPie, '#fff');
}

// --- Reto: la línea de la mínima cruza la piscina, como la del récord en la tele ---
export function reto(x, W, H, d, t) {
  const { u, historia, yPie, y0 } = base(W, H, d), R = d.reto, c = capa('reto', W, H, () => {}), l = c.getContext('2d');
  l.drawImage(capa('reto-f', W, H, (q) => {
    const g = q.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1597c9'); g.addColorStop(1, '#0a5fa8'); q.fillStyle = g; q.fillRect(0, 0, W, H);
    q.fillStyle = 'rgba(3,28,70,.3)'; q.fillRect(46 * u, 0, 8 * u, H); q.fillRect(-8 * u, 0, 8 * u, H);
  }), 0, 0);
  const z = R?.sobra ? 1 : 0, L = (historia ? 50 : 42) * u, k = tramo(t, .7, 3.2);
  // Con la mínima hecha el nadador va por delante de la línea; si falta, va por detrás. La cifra ocupa el hueco.
  const yNad = z ? y0 + (historia ? 9 : 8) * u + L * .5 : yPie - L * .5 - 1 * u, yLin = z ? yPie - 11 * u : y0 + 18 * u;
  const junto = z ? yNad + L * .5 + 3 * u : yNad - L * .5 - 2 * u, entra = (1 - sale(t / 1.2)) * H * .7, yL = junto + (yLin - junto) * k + entra;
  const yS = yNad + entra + Math.sin(t * 2) * .5 * u;
  // Estela, y corcheras que pasan hacia atrás para que se note que avanza
  const r = azar(3); for (let i = 0; i < 80; i++) { const q = r(), y = yS + L * (.38 + q * .75), X = 50 * u + (r() - .5) * (6 + q * 22) * u + Math.sin(t * 9 + i) * u; l.fillStyle = `rgba(235,250,255,${.34 * (1 - q)})`; l.beginPath(); l.arc(X, y, (.5 + r() * 2.2) * u, 0, TAU); l.fill(); }
  nadador(l, 50 * u, yS, L, t * 4.833, '#03204a', PLACA);
  const paso = 2.6 * u, corre = (t * 20 * u) % (paso * 8), col = ['#e5243b', '#ffffff'];
  for (const X of [15, 85]) for (let i = -8; i * paso < H + paso; i++) { l.fillStyle = 'rgba(2,24,60,.3)'; l.beginPath(); l.ellipse(X * u + .6 * u, i * paso + corre + .8 * u, 1.5 * u, 1.1 * u, 0, 0, TAU); l.fill(); l.fillStyle = col[Math.floor((i + 8) / 4) % 2]; l.beginPath(); l.ellipse(X * u, i * paso + corre, 1.4 * u, 1.05 * u, 0, 0, TAU); l.fill(); }
  x.drawImage(agua(c, { modo: 0, t, fuerza: .8, luz: .8, tinte: [.8, 1, 1.05] }), 0, 0);
  velo(x, W, H, yPie, u, '2,26,66', .9);
  const g2 = x.createLinearGradient(0, y0 + 14 * u, 0, y0 - 4 * u); g2.addColorStop(0, 'rgba(2,38,78,0)'); g2.addColorStop(1, 'rgba(2,38,78,.6)'); x.fillStyle = g2; x.fillRect(0, 0, W, y0 + 14 * u);
  if (R) {
    // La línea, con su rótulo
    const co = z ? '#38ff7a' : PLACA; x.save(); x.globalAlpha = tramo(t, .3, .7);
    x.shadowColor = co; x.shadowBlur = 3 * u; x.fillStyle = co; x.fillRect(0, yL - .7 * u, W, 1.4 * u); x.shadowBlur = 0;
    const s = `MÍNIMA ${R.minima}`, e = encaja(x, s, 60 * u, 4.4 * u); x.font = fuente(e.px); const w = x.measureText(s).width;
    const yR = z ? yL : yL - 7.4 * u; x.fillRect(94 * u - w - 4 * u, yR, w + 4 * u, 7.4 * u); x.fillStyle = TINTA; x.fillText(s, 92 * u - w, yR + 1.5 * u + e.sube); x.restore();
    // La cifra, que crece mientras se abre el hueco
    const arr = Math.min(junto + entra, yL) + 8.5 * u, hC = Math.abs(yL - junto - entra) - 14 * u, n = leerTiempo(R.falta) ?? 0;
    if (hC > 2 * u) { x.save(); x.globalAlpha = entre(hC / (12 * u)); x.shadowColor = 'rgba(1,18,50,.65)'; x.shadowBlur = 3 * u; x.shadowOffsetY = .8 * u; x.fillStyle = '#fff';
    if (n) { letra(x, z ? 'Me sobran' : 'Me faltan', 50 * u, arr - 2 * u, 4.6 * u, 'center'); linea(x, t > 3.2 ? R.falta : escribirTiempo(Math.round(n * k)), 10 * u, arr, 80 * u, hC, .5); }
    else linea(x, '¡CLAVADA!', 8 * u, arr, 84 * u, hC, .5);
    x.restore(); }
  }
  cabeza(x, d, W, y0, '#fff');
  pie(x, { ...d, detalle: R ? [`Mi marca: ${d.tiempo}`, !z && R.hasta && `Plazo: ${R.hasta}`].filter(Boolean).join(' · ') : d.detalle, logro: R ? `Cto. de España ${R.nombre}` : 'Sin mínima en esta prueba para mi edad' }, W, yPie, '#fff');
}

// --- Banderas: los banderines de espalda, con los colores y las letras del club ---
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const luz = (h) => { const [r, g, b] = rgb(h); return (r * .299 + g * .587 + b * .114) / 255; };
const tono = (h, k) => `rgb(${rgb(h).map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join()})`;
function cuerda(x, W, y, comba, n, alto, t, d, letras, k) {
  const an = W * 1.08 / n, X0 = -W * .04, cy = (p) => y + comba * 4 * p * (1 - p), ini = Math.floor((n - letras.length) / 2);
  x.lineWidth = W * .004; x.strokeStyle = tono(d.c1, luz(d.c1) > .5 ? -.7 : .6); x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(X0 + W * 1.08 * i / 40, cy(i / 40)); x.stroke();
  for (let i = 0; i < n; i++) {
    const q = sale((t - k - i * .05) / .5), a = X0 + an * (i + .06), b = X0 + an * (i + .94), ya = cy((i + .06) / n), yb = cy((i + .94) / n);
    const viento = Math.sin(t * 3.1 - i * .75) * .55 + Math.sin(t * 5.3 + i * 1.3) * .25, px = (a + b) / 2 + viento * an * .3, py = (ya + yb) / 2 + alto * q * (1 - Math.abs(viento) * .07);
    const co = i % 2 ? '#ffffff' : d.c2, g = x.createLinearGradient(a, 0, b, 0); g.addColorStop(0, tono(co, -.04)); g.addColorStop(entre(.5 + viento * .4, .1, .9), tono(co, .1)); g.addColorStop(1, tono(co, -.26));
    x.fillStyle = g; x.beginPath(); x.moveTo(a, ya); x.lineTo(b, yb); x.quadraticCurveTo(b + viento * an * .1, (yb + py) / 2, px, py); x.quadraticCurveTo(a + viento * an * .1, (ya + py) / 2, a, ya); x.fill();
    const s = letras[i - ini]; if (!s?.trim() || q < .9) continue;
    x.save(); x.fillStyle = luz(co) > .55 ? TINTA : '#fff'; x.translate((a + b) / 2 + viento * an * .07, (ya + yb) / 2 + alto * .07); x.rotate(viento * -.06); const e = encaja(x, s, an * .52, alto * .4); x.font = fuente(e.px); x.textAlign = 'center'; x.fillText(s, 0, e.sube); x.restore();
  }
}
export function banderas(x, W, H, d, t) {
  const { u, historia, yPie, y0 } = base(W, H, d), claro = luz(d.c1) > .55, yAgua = Math.round(yPie - (historia ? 7 : 3) * u);
  const c = capa('banderas', W, H, () => {}), l = c.getContext('2d');
  const g = l.createRadialGradient(50 * u, H * .42, 0, 50 * u, H * .42, H * .7); g.addColorStop(0, tono(d.c1, .16)); g.addColorStop(1, tono(d.c1, -.38)); l.fillStyle = g; l.fillRect(0, 0, W, H);
  // Luces del techo, desenfocadas
  const r = azar(9); for (let i = 0; i < 16; i++) { l.fillStyle = `rgba(255,255,255,${.03 + r() * .06})`; l.beginPath(); l.arc(r() * W, r() * H * .8, (3 + r() * 9) * u, 0, TAU); l.fill(); }
  if (historia) cuerda(l, W, d.arriba - 17 * u, 5 * u, 15, 10 * u, t, d, [], 0);
  const letras = [...d.club.toUpperCase()], n = Math.max(9, letras.length + (letras.length % 2 ? 0 : 1) + 2), yC = y0 + 12 * u, hB = Math.min(20, 170 / n) * u;
  // El tiempo, con volumen, sube detrás de los banderines
  const yT = yC + hB + 10 * u, AL = yAgua - 3 * u - yT, q = sale((t - .9) / 1.1);
  l.save(); l.globalAlpha = tramo(t, .9, 1.3); l.translate(0, (1 - q) * 30 * u);
  l.fillStyle = claro ? tono(d.c1, -.45) : tono(d.c1, -.6); l.save(); l.translate(.9 * u, 1.1 * u); dosLineas(l, d, 6 * u, yT, 87 * u, AL); l.restore();
  l.fillStyle = claro ? TINTA : '#ffffff'; dosLineas(l, d, 6 * u, yT, 87 * u, AL); l.restore();
  cuerda(l, W, yC, 6 * u, n, hB, t, d, letras, .3);
  x.drawImage(agua(c, { modo: 1, t, linea: yAgua / H, fuerza: 1.2, luz: .8, tinte: [.7, .74, .82] }), 0, 0);
  velo(x, W, H, yPie, u, rgb(d.c1).map((v) => Math.round(v * .16)).join(), .9);
  cabeza(x, d, W, y0, claro ? TINTA : '#fff'); pie(x, d, W, yPie, '#fff');
}

// --- Jornada: cada prueba en su calle ---
export function jornada(x, W, H, d, t) {
  const { u, historia, yPie, y0 } = base(W, H, d), M = d.marcas, n = M.length, yA = y0 + 13 * u, h = (yPie - 4 * u - yA) / n, col = ['#e5243b', '#ffffff', PLACA];
  const c = capa('jornada', W, H, () => {}), l = c.getContext('2d');
  l.drawImage(capa(`jornada-f${n}`, W, H, (q) => {
    q.fillStyle = '#053a86'; q.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) { const g = q.createLinearGradient(0, yA + i * h, 0, yA + (i + 1) * h); g.addColorStop(0, '#0f7fc0'); g.addColorStop(1, '#0a5aa6'); q.fillStyle = g; q.fillRect(0, yA + i * h, W, h); }
  }), 0, 0);
  const pasa = (i) => (t - .3 - i * .38) / 1.25, frente = (i) => -30 * u + 160 * u * tramo(pasa(i), 0, 1);
  for (let i = 0; i < n; i++) { const L = Math.min(h * 1.5, 40 * u), X = frente(i); if (X > W + 40 * u || pasa(i) <= 0) continue; l.save(); l.translate(X, yA + (i + .5) * h); l.rotate(Math.PI / 2); nadador(l, 0, 0, L, t * 9 + i, '#03204a', PLACA); l.restore(); }
  x.drawImage(agua(c, { modo: 0, t, fuerza: .9, luz: .75, tinte: [.8, 1, 1.05] }), 0, 0);
  M.forEach((m, i) => {
    const y = yA + i * h, X = frente(i) - 18 * u; if (pasa(i) <= 0) return;
    // El nadador deja el tiempo escrito a su paso
    x.save(); x.beginPath(); x.rect(0, y, Math.max(0, X), h); x.clip();
    x.shadowColor = 'rgba(1,18,50,.55)'; x.shadowBlur = 2 * u; x.fillStyle = '#fff';
    const al = Math.min(h * .56, 26 * u), yT = y + (h - al) / 2, peq = Math.min(al * .42, 9 * u);
    pinta(x, m.prueba.toUpperCase(), 6 * u, yT, 34 * u, peq);
    const px = Math.min(3.3 * u, h * .19); if (m.puntos) letra(x, `${m.puntos} puntos`, 6 * u, yT + peq + px * 1.5, px);
    if (m.minima) {
      x.font = `700 ${px}px Texto, sans-serif`; const X2 = 6 * u + (m.puntos ? x.measureText(`${m.puntos} puntos`).width + px * .6 : 0), yM = yT + peq + px * .45;
      const e = encaja(x, 'MÍNIMA', 22 * u, px); x.font = fuente(e.px); const w = x.measureText('MÍNIMA').width; x.shadowBlur = 0;
      x.fillStyle = '#38ff7a'; x.fillRect(X2, yM, w + px * .8, px * 1.6); x.fillStyle = TINTA; x.fillText('MÍNIMA', X2 + px * .4, yM + px * .3 + e.sube);
    }
    x.shadowBlur = 2 * u; x.fillStyle = '#fff'; linea(x, m.tiempo, 45 * u, yT, 49 * u, al, 1, 1.3); x.restore();
    if (X < W + 14 * u) { const r = azar(i + 50); for (let j = 0; j < 40; j++) { x.fillStyle = `rgba(240,252,255,${.15 + r() * .5})`; x.beginPath(); x.arc(X + (r() - .5) * 14 * u, y + h * (.14 + r() * .72) + Math.sin(t * 12 + j) * u, (.3 + r() * 1.4) * u, 0, TAU); x.fill(); } }
  });
  for (let i = 0; i <= n; i++) for (let j = 0; j < 42; j++) { const X = (j + .5) * 2.4 * u, y = yA + i * h + Math.sin(t * 2.4 + j * .35 + i) * .3 * u; x.fillStyle = 'rgba(2,24,60,.35)'; x.beginPath(); x.ellipse(X + .3 * u, y + .7 * u, 1.05 * u, 1.1 * u, 0, 0, TAU); x.fill(); x.fillStyle = col[j < 5 || j > 36 ? 0 : Math.floor(j / 4) % 2 ? 1 : 2]; x.beginPath(); x.ellipse(X, y, 1 * u, 1.05 * u, 0, 0, TAU); x.fill(); }
  velo(x, W, H, yPie, u, '2,26,66', .9);
  const min = M.filter((m) => m.minima).length;
  cabeza(x, { ...d, prueba: 'Mis marcas' }, W, y0, '#fff'); pie(x, { ...d, puntos: null, logro: min ? `${min} ${min === 1 ? 'mínima' : 'mínimas'} de campeonato de España` : '' }, W, yPie, '#fff');
}
