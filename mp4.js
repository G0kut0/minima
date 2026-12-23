// Mete fotogramas H.264 ya codificados en un MP4 de una sola pista de vídeo, con el índice delante.
const u8 = (...v) => new Uint8Array(v);
const u16 = (...v) => new Uint8Array(v.flatMap((n) => [n >>> 8 & 255, n & 255]));
const u32 = (...v) => new Uint8Array(v.flatMap((n) => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255]));
const txt = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const junta = (trozos) => { const r = new Uint8Array(trozos.reduce((a, t) => a + t.length, 0)); let i = 0; for (const t of trozos) { r.set(t, i); i += t.length; } return r; };
const caja = (tipo, ...datos) => { const d = junta(datos); return junta([u32(d.length + 8), txt(tipo), d]); };
const MATRIZ = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000);

// fotogramas: [{ datos: Uint8Array, clave: boolean, orden: nº de fotograma al mostrarse }], en orden de codificación
export function mp4({ ancho, alto, fps, avcC, fotogramas }) {
  const ESCALA = fps * 512, PASO = 512, n = fotogramas.length, dur = n * PASO, ms = Math.round(n * 1000 / fps);
  // Si el codificador reordena, cada fotograma dice cuánto se retrasa; nunca negativo.
  const retrasos = fotogramas.map((f, i) => f.orden - i), min = Math.min(...retrasos), hayOrden = retrasos.some((r) => r !== retrasos[0]);
  const claves = fotogramas.flatMap((f, i) => (f.clave ? [i + 1] : []));
  const avc1 = caja('avc1', u8(0, 0, 0, 0, 0, 0), u16(1), new Uint8Array(16), u16(ancho, alto), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), caja('avcC', avcC), caja('colr', txt('nclx'), u16(1, 1, 1), u8(0)));
  const moov = (inicio) => caja('moov',
    caja('mvhd', u32(0, 0, 0, 1000, ms, 0x10000), u16(0x100, 0), u32(0, 0), MATRIZ, new Uint8Array(24), u32(2)),
    caja('trak',
      caja('tkhd', u32(3, 0, 0, 1, 0, ms, 0, 0), u16(0, 0, 0, 0), MATRIZ, u32(ancho * 65536, alto * 65536)),
      caja('mdia',
        caja('mdhd', u32(0, 0, 0, ESCALA, dur), u16(0x55c4, 0)),
        caja('hdlr', u32(0, 0), txt('vide'), new Uint8Array(12), txt('Video\0')),
        caja('minf', caja('vmhd', u32(1), new Uint8Array(8)), caja('dinf', caja('dref', u32(0, 1), caja('url ', u32(1)))),
          caja('stbl', caja('stsd', u32(0, 1), avc1), caja('stts', u32(0, 1, n, PASO)),
            ...(hayOrden ? [caja('ctts', u32(0, n, ...retrasos.flatMap((r) => [1, (r - min) * PASO])))] : []),
            caja('stss', u32(0, claves.length, ...claves)), caja('stsc', u32(0, 1, 1, n, 1)),
            caja('stsz', u32(0, 0, n, ...fotogramas.map((f) => f.datos.length))), caja('stco', u32(0, 1, inicio)))))));
  const ftyp = caja('ftyp', txt('isom'), u32(512), txt('isomiso2avc1mp41'));
  const datos = ftyp.length + moov(0).length + 8;
  return new Blob([ftyp, moov(datos), caja('mdat', ...fotogramas.map((f) => f.datos))], { type: 'video/mp4' });
}
