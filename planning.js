export function pointOf(place) {
  if (
    typeof place !== "string" ||
    !/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(place)
  )
    return null;
  const [lat, lon] = place.split(",").map(Number);
  return lat >= 20 && lat <= 37 && lon >= -18 && lon <= 0 ? [lon, lat] : null;
}
export function distance(a, b) {
  const r = Math.PI / 180,
    dy = (a[1] - b[1]) * r,
    dx = (a[0] - b[0]) * r;
  const h =
    Math.sin(dy / 2) ** 2 +
    Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dx / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function nearby(c, all) {
  const p = pointOf(c.place);
  const key = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");
  return all.filter(
    (x) =>
      x.id !== c.id &&
      x.area === c.area &&
      !!x.area &&
      x.kind === c.kind &&
      !["Refusé", "Confirmé"].includes(x.status) &&
      (p && pointOf(x.place)
        ? distance(p, pointOf(x.place)) <= 0.2
        : key(x.place) === key(c.place)),
  );
}
export function at(anchor) {
  return [anchor[0] / 87000 - 18, 37 - anchor[1] / 1e5];
}
export function coverage(point, radius, budget, capacity, places, anchors) {
  const rows = Object.keys(anchors)
    .filter((k) => k.length > 6 && places[k])
    .map((id) => ({
      id,
      km: distance(point, at(anchors[id])),
      pop: places[id].pop,
    }))
    .filter((c) => c.km <= radius)
    .sort((a, b) => a.km - b.km);
  const population = rows.reduce((a, r) => a + r.pop, 0),
    served = Math.min(population, capacity);
  return { rows, population, served, cost: served ? budget / served : null };
}
