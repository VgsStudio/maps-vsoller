import { km, merc, porKm } from './geo.js';
import { dataLocal } from './parse.js';
import { cidadePerto } from './cidades.js';
import { CONFIG } from './config.js';
export const FPS = 30, DUR = 28, QUADROS = FPS * DUR;
const INI = .7, FIM = 23.2, MINKM = 150;
const CORES = ['#ff7f21', '#2dd4bf', '#d946ef', '#facc15', '#38bdf8', '#f43f5e', '#a3e635', '#ffaac8', '#818cf8', '#34e16e', '#b266ff', '#ffd9a0', '#00c2ff', '#ff5c3c'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const nf = x => Math.round(x).toLocaleString('pt-BR');
const suave = x => x * x * (3 - 2 * x) * .6 + x * .4;

/** Prepara tudo uma vez; depois `desenhar(ctx, W, H, quadro)` é puro e serve para prévia e vídeo. */
export function criarCena(r, { cidades = [], fuso, esconderCasa = true, titulo, marca = CONFIG.site }) {
  const { casa } = r, pk = porKm(casa[0]);
  // Privacidade: perto de casa, as linhas terminam num ponto arredondado (~4 km), nunca na porta.
  const disf = casa.map(v => Math.round(v / .04) * .04);
  // O raio é medido do ponto disfarçado: medido da casa, as pontas formariam um círculo com ela no centro.
  const u = p => merc(esconderCasa && km(p, disf) < 6 ? disf : p), CU = merc(esconderCasa ? disf : casa);
  const ordem = [...r.viagens].sort((a, b) => b.longe - a.longe);
  let grandes = ordem.filter(v => v.longe >= 40).slice(0, 14);
  if (!grandes.length) grandes = ordem.slice(0, 8);
  const G = new Set(grandes); let nb = 0, voo = 0;
  const vs = r.viagens.map((v, i) => {
    const xy = [u(v.pts[0].p)], ac = [0], w = [0], t = [v.pts[0].t];
    for (let j = 1; j < v.pts.length; j++) {
      const a = v.pts[j - 1], b = v.pts[j], h = km(a.p, b.p), B = u(b.p), A = xy.at(-1), k0 = ac.at(-1), w0 = w.at(-1);
      if (h > 200) { // salto longo sem pontos no meio: voo (ou trecho sem GPS), desenhado em curva
        const bow = [.07, .07, .1, .1, .14, .14][voo++ % 6], C = [(A[0] + B[0]) / 2 - (B[1] - A[1]) * bow, (A[1] + B[1]) / 2 + (B[0] - A[0]) * bow];
        for (let k = 1; k <= 40; k++) { const q = k / 40, i1 = 1 - q; xy.push([0, 1].map(z => i1 * i1 * A[z] + 2 * q * i1 * C[z] + q * q * B[z])); ac.push(k0 + h * q); w.push(w0 + 110 * q); t.push(b.t); }
      } else { xy.push(B); ac.push(k0 + h); w.push(w0 + h); t.push(b.t); }
    }
    const g = G.has(v);
    return { xy, ac, w, t, km: v.km, longe: v.longe, fim: v.fim, g, cor: g ? CORES[nb++ % CORES.length] : `hsl(${i * 222.5 % 360} 85% 62%)` };
  });
  // Tempo: viagens grandes ganham destaque; as locais dividem o resto.
  const loc = vs.filter(v => !v.g), gr = vs.filter(v => v.g), tot = FIM - INI, tl = loc.length ? (gr.length ? Math.min(7, 1.5 + loc.length * .06) : tot) : 0;
  const pg = v => Math.max(1, Math.min(2.2, Math.sqrt(v.longe) / 9)), sg = gr.reduce((s, v) => s + pg(v), 0) || 1, sl = loc.reduce((s, v) => s + Math.sqrt(v.km), 0) || 1;
  let tt = INI, kk = 0;
  for (const v of vs) { v.d = v.g ? pg(v) / sg * (tot - tl) : Math.sqrt(v.km) / sl * tl; v.t0 = tt; tt += v.d; v.k0 = kk; kk += v.km; }
  // Câmera (proporção fixa 9:16)
  const AR = 16 / 9;
  const enq = P => {
    let a = [9, 9], b = [-9, -9]; for (const p of P) for (const i of [0, 1]) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); }
    const l = Math.min(1, Math.max((b[0] - a[0]) / .74, (b[1] - a[1]) / .54 / AR, MINKM * pk));
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .05 * l, Math.log(l)];
  };
  const LOCAL = enq([CU]), TUDO = enq(vs.flatMap(v => v.xy).concat([CU])), alvo = [];
  for (const v of gr) v.cam = enq([...v.xy, CU]);
  for (let f = 0; f < QUADROS; f++) {
    const s = f / FPS;
    if (s < .25) alvo.push([LOCAL[0], LOCAL[1], LOCAL[2] + .7]);
    else if (s >= FIM) alvo.push(TUDO);
    else { const v = vs.find(v => v.t0 <= s + .12 && s + .12 < v.t0 + v.d); alvo.push(v?.g ? v.cam : LOCAL); }
  }
  const ker = Array.from({ length: 81 }, (_, i) => Math.exp(-.5 * ((i - 40) / 11) ** 2)), ks = ker.reduce((a, b) => a + b);
  const cam = alvo.map((_, f) => { const o = [0, 0, 0]; ker.forEach((k, i) => { const a = alvo[Math.max(0, Math.min(QUADROS - 1, f + i - 40))]; for (let z = 0; z < 3; z++) o[z] += a[z] * k / ks; }); if (f / FPS > FIM) o[2] -= .05 * Math.min(1, (f / FPS - FIM) / 4.8); return { x: o[0], y: o[1], l: Math.exp(o[2]) }; });
  // Rótulos: cidade de casa + destino de cada viagem grande
  const rot = [], vistos = new Set(), lados = ['r', 'l', 'b', 't'];
  const addR = (p, t, op) => { const c = cidadePerto(p, cidades, op); if (c && !vistos.has(c.nome)) { vistos.add(c.nome); rot.push({ n: c.nome, q: merc(c.p), t }); } };
  addR(casa, 0, { exata: false });
  for (const v of [...gr].sort((a, b) => b.longe - a.longe)) {
    const f = u(v.fim), i = v.xy.findIndex(p => Math.hypot(p[0] - f[0], p[1] - f[1]) < 9 * pk);
    addR(v.fim, v.t0 + v.d * Math.max(0, i < 0 ? .5 : v.w[i] / v.w.at(-1)));
  }
  const vis = new Map(rot.map(l => [l, { a: 0, lado: null }]));
  const med = document.createElement('canvas').getContext('2d');
  const caixa = (l, lado, x, y, w) => ({ r: [x - 8, y - 22, x + 22 + w, y + 22], l: [x - 22 - w, y - 22, x + 8, y + 22], t: [x - w / 2, y - 56, x + w / 2, y + 8], b: [x - w / 2, y - 8, x + w / 2, y + 56] })[lado];
  const bate = (a, L) => L.some(b => a[0] < b[2] + 6 && a[2] > b[0] - 6 && a[1] < b[3] + 2 && a[3] > b[1] - 2);
  const layout = []; // calculado uma vez, em unidades de 1080x1920
  function prepararRotulos() {
    med.font = '700 34px Overpass, Arial'; for (const l of rot) l.w = med.measureText(l.n).width;
    for (let f = 0; f < QUADROS; f++) {
      const c = cam[f], e = 1080 / c.l, B = [], q = [];
      for (const l of rot) {
        const o = vis.get(l), x = (l.q[0] - c.x) * e + 540, y = (l.q[1] - c.y) * e + 960; let ok = null;
        if (f / FPS >= l.t) for (const s of o.lado ? [o.lado, ...lados] : lados) { const b = caixa(l, s, x, y, l.w); if (b[0] > 14 && b[2] < 1066 && b[1] > 350 && b[3] < 1800 && !bate(b, B)) { ok = s; B.push(b); break; } }
        if (ok && (o.a < .05 || ok === o.lado)) { o.lado = ok; o.a = Math.min(1, o.a + .14); } else o.a = Math.max(0, o.a - .25);
        q.push([o.a, o.lado]);
      }
      layout.push(q);
    }
  }
  const TIT = titulo || CONFIG.titulo(r.ano);
  return {
    r, cam, grandes: gr, titulo: TIT,
    janelas(mapa, W, H) { const j = []; for (let f = 0; f < QUADROS; f += 4) j.push(mapa.janela(cam[f].x, cam[f].y, cam[f].l, W, H)); return j; },
    desenhar(ctx, W, H, f, mapa) {
      if (!layout.length) prepararRotulos();
      f = Math.max(0, Math.min(QUADROS - 1, f | 0));
      const s = f / FPS, c = cam[f], k = W / 1080, e = 1080 / c.l;
      ctx.setTransform(1, 0, 0, 1, 0, 0); mapa.desenhar(ctx, W, H, c.x, c.y, c.l);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const X = p => [(p[0] - c.x) * e + 540, (p[1] - c.y) * e + 960];
      let cab = null, kmAt = s >= FIM ? r.km : 0, mes = 0, cur = null; const feitas = [];
      for (const v of vs) {
        if (s < v.t0) break; const q = (s - v.t0) / v.d; let n = v.xy.length, ponta = null;
        if (q < 1) {
          const m = (v.g ? suave(q) : q) * v.w.at(-1); let j = 1; while (j < v.w.length - 1 && v.w[j] <= m) j++;
          const z = Math.max(0, Math.min(1, (m - v.w[j - 1]) / (v.w[j] - v.w[j - 1] || 1)));
          ponta = [0, 1].map(i => v.xy[j - 1][i] * (1 - z) + v.xy[j][i] * z); n = j;
          const parc = v.ac[j - 1] * (1 - z) + v.ac[j] * z; kmAt = v.k0 + parc; mes = dataLocal(v.t[j], fuso).getUTCMonth(); cab = ponta; cur = v.g ? parc : null;
        }
        feitas.push([v, n, ponta]);
      }
      ctx.lineJoin = ctx.lineCap = 'round';
      for (const g of [false, true]) for (const [v, n, ponta] of feitas) {
        if (v.g !== g) continue; ctx.beginPath(); let a = X(v.xy[0]); ctx.moveTo(...a);
        for (let i = 1; i < n; i++) { const b = X(v.xy[i]); if (i < n - 1 && Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) < 1) continue; ctx.lineTo(...b); a = b; }
        if (ponta) ctx.lineTo(...X(ponta));
        ctx.strokeStyle = '#121212'; ctx.lineWidth = g ? 12 : 6; ctx.stroke(); ctx.strokeStyle = v.cor; ctx.lineWidth = g ? 7.5 : 3.6; ctx.stroke();
      }
      const gd = ctx.createLinearGradient(0, 0, 0, 430); gd.addColorStop(0, '#0008'); gd.addColorStop(1, '#0000'); ctx.fillStyle = gd; ctx.fillRect(0, 0, 1080, 430);
      const bola = (x, y, R) => { ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(x, y, R * 1.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); };
      const txt = (t, x, y, font, al, borda = 6) => { ctx.font = font; ctx.textAlign = al; ctx.lineWidth = borda; ctx.strokeStyle = '#141414'; ctx.strokeText(t, x, y); ctx.fillStyle = '#fff'; ctx.fillText(t, x, y); };
      if (cab) bola(...X(cab), 14);
      const B = []; ctx.textBaseline = 'middle';
      rot.forEach((l, i) => {
        const [a, lado] = layout[f][i]; if (a < .02) return; const [x, y] = X(l.q); B.push(caixa(l, lado, x, y, l.w)); ctx.globalAlpha = a; bola(x, y, 7);
        const [tx, ty, al] = { r: [x + 17, y, 'left'], l: [x - 17, y, 'right'], t: [x, y - 34, 'center'], b: [x, y + 34, 'center'] }[lado]; txt(l.n, tx, ty, '700 34px Overpass, Arial', al); ctx.globalAlpha = 1;
      });
      if (cur != null) {
        const [x, y] = X(cab), t = `+${nf(cur)} km`; ctx.font = '700 34px Overpass, Arial'; const w = ctx.measureText(t).width;
        const o = [[x + 24, y - 38], [x + 24, y + 40], [x - 24 - w, y - 38], [x - 24 - w, y + 40], [x - w / 2, y + 75], [x - w / 2, y - 75]].find(([a, b]) => a > 14 && a + w < 1066 && b > 370 && !bate([a, b - 20, a + w, b + 20], B));
        if (o) txt(t, ...o, '700 34px Overpass, Arial', 'left');
      }
      ctx.textBaseline = 'alphabetic';
      txt(`${nf(kmAt)} km`, 540, 165, '900 108px Overpass, Arial', 'center', 10);
      txt(s < FIM ? `${MESES[mes]} ${r.ano}` : `${nf(r.viagens.length)} ${r.viagens.length === 1 ? 'saída' : 'saídas'} em ${r.ano}`, 540, 232, '700 46px Overpass, Arial', 'center');
      txt(TIT, 540, 310, '700 62px "Noto Serif", Georgia, serif', 'center', 8);
      if (marca) txt(marca, 540, 1840, '700 40px Overpass, Arial', 'center');
      txt('Imagem: NASA Blue Marble', 1056, 1896, '500 22px Overpass, Arial', 'right', 3);
    },
  };
}
export const carregarFontes = () => Promise.all(['900 108px Overpass', '700 34px Overpass', '500 22px Overpass', '700 62px "Noto Serif"'].map(f => document.fonts.load(f, 'ãçé 0123')));
