import { useEffect, useRef } from 'react';
import { QUADROS, FPS } from './cena.js';
import { mapa, calmo } from './base.js';
/** Toca a cena num canvas, em laço. Sem cena, fica o fundo. */
export function Tocador({ cena, rotulo }) {
  const canvas = useRef(null), ini = useRef(null);
  useEffect(() => {
    if (!cena) return;
    const cv = canvas.current, ctx = cv.getContext('2d', { alpha: false }); let ult = -1, vis = true, id;
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }); io.observe(cv);
    const passo = t => {
      ini.current ??= t; const f = calmo ? QUADROS - 1 : Math.max(0, Math.floor((t - ini.current) / 1000 * FPS)) % (QUADROS + 30);
      if (vis && f !== ult && f < QUADROS) { cena.desenhar(ctx, cv.width, cv.height, f, mapa); ult = f; }
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => { cancelAnimationFrame(id); io.disconnect(); };
  }, [cena]);
  return <canvas ref={canvas} width="540" height="960" role="img" aria-label={rotulo} />;
}
