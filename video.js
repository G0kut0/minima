// Convierte el cartel animado en un MP4 dentro del navegador, fotograma a fotograma: no depende de lo rápido que vaya el móvil.
import { pintarCartel, DURACION } from './escenas.js?v=a0ecb86b';
import { mp4 } from './mp4.js?v=a0ecb86b';

const FPS = 30;
// Cede el turno a la página. Con setTimeout, un navegador en segundo plano tardaría un segundo por fotograma.
const canal = new MessageChannel(); let sigue;
canal.port1.onmessage = () => sigue();
const respiro = () => new Promise((r) => { sigue = r; canal.port2.postMessage(0); });
const ajustes = (width, height) => ({ codec: 'avc1.640028', width, height, bitrate: 10e6, framerate: FPS, avc: { format: 'avc' } });
export const sePuede = async (ancho, alto) => {
  try { return 'VideoEncoder' in window && (await VideoEncoder.isConfigSupported(ajustes(ancho, alto))).supported; } catch { return false; }
};

// d: datos del cartel. avance(0..1) se llama durante el proceso; si devuelve false, se cancela y el resultado es null.
export async function crearVideo(d, avance) {
  const lienzo = document.createElement('canvas'), total = DURACION * FPS, ancho = d.ancho, alto = d.arriba + d.alto + d.abajo;
  const fotogramas = []; let avcC, fallo;
  const cod = new VideoEncoder({
    output(trozo, meta) {
      if (meta?.decoderConfig?.description) { const b = meta.decoderConfig.description; avcC = new Uint8Array(b.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b.slice(0)); }
      const datos = new Uint8Array(trozo.byteLength); trozo.copyTo(datos);
      fotogramas.push({ datos, clave: trozo.type === 'key', orden: Math.round(trozo.timestamp * FPS / 1e6) });
    },
    error(e) { fallo = e; },
  });
  try {
    cod.configure(ajustes(ancho, alto));
    for (let i = 0; i < total; i++) {
      if (fallo) throw fallo;
      pintarCartel(lienzo, d, i / FPS);
      const f = new VideoFrame(lienzo, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      cod.encode(f, { keyFrame: i % FPS === 0 }); f.close();
      // Deja respirar a la página y no acumula más de unos pocos fotogramas en memoria.
      do { await respiro(); } while (cod.encodeQueueSize > 3 && !fallo);
      if (avance((i + 1) / total) === false) return null;
    }
    await cod.flush();
    if (fallo) throw fallo;
    if (!avcC || fotogramas.length !== total) throw new Error('Vídeo incompleto');
    return mp4({ ancho, alto, fps: FPS, avcC, fotogramas });
  } finally {
    if (cod.state !== 'closed') cod.close();
    lienzo.width = lienzo.height = 0;
  }
}
