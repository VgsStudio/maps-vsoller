/**
 * Lê os formatos de exportação do Google e devolve sempre a mesma coisa:
 * { pontos: [{t, p:[lat,lng]}], visitas: [{ini, fim, p, casa}], fuso(t) }   (t em ms)
 *  - iPhone: lista na raiz, coordenadas "geo:-23.5,-46.6"
 *  - Android: { semanticSegments: [...] }, coordenadas "-23.5°, -46.6°"
 *  - Takeout antigo: { timelineObjects: [...] }, coordenadas E7
 */
export class ArquivoInvalido extends Error {}
const coord = s => {
  if (!s) return null;
  if (typeof s === 'object') s = s.latLng ?? '';
  const m = String(s).slice(0, 80).match(/(-?\d+(?:\.\d+)?)°?\s*,\s*(-?\d+(?:\.\d+)?)/);
  return m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180 ? [+m[1], +m[2]] : null;
};
const e7 = o => {
  const a = (o?.latitudeE7 ?? o?.latE7) / 1e7, b = (o?.longitudeE7 ?? o?.lngE7) / 1e7;
  return Math.abs(a) <= 90 && Math.abs(b) <= 180 ? [a, b] : null; // fora da faixa, o laço de blocos do mapa não terminaria
};

export function ler(dados) {
  const pontos = [], visitas = [], fusos = [];
  const tempo = s => {
    const t = Date.parse(s), m = /([+-])(\d\d):?(\d\d)$/.exec(s ?? '');
    if (m && Number.isFinite(t)) fusos.push([t, (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3])]);
    return t;
  };
  const add = (t, p) => { if (p && Number.isFinite(t)) pontos.push({ t, p }); };
  const visita = (a, b, p, tipo) => {
    if (!p || !(b >= a)) return;
    visitas.push({ ini: a, fim: b, p, casa: /home/i.test(tipo ?? '') });
  };
  const segs = Array.isArray(dados) ? dados : dados?.semanticSegments;
  if (Array.isArray(segs)) {
    for (const s of segs) {
      const a = tempo(s.startTime), b = tempo(s.endTime);
      if (s.timelinePath) for (const q of s.timelinePath)
        add(q.time ? tempo(q.time) : a + 6e4 * +(q.durationMinutesOffsetFromStartTime ?? 0), coord(q.point));
      else if (s.visit && +(s.visit.hierarchyLevel ?? 0) === 0) {
        const c = s.visit.topCandidate ?? {};
        visita(a, b, coord(c.placeLocation), c.semanticType);
      }
    }
  } else if (Array.isArray(dados?.timelineObjects)) {
    for (const o of dados.timelineObjects) {
      const v = o.placeVisit, m = o.activitySegment, d = (v ?? m)?.duration;
      if (!d) continue;
      const a = tempo(d.startTimestamp ?? new Date(+d.startTimestampMs).toISOString());
      const b = tempo(d.endTimestamp ?? new Date(+d.endTimestampMs).toISOString());
      if (v) visita(a, b, e7(v.location), v.location?.semanticType);
      else {
        const w = [e7(m.startLocation), ...(m.waypointPath?.waypoints ?? []).map(e7), e7(m.endLocation)].filter(Boolean);
        w.forEach((p, i) => add(a + (b - a) * (w.length > 1 ? i / (w.length - 1) : 0), p));
      }
    }
  } else throw new ArquivoInvalido('formato');
  if (!pontos.length && !visitas.length) throw new ArquivoInvalido('vazio');
  pontos.sort((a, b) => a.t - b.t); visitas.sort((a, b) => a.ini - b.ini); fusos.sort((a, b) => a[0] - b[0]);
  const padrao = -new Date().getTimezoneOffset();
  const fuso = t => {
    if (!fusos.length) return padrao;
    let l = 0, h = fusos.length - 1;
    while (l < h) { const m = (l + h + 1) >> 1; if (fusos[m][0] <= t) l = m; else h = m - 1; }
    return fusos[l][1];
  };
  return { pontos, visitas, fuso };
}
export const dataLocal = (t, fuso) => new Date(t + fuso(t) * 6e4); // usar só os getUTC*
export function anos(d) {
  const c = {};
  for (const x of d.pontos) { const a = dataLocal(x.t, d.fuso).getUTCFullYear(); c[a] = (c[a] ?? 0) + 1; }
  for (const v of d.visitas) { const a = dataLocal(v.ini, d.fuso).getUTCFullYear(); c[a] = (c[a] ?? 0) + 1; }
  return Object.entries(c).map(([a, n]) => ({ ano: +a, n })).sort((a, b) => b.ano - a.ano);
}
