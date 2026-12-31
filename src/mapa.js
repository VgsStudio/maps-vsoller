import { CONFIG } from './config.js';
const ZMAX = 8, T = 256;
const nova = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export class Mapa {
  blocos = new Map(); fonte = 0; falhas = 0; tmp = nova(1, 1);
  nivel(W, larg) { return Math.max(1, Math.min(ZMAX, Math.ceil(Math.log2(W / (T * larg)) - .25))); }
  janela(cx, cy, larg, W, H) {
    const z = this.nivel(W, larg), n = 2 ** z, alt = larg * H / W;
    return { z, n, x0: Math.floor((cx - larg / 2) * n), x1: Math.floor((cx + larg / 2) * n), y0: Math.max(0, Math.floor((cy - alt / 2) * n)), y1: Math.min(n - 1, Math.floor((cy + alt / 2) * n)) };
  }
  async #baixar(z, x, y) {
    for (let i = this.fonte; i < CONFIG.mapas.length; i++) {
      try {
        const r = await fetch(CONFIG.mapas[i].replace('{z}', z).replace('{x}', x).replace('{y}', y));
        if (!r.ok) throw 0;
        const b = await createImageBitmap(await r.blob());
        if (i > this.fonte) this.fonte = i; // não insiste numa fonte que está fora do ar
        return b;
      } catch { /* próxima fonte */ }
    }
    return null;
  }
  /** Mais claro e com o mar menos saturado, para as linhas aparecerem. */
  #tratar(b) {
    const c = nova(T, T), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(b, 0, 0, T, T); const d = x.getImageData(0, 0, T, T), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const v = [0, 1, 2].map(k => Math.min(1, (a[i + k] / 255) ** .8 * 1.22));
      const mar = Math.max(0, Math.min(1, (v[2] - v[0] - .08) / .2)), m = (v[0] + v[1] + v[2]) / 3 * (1 - mar * .34);
      for (let k = 0; k < 3; k++) a[i + k] = 255 * (v[k] * (1 - mar * .34) * (1 - .18 * mar) + m * .18 * mar);
    }
    x.putImageData(d, 0, 0); b.close?.(); return c;
  }
  async carregar(janelas, progresso = () => {}) {
    const fila = new Map();
    for (const j of janelas) for (let x = j.x0; x <= j.x1; x++) for (let y = j.y0; y <= j.y1; y++) {
      const X = ((x % j.n) + j.n) % j.n, k = `${j.z}/${X}/${y}`;
      if (!this.blocos.has(k)) fila.set(k, [j.z, X, y]);
    }
    const f = [...fila]; let feito = 0; this.falhas = 0;
    const um = async () => {
      for (let q; (q = f.pop());) {
        const b = await this.#baixar(...q[1]);
        if (b) this.blocos.set(q[0], this.#tratar(b)); else this.falhas++;
        progresso(++feito / fila.size);
      }
    };
    await Promise.all(Array.from({ length: 8 }, um));
    return { total: fila.size, falhas: this.falhas };
  }
  desenhar(ctx, W, H, cx, cy, larg) {
    const j = this.janela(cx, cy, larg, W, H), nx = j.x1 - j.x0 + 1, ny = j.y1 - j.y0 + 1, t = this.tmp;
    if (t.width !== nx * T || t.height !== ny * T) { t.width = nx * T; t.height = ny * T; }
    const x = t.getContext('2d'); x.fillStyle = '#1d3a55'; x.fillRect(0, 0, t.width, t.height);
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      const X = (((j.x0 + a) % j.n) + j.n) % j.n, y = j.y0 + b, k = this.blocos.get(`${j.z}/${X}/${y}`);
      if (k) { x.drawImage(k, a * T, b * T); continue; }
      for (let s = 1; s <= j.z; s++) { // enquanto não chega, usa um nível mais aberto
        const p = this.blocos.get(`${j.z - s}/${X >> s}/${y >> s}`), l = T >> s; if (!l) break;
        if (p) { x.drawImage(p, (X % 2 ** s) * l, (y % 2 ** s) * l, l, l, a * T, b * T, T, T); break; }
      }
    }
    const e = W / larg; // px por unidade de mundo
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#1d3a55'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(t, (j.x0 / j.n - cx) * e + W / 2, (j.y0 / j.n - cy) * e + H / 2, nx / j.n * e, ny / j.n * e);
  }
}
