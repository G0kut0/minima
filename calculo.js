// Lógica pura, sin DOM: la usan el navegador, el generador de páginas y las pruebas.
export const ESTILOS = { L: 'libre', E: 'espalda', B: 'braza', M: 'mariposa', X: 'estilos' };
export const PRUEBAS = ['L50', 'L100', 'L200', 'L400', 'L800', 'L1500', 'E50', 'E100', 'E200',
  'B50', 'B100', 'B200', 'M50', 'M100', 'M200', 'X100', 'X200', 'X400'];
export const nombrePrueba = (p) => `${p.slice(1)} ${ESTILOS[p[0]]}`;

// Acepta 58,32 · 58.32 · 1:02,45 · 1.02.45 · 1 02 45 · 58 (segundos justos). Devuelve centésimas o null.
export function leerTiempo(texto) {
  const partes = String(texto).trim().split(/[^\d]+/).filter(Boolean);
  if (!partes.length || partes.length > 3 || !/^[\d\s:.,'"′″]+$/.test(String(texto).trim())) return null;
  let min = 0, seg, cent = '0';
  if (partes.length === 3) [min, seg, cent] = partes;
  else if (partes.length === 2 && /:/.test(texto)) [min, seg] = partes;
  else if (partes.length === 2) [seg, cent] = partes;
  else [seg] = partes;
  if (cent.length > 2 || Number(seg) > 59 && Number(min) > 0) return null;
  const c = (Number(min) * 60 + Number(seg)) * 100 + Number(cent.padEnd(2, '0'));
  return c > 0 ? c : null;
}

export function escribirTiempo(c) {
  const m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60, r = String(c % 100).padStart(2, '0');
  return m ? `${m}:${String(s).padStart(2, '0')},${r}` : `${s},${r}`;
}

// Puntos World Aquatics: 1000 · (base / tiempo)³, sin decimales.
export function puntos(base, piscina, sexo, prueba, tiempo) {
  const b = base[piscina][sexo][prueba];
  return b ? Math.floor(1000 * (b / tiempo) ** 3 + 1e-9) : null;
}

export function columna(c, anio) {
  if (c.excluye && anio >= c.excluye[0] && anio <= c.excluye[1]) return -1;
  return c.columnas.findIndex(([a, b]) => anio >= a && anio <= b);
}

// Campeonatos a los que puede ir por edad. diferencia <= 0: tiene la mínima.
export function comprobar(campeonatos, { sexo, anio, prueba, piscina, tiempo }) {
  return campeonatos.flatMap((c) => {
    const i = columna(c, anio);
    if (i < 0) return [];
    const minima = c.minimas[piscina][sexo][prueba]?.[i] ?? null;
    if (minima === null) return [{ campeonato: c, minima, diferencia: null, conseguida: false }];
    return [{ campeonato: c, minima, diferencia: tiempo - minima, conseguida: tiempo <= minima }];
  });
}
