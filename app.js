import { leerTiempo, escribirTiempo, puntos, comprobar, columna, nombrePrueba } from './calculo.js?v=d5423875';
import { dibujar } from './cartel.js?v=d5423875';
import { CONFIG } from './config.js?v=d5423875';

const { campeonatos, base } = await (await fetch(new URL('datos.json?v=d5423875', import.meta.url))).json();
const $ = (s) => document.querySelector(s);
const f = $('#calculadora'), g = $('#hacer-cartel');
const DIA = 864e5;
const hoy = new Date().toLocaleDateString('sv'); // AAAA-MM-DD en hora local
const fecha = (iso) => new Date(iso + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const el = (etiqueta, clase, texto) => { const n = document.createElement(etiqueta); if (clase) n.className = clase; if (texto) n.textContent = texto; return n; };

// Recuerda lo último que se buscó, solo en este navegador.
const guardado = (() => { try { return JSON.parse(localStorage.getItem('minima')) ?? {}; } catch { return {}; } })();
// Los enlaces de las tablas llegan con ?prueba=L100 o ?anio=2010. Solo se aceptan esas claves.
// Un resultado compartido llega detrás de #, que el navegador no manda al servidor.
const enlace = new URLSearchParams(location.search);
for (const [k, v] of new URLSearchParams(location.hash.slice(1))) enlace.set(k, v);
for (const k of ['prueba', 'anio', 'sexo', 'piscina', 'tiempo']) if (enlace.has(k)) guardado[k] = enlace.get(k);
// Lo que viene de fuera solo entra si es una opción que existe; si no, se queda el valor de la página.
for (const form of [f, g]) for (const [k, v] of Object.entries(guardado)) {
  const campo = form.elements.namedItem(k);
  if (!campo || typeof v !== 'string') continue;
  const opciones = campo instanceof RadioNodeList ? [...campo] : campo.options && [...campo.options];
  if (opciones ? opciones.some((o) => o.value === v) : campo.type === 'text') campo.value = opciones ? v : v.slice(0, campo.maxLength);
}
// Al llegar desde la página de una prueba, el tiempo que hubiera era de otra: se pone uno de unos 500 puntos.
if (enlace.has('prueba') && !enlace.has('tiempo')) {
  const b = base[f.elements.piscina.value][f.elements.sexo.value][f.elements.prueba.value];
  if (b) f.elements.tiempo.value = escribirTiempo(Math.round(b * 2 ** (1 / 3)));
}

let ultimo = null;

function plazo(c) {
  const quedan = Math.round((new Date(c.hasta + 'T12:00') - new Date(hoy + 'T12:00')) / DIA);
  if (quedan < 0) return 'El plazo para hacer la marca ya ha terminado.';
  const cuando = quedan === 0 ? 'hoy es el último día' : quedan === 1 ? 'queda 1 día' : `quedan ${quedan} días`;
  return `Vale una marca hecha entre el ${fecha(c.desde)} y el ${fecha(c.hasta)}: ${cuando}.`;
}

function fila({ campeonato: c, minima, diferencia, conseguida }, d) {
  const li = el('li', conseguida ? 'fila si' : 'fila');
  const izq = el('div'), der = el('div', 'lado');
  izq.append(el('h3', '', c.nombre), el('p', '', `${c.lugar}, ${c.fechas}`));
  if (minima === null) {
    izq.append(el('p', 'dice', `No hay mínima de ${nombrePrueba(d.prueba)} en este campeonato.`));
  } else {
    const i = columna(c, d.anio), otra = d.piscina === 50 ? 25 : 50;
    izq.append(
      el('p', 'dice', `Mínima: ${escribirTiempo(minima)} en ${d.piscina}\u00a0m, o ${escribirTiempo(c.minimas[otra][d.sexo][d.prueba][i])} en ${otra}\u00a0m`),
      el('p', '', plazo(c)));
    if (c.nota && !conseguida) izq.append(el('p', '', c.nota));
    der.append(el('div', 'cifra', (diferencia ? (conseguida ? '−' : '+') : '') + escribirTiempo(Math.abs(diferencia))),
      el('p', 'dice', conseguida ? (diferencia ? 'Tienes la mínima y te sobra' : 'Mínima clavada') : 'Te falta para la mínima'));
  }
  const p = el('p'), a = el('a', '', 'Ver todas las mínimas');
  a.href = new URL(`${c.id}/`, import.meta.url); a.setAttribute('aria-label', `Ver todas las mínimas: ${c.nombre}`); p.append(a); izq.append(p);
  li.append(izq, der);
  return li;
}

function calcular() {
  const e = f.elements;
  const d = { sexo: e.sexo.value, anio: Number(e.anio.value), prueba: e.prueba.value, piscina: Number(e.piscina.value), tiempo: leerTiempo(e.tiempo.value) };
  const aviso = $('#aviso'), record = base[d.piscina][d.sexo][d.prueba];
  // Más de un 15 % por debajo del récord del mundo: casi seguro que falta el minuto.
  const imposible = d.tiempo && record && d.tiempo < record * .85;
  const mal = !d.tiempo || imposible;
  aviso.classList.toggle('mal', Boolean(mal));
  aviso.textContent = imposible ? `Eso es mucho más rápido que el récord del mundo. ¿Falta el minuto? Escríbelo así: 1:02,45.`
    : mal ? 'Escribe el tiempo así: 58,32 o 1:02,45.' : 'Minutos, segundos y centésimas: 1:02,45.';
  e.tiempo.setAttribute('aria-invalid', String(Boolean(mal)));
  $('#salida').hidden = mal;
  if (mal) return;

  const res = comprobar(campeonatos.filter((c) => c.inicio >= hoy), d);
  const pts = puntos(base, d.piscina, d.sexo, d.prueba, d.tiempo);
  const si = res.filter((r) => r.conseguida);
  $('#pts').textContent = pts ?? '–';
  $('#pts-nota').textContent = pts === null ? 'World Aquatics no puntúa los 100 estilos en piscina de 50 m'
    : `puntos World Aquatics (tabla ${CONFIG.tablaPuntos[d.piscina]})`;
  $('#lista').replaceChildren(...res.map((r) => fila(r, d)));
  $('#vacio').hidden = res.length > 0;
  $('#resumen').textContent = `${escribirTiempo(d.tiempo)} en ${nombrePrueba(d.prueba)}: tienes la mínima de ${si.length} de ${res.length} campeonatos.`;
  ultimo = { ...d, pts, si };
  pintar();
}

export function datosCartel(ancho, alto, firma) {
  const e = g.elements, logro = ultimo.si[0]?.campeonato;
  return {
    ancho, alto, firma, color: e.color.value, prueba: nombrePrueba(ultimo.prueba), piscina: ultimo.piscina,
    tiempo: escribirTiempo(ultimo.tiempo), nombre: e.nombre.value.trim(), detalle: e.detalle.value.trim(), puntos: ultimo.pts,
    logro: logro ? `Mínima · Cto. de España ${logro.nombre}` : '',
  };
}
const historia = () => g.elements.formato.value === 'historia';
const paraInstagram = () => ({ ...datosCartel(1080, historia() ? 1420 : 1350, CONFIG.nombre), ...(historia() && { arriba: 250, abajo: 250 }) });
function pintar() { if (ultimo) dibujar($('#lienzo'), paraInstagram()); }

export const avisar = (t = 'No se ha podido crear el archivo. Prueba en un ordenador o cierra otras pestañas.') => { $('#aviso-cartel').textContent = t; };
const archivo = (final) => `cartel-${nombrePrueba(ultimo.prueba)}-${escribirTiempo(ultimo.tiempo)}`.replace(/[\s:,]/g, '-') + final;
export function descargar(blob, final) {
  const a = el('a'); a.href = URL.createObjectURL(blob);
  a.download = archivo(final);
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  avisar('Cartel descargado.');
}
function bajar() {
  const l = document.createElement('canvas');
  dibujar(l, paraInstagram());
  l.toBlob((b) => (b ? descargar(b, historia() ? '-historia.png' : '.png') : avisar()), 'image/png');
}

// Abre el menú de compartir del móvil (Instagram, WhatsApp…). El archivo se crea sin esperas porque Safari
// solo deja compartir justo después del toque.
function comoArchivo() {
  const l = document.createElement('canvas');
  dibujar(l, paraInstagram());
  const bytes = Uint8Array.from(atob(l.toDataURL('image/png').split(',')[1]), (c) => c.charCodeAt(0));
  return new File([bytes], archivo(historia() ? '-historia.png' : '.png'), { type: 'image/png' });
}
const compartir = $('#compartir');
compartir.hidden = !navigator.canShare?.({ files: [new File([''], 'cartel.png', { type: 'image/png' })] });
compartir.addEventListener('click', async () => {
  if (!ultimo) return;
  try { await navigator.share({ files: [comoArchivo()] }); }
  catch (e) { if (e.name !== 'AbortError') avisar('No se ha podido abrir el menú de compartir. Descarga el cartel y súbelo desde la app.'); }
});

$('#compartir-resultado').addEventListener('click', async () => {
  if (!ultimo) return;
  const url = new URL('./', import.meta.url);
  url.hash = new URLSearchParams({ prueba: ultimo.prueba, tiempo: escribirTiempo(ultimo.tiempo), piscina: ultimo.piscina, sexo: ultimo.sexo, anio: ultimo.anio });
  const marca = `${escribirTiempo(ultimo.tiempo)} en ${nombrePrueba(ultimo.prueba)}`, n = ultimo.si.length;
  const text = n ? `Con ${marca} hay mínima para ${n === 1 ? '1 campeonato' : `${n} campeonatos`} de España.` : `Esto es lo que falta para la mínima con ${marca}.`;
  const nota = $('#nota-resultado');
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) await navigator.share({ text, url: url.href });
    else { await navigator.clipboard.writeText(`${text} ${url.href}`); nota.textContent = 'Enlace copiado. Pégalo donde quieras.'; }
  } catch (e) { if (e.name !== 'AbortError') nota.textContent = 'No se ha podido compartir. Haz una captura de pantalla.'; }
});

function guardar() {
  const o = {};
  for (const form of [f, g]) for (const [k, v] of new FormData(form)) o[k] = v;
  try { localStorage.setItem('minima', JSON.stringify(o)); } catch { /* navegación privada: no se recuerda */ }
}
f.addEventListener('input', () => { calcular(); guardar(); });
g.addEventListener('input', () => { pintar(); guardar(); });
f.addEventListener('submit', (ev) => { ev.preventDefault(); f.elements.tiempo.blur(); $('#salida').scrollIntoView(); });
g.addEventListener('submit', (ev) => { ev.preventDefault(); bajar(); });

calcular();
await Promise.all([document.fonts.load('900 100px Cartel', '0Á'), document.fonts.load('700 30px Texto', 'aá')]);
pintar();
