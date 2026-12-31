import { km } from './geo.js';
import { dataLocal } from './parse.js';
const H = 36e5;

/** Casa do ano: visitas marcadas "Home"; sem isso, o lugar com mais horas entre 0h e 5h. */
export function acharCasa(visitas, fuso) {
  const soma = (lista, peso) => {
    const g = new Map();
    for (const v of lista) {
      const k = v.p.map(x => x.toFixed(3)).join();
      const o = g.get(k) ?? { p: v.p, h: 0 }; o.h += peso(v); g.set(k, o);
    }
    return [...g.values()].sort((a, b) => b.h - a.h)[0];
  };
  const casa = visitas.filter(v => v.casa);
  if (casa.length) return soma(casa, v => v.fim - v.ini)?.p ?? null;
  const noite = v => { let n = 0; for (let t = v.ini; t < v.fim && n < 400; t += H) if (dataLocal(t, fuso).getUTCHours() < 5) n++; return n; };
  const m = soma(visitas, noite);
  return m?.h > 0 ? m.p : soma(visitas, v => v.fim - v.ini)?.p ?? null;
}

function limpar(P) {
  // 1) espinhos: vai e volta em velocidade impossível
  for (let mudou = true; mudou;) {
    mudou = false; const o = [];
    for (let i = 0; i < P.length; i++) {
      const a = o.at(-1), b = P[i], c = P[i + 1];
      if (a && c) {
        const ab = km(a.p, b.p), bc = km(b.p, c.p), ac = km(a.p, c.p), v = (d, x, y) => d / Math.max((y.t - x.t) / H, .005);
        if (ab > .6 && ab + bc > 4 * ac + .6 && (v(ab, a, b) > 130 || v(bc, b, c) > 130)) { mudou = true; continue; }
      }
      o.push(b);
    }
    P = o;
  }
  // 2) grupos de pontos falsos: salto rápido demais para ser carro e curto demais para ser voo
  for (let i = 1; i < P.length;) {
    const a = P[i - 1], b = P[i], d = km(a.p, b.p);
    if (d > 8 && d < 150 && d / Math.max((b.t - a.t) / H, .01) > 150) {
      let j = i;
      while (j + 1 < P.length && P[j + 1].t - b.t < 3 * H && km(P[j].p, P[j + 1].p) < 8) j++;
      if (j + 1 < P.length && P[j + 1].t - b.t < 3 * H) { P.splice(i, j - i + 1); continue; }
    }
    i++;
  }
  return P;
}

/** Uma viagem = sair de casa e voltar. Devolve tudo que o vídeo precisa. */
export function montar(d, ano) {
  const noAno = t => dataLocal(t, d.fuso).getUTCFullYear() === ano;
  const V = d.visitas.filter(v => noAno(v.ini) || noAno(v.fim));
  let brutos = d.pontos.filter(x => noAno(x.t));
  // Visitas viram pontos de parada: cobrem buracos do trajeto.
  const extra = V.flatMap(v => [{ t: v.ini, p: v.p }, { t: v.fim, p: v.p }]).filter(x => noAno(x.t));
  const casa = acharCasa(V, d.fuso) ?? brutos[0]?.p;
  if (!casa) return { ano, casa: null, viagens: [], km: 0, dias: 0 };
  // Dentro de uma visita, a oscilação do GPS vira um ponto só.
  let vi = 0;
  brutos = brutos.map(x => {
    while (vi < V.length - 1 && V[vi + 1].ini <= x.t) vi++;
    const v = V[vi];
    return v && v.ini <= x.t && v.fim >= x.t && km(v.p, x.p) < 1.5 ? { t: x.t, p: v.p } : x;
  });
  let P = [...brutos, ...extra].sort((a, b) => a.t - b.t).map(x => (km(x.p, casa) < .25 ? { t: x.t, p: casa } : x));
  P = limpar(P);
  const L = [];
  for (const x of P) {
    const u = L.at(-1);
    if (u && x.p === casa && u.p === casa) { if (L.at(-2)?.p === casa) L[L.length - 1] = x; else L.push(x); continue; }
    if (u && x.p !== casa && km(u.p, x.p) < .12) continue;
    L.push(x);
  }
  const viagens = [], dias = new Map(); let cur = L.length ? [L[0]] : [];
  const fechar = () => {
    let k = 0, longe = 0, f = casa;
    cur.forEach((x, i) => {
      if (i) k += km(cur[i - 1].p, x.p);
      const r = km(casa, x.p); if (r > longe) { longe = r; f = x.p; }
    });
    // Destino = parada mais longa na parte distante da viagem (não o aeroporto).
    let maior = 0; const a = cur[0].t, b = cur.at(-1).t;
    for (const v of V) if (v.ini >= a && v.fim <= b && km(casa, v.p) > longe * .5 && v.fim - v.ini > maior) { maior = v.fim - v.ini; f = v.p; }
    if (k >= 1) viagens.push({ pts: cur, km: k, longe, fim: f });
  };
  for (const x of L.slice(1)) {
    const u = cur.at(-1), dia = dataLocal(u.t, d.fuso).toISOString().slice(0, 10);
    dias.set(dia, (dias.get(dia) ?? 0) + km(u.p, x.p));
    cur.push(x);
    if (x.p === casa) { fechar(); cur = [x]; }
  }
  if (cur.length > 1) fechar();
  return { ano, casa, viagens, km: viagens.reduce((s, v) => s + v.km, 0), dias: [...dias.values()].filter(k => k >= 1).length };
}
