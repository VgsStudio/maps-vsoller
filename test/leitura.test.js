import test from 'node:test'; import assert from 'node:assert/strict';
import { ler, anos, ArquivoInvalido } from '../src/parse.js'; import { montar } from '../src/viagens.js'; import { cidadePerto } from '../src/cidades.js'; import { readFileSync } from 'node:fs'; import { exemplo } from '../src/exemplo.js';
const C = [-23.5, -46.6], S = [-23.96, -46.33], h = n => new Date(Date.UTC(2026, 2, 5, n)).toISOString();
const ios = [
  { startTime: '2026-03-05T00:00:00.000-03:00', endTime: '2026-03-05T07:00:00.000-03:00', visit: { hierarchyLevel: '0', topCandidate: { semanticType: 'Home', placeLocation: `geo:${C}` } } },
  { startTime: h(11), endTime: h(13), timelinePath: [{ point: `geo:${C}`, durationMinutesOffsetFromStartTime: '0' }, { point: 'geo:-23.75,-46.5', durationMinutesOffsetFromStartTime: '30' }, { point: `geo:${S}`, durationMinutesOffsetFromStartTime: '60' }] },
  { startTime: h(20), endTime: h(22), timelinePath: [{ point: `geo:${S}`, durationMinutesOffsetFromStartTime: '0' }, { point: `geo:${C}`, durationMinutesOffsetFromStartTime: '70' }] }];
const e7 = p => ({ latitudeE7: p[0] * 1e7, longitudeE7: p[1] * 1e7 });
const antigo = { timelineObjects: [{ placeVisit: { location: { ...e7(C), semanticType: 'TYPE_HOME' }, duration: { startTimestamp: h(3), endTimestamp: h(10) } } }, { activitySegment: { startLocation: e7(C), endLocation: e7(S), duration: { startTimestamp: h(11), endTimestamp: h(12) } } }, { activitySegment: { startLocation: e7(S), endLocation: e7(C), duration: { startTimestamp: h(20), endTimestamp: h(21) } } }] };
for (const [nome, d] of [['iPhone', ios], ['Takeout antigo', antigo]]) test(`${nome}: uma ida e volta`, () => {
  const r = montar(ler(d), 2026); assert.equal(r.viagens.length, 1); assert.ok(r.km > 110 && r.km < 125, String(r.km)); assert.ok(Math.abs(r.viagens[0].longe - 58) < 3);
});
test('Android: exemplo inteiro', () => { const d = ler(exemplo()), r = montar(d, 2026); assert.equal(anos(d)[0].ano, 2026); assert.equal(r.viagens.filter(v => v.longe > 40).length, 10); });
test('arquivos errados', () => { assert.throws(() => ler({ oi: 1 }), ArquivoInvalido); assert.throws(() => ler([]), ArquivoInvalido); });
test('coordenada absurda é recusada, não trava', () => { const d = structuredClone(antigo); d.timelineObjects[1].activitySegment.endLocation = { latE7: 1, lngE7: 1e30 }; d.timelineObjects.push({ placeVisit: { location: { latE7: 'x' }, duration: { startTimestamp: h(1), endTimestamp: h(2) } } }); const r = ler(d); for (const x of [...r.pontos, ...r.visitas]) assert.ok(Math.abs(x.p[1]) <= 180); });
test('ponto falso de GPS some', () => { const d = structuredClone(ios); d[1].timelinePath.splice(1, 0, { point: 'geo:-23.0,-46.0', durationMinutesOffsetFromStartTime: '1' }, { point: `geo:${C}`, durationMinutesOffsetFromStartTime: '2' }); assert.ok(montar(ler(d), 2026).km < 125); });
test('nomes de cidade fazem sentido', () => {
  const C = JSON.parse(readFileSync('public/cidades.json')), n = (p, o) => cidadePerto(p, C, o)?.nome;
  assert.equal(n([-23.62, -46.56], { exata: false }), 'São Paulo'); assert.equal(n([-24.05, -46.52]), 'Praia Grande');
  assert.equal(n([-25.43, -49.26]), 'Curitiba'); assert.equal(n([-22.849, -45.232]), 'Aparecida'); assert.equal(n([0, -30]), undefined);
});
