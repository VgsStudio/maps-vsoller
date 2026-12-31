import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, getFirstEncodableVideoCodec } from 'mediabunny';
import { QUADROS, FPS } from './cena.js';
export class SemSuporte extends Error {}
/** Renderiza no próprio aparelho. Nada é enviado. */
export async function gerarVideo(cena, mapa, progresso, sinal) {
  if (!('VideoEncoder' in window)) throw new SemSuporte();
  let trava; try { trava = await navigator.wakeLock?.request('screen'); } catch { /* opcional */ }
  try {
    for (const [W, H, taxa] of [[1080, 1920, 12e6], [720, 1280, 6e6]]) {
      const codec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1'], { width: W, height: H, bitrate: taxa });
      if (!codec) continue;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d', { alpha: false });
      const saida = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
      const fonte = new CanvasSource(cv, { codec, bitrate: taxa, keyFrameInterval: 2 });
      saida.addVideoTrack(fonte, { frameRate: FPS }); await saida.start();
      for (let f = 0; f < QUADROS; f++) {
        if (sinal?.aborted) { await saida.cancel(); throw new DOMException('cancelado', 'AbortError'); }
        cena.desenhar(ctx, W, H, f, mapa);
        await fonte.add(f / FPS, 1 / FPS);
        if (f % 3 === 0) { progresso(f / QUADROS); await new Promise(r => setTimeout(r)); }
      }
      await saida.finalize(); progresso(1);
      return { blob: new Blob([saida.target.buffer], { type: 'video/mp4' }), W, H, codec };
    }
    throw new SemSuporte();
  } finally { trava?.release?.(); }
}
