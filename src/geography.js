const shapes = require("../data/shapes.json");
// Decode the absolute move and relative line commands produced by tools/shapes.cjs.
function communeAt(latitude, longitude) {
  const x = (longitude + 18) * 87000,
    y = (37 - latitude) * 100000;
  for (const [id, [path, l, t, r, b]] of Object.entries(shapes)) {
    if (id.length <= 6 || x < l || x > r || y < t || y > b) continue;
    let inside = false,
      a = 0,
      d = 0;
    const cmd = /([Ml])(-?\d+),(-?\d+)/g;
    let m;
    while ((m = cmd.exec(path))) {
      if (m[1] === "M") {
        a = +m[2];
        d = +m[3];
        continue;
      }
      const c = a + Number(m[2]),
        e = d + Number(m[3]);
      if (d > y !== e > y && x < ((c - a) * (y - d)) / (e - d) + a)
        inside = !inside;
      a = c;
      d = e;
    }
    if (inside) return id;
  }
  return null;
}
exports.communeAt = communeAt;
