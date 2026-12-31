const R = Math.PI / 180;
export const km = (a, b) => {
  const h = Math.sin((b[0] - a[0]) * R / 2) ** 2 + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.sin((b[1] - a[1]) * R / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};
/** Mercator normalizado: mundo inteiro = [0,1] x [0,1] */
export const merc = ([lat, lng]) => {
  const l = Math.max(-85, Math.min(85, lat)) * R;
  return [(lng + 180) / 360, (1 - Math.asinh(Math.tan(l)) / Math.PI) / 2];
};
export const porKm = lat => 1 / (40075 * Math.cos(lat * R));
