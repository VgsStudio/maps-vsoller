// Dados inventados para a demonstração da página inicial, no mesmo formato do Android.
export function exemplo(ano = 2026) {
  const C = [-23.55, -46.63], S = [];
  const iso = t => new Date(t - 3 * 36e5).toISOString().replace('Z', '-03:00'), g = p => `${p[0].toFixed(6)}°, ${p[1].toFixed(6)}°`;
  let sem = 7; const rnd = () => (sem = sem * 16807 % 2147483647) / 2147483647;
  const casa = (a, b) => S.push({ startTime: iso(a), endTime: iso(b), visit: { hierarchyLevel: 0, topCandidate: { semanticType: 'HOME', placeLocation: { latLng: g(C) } } } });
  const rota = (t, P, v) => {
    const o = []; for (let i = 1; i < P.length; i++) { const n = v ? 1 : 26; for (let k = i > 1 ? 1 : 0; k <= n; k++) { const q = k / n, w = v || k === n || !k ? 0 : .045; o.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * q + (rnd() - .5) * w, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * q + (rnd() - .5) * w]); } }
    S.push({ startTime: iso(t), endTime: iso(t + o.length * 6e5), timelinePath: o.map((p, i) => ({ point: g(p), time: iso(t + i * (v ? 9e6 : 6e5)) })) });
  };
  const d = (m, x, h = 8) => Date.UTC(ano, m - 1, x, h + 3);
  const V = [[1, 17, [[-23.96, -46.33]]], [2, 13, [[-23.18, -45.88], [-22.9, -43.2]]], [4, 3, [[-22.9, -47.06], [-21.18, -47.81]]], [5, 1, [[-23.02, -45.55], [-22.74, -45.59]]], [6, 4, [[-25.43, -49.27], [-27.6, -48.55]]], [7, 11, [[-19.92, -43.94]], 1], [9, 5, [[-23.45, -45.07]]], [10, 10, [[-30.03, -51.23]], 1], [11, 14, [[-22.0, -47.89]]], [12, 19, [[-15.79, -47.88]], 1]];
  casa(d(1, 1, 0), d(1, 2));
  for (const [m, x, P, v] of V) { casa(d(m, x, 0), d(m, x, 7)); rota(d(m, x), [C, ...P], v); rota(d(m, x + 2), [P.at(-1), ...P.slice(0, -1).reverse(), C], v); casa(d(m, x + 4), d(m, x + 4, 20)); }
  for (let i = 0; i < 90; i++) { const t = d(1 + i % 12, 24 + (i * 7) % 5, 9); const p = [C[0] + (rnd() - .5) * .25, C[1] + (rnd() - .5) * .35]; S.push({ startTime: iso(t), endTime: iso(t + 72e5), timelinePath: [C, [(C[0] + p[0]) / 2 + .02, (C[1] + p[1]) / 2], p, C].map((q, k) => ({ point: g(q), time: iso(t + k * 24e5) })) }); }
  return { semanticSegments: S };
}
