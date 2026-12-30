// Adapt OSM / ODbL geometries into compact, projected SVG paths for each zoom level.
const topo = require("topojson-client"),
  fs = require("node:fs"),
  places = require("../data/places.json");
const result = {},
  raw = {};
const keys = Object.fromEntries(
  Object.keys(places)
    .filter((k) => k.length > 6)
    .map((k) => [k.split(".").join("").padStart(9, "0"), k]),
);
function shape(code, geo) {
  const polys = geo.type === "Polygon" ? [geo.coordinates] : geo.coordinates;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9,
    path = "";
  const scale = code.length === 2 ? 12 : code.length === 6 ? 3 : 1;
  for (const poly of polys)
    for (const ring of poly) {
      let oldX,
        oldY,
        d = "",
        n = 0;
      for (const [a, b] of ring) {
        const x = Math.round(((a + 18) * 8700) / scale) * scale,
          y = Math.round(((37 - b) * 10000) / scale) * scale;
        if (x === oldX && y === oldY) continue;
        d += !n ? "M" + x + "," + y : "l" + (x - oldX) + "," + (y - oldY);
        oldX = x;
        oldY = y;
        n++;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
      if (n >= 3) path += d + "Z";
    }
  result[code] = [path, x0, y0, x1, y1];
}
for (let i = 1; i <= 12; i++) {
  const key = String(i).padStart(2, "0");
  const t = JSON.parse(fs.readFileSync("tmp/geometry-" + key + ".topojson"));
  const geos = t.objects.communes.geometries;
  for (const g of geos) {
    const id = keys[g.properties.code];
    if (!id) throw Error(g.properties.code);
    raw[g.properties.code] = topo.feature(t, g).geometry;
    shape(id, raw[g.properties.code]);
  }
}
fs.writeFileSync("tmp/raw.json", JSON.stringify(raw));
require("node:child_process").execFileSync("python", ["tools/union.py"]);
for (const [code, geometry] of Object.entries(
  JSON.parse(fs.readFileSync("tmp/unions.json")),
))
  shape(code, geometry);
if (Object.keys(result).length !== 1589) throw Error("Couverture inattendue");
fs.writeFileSync("data/shapes.json", JSON.stringify(result));
