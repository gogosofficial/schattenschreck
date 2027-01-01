// Rechnet das Flatterband als SVG: Mittellinie, Falten, Drehungen und Schatten.
// Benutzung:  node tools/flatterband.mjs        (schreibt nach public/images/band/)
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = new URL("../public/images/band/", import.meta.url).pathname;
const ROT = "#b8141f", KNOCHEN = "#ece3d2";
const r = (n) => Math.round(n * 10) / 10;

// Catmull-Rom durch die Stützpunkte, danach auf gleichmäßige Schritte umgerechnet
function centerline(points, step) {
  const p = [points[0], ...points, points.at(-1)];
  const raw = [];
  for (let i = 1; i < p.length - 2; i++) {
    for (let k = 0; k < 120; k++) {
      const t = k / 120, a = p[i - 1], b = p[i], c = p[i + 1], d = p[i + 2];
      raw.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
    }
  }
  raw.push(points.at(-1));
  const out = [raw[0]];
  let rest = step;
  for (let i = 1; i < raw.length; i++) {
    let [x0, y0] = raw[i - 1];
    const [x1, y1] = raw[i];
    let d = Math.hypot(x1 - x0, y1 - y0);
    while (d >= rest) {
      x0 += ((x1 - x0) * rest) / d; y0 += ((y1 - y0) * rest) / d;
      out.push([x0, y0]);
      d -= rest; rest = step;
    }
    rest -= d;
  }
  return out;
}

/* twists: [Stelle 0–1, Länge in px] – dort dreht sich das Band einmal um
   folds:  [Stelle 0–1, Stärke] – dort knickt das Licht */
function band({ name, size: [W, H], points, width, twists = [], folds = [], stripe = width * 1.15, slant = 0.42, vertical = false, slices = false }) {
  const step = 3;
  const line = centerline(points, step);
  const n = line.length, total = n * step;
  const at = (i) => line[Math.max(0, Math.min(n - 1, i))];
  const half = (s) => {
    let turns = 0;
    for (const [pos, len] of twists) turns += Math.max(0, Math.min(1, (s - pos * total) / len + 0.5));
    return (width / 2) * Math.cos(turns * Math.PI);
  };
  const point = (s, v) => {
    const pos = s + v * slant * width * 0.5;
    const i = Math.max(0, Math.min(n - 1, pos / step));
    const a = at(Math.floor(i)), b = at(Math.floor(i) + 1), f = i - Math.floor(i);
    const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const q0 = at(Math.round(i) - 3), q1 = at(Math.round(i) + 3);
    const len = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1;
    const h = half(pos) * v;
    return [p[0] - ((q1[1] - q0[1]) / len) * h, p[1] + ((q1[0] - q0[0]) / len) * h];
  };
  const shape = (s0, s1) => {
    const top = [], bottom = [];
    for (let s = s0; s < s1 + 0.01; s += Math.min(9, s1 - s0)) { top.push(point(s, -1)); bottom.unshift(point(s, 1)); }
    return "M" + [...top, ...bottom].map(([x, y]) => `${r(x)} ${r(y)}`).join("L") + "Z";
  };
  let red = "";
  for (let s = stripe * 0.4; s < total; s += stripe * 2) red += shape(s, Math.min(total, s + stripe));

  // Licht entlang des Bands: Drehungen werden dunkel, Falten werfen einen weichen Schatten
  const shade = (s) => {
    const flat = Math.abs(half(s)) / (width / 2);
    let dark = (1 - flat) * 0.62 + 0.07 * (1 + Math.sin(s / (width * 2.3)));
    if (half(s) < 0) dark += 0.16;
    for (const [pos, strength] of folds) dark += strength * Math.exp(-((((s / total - pos) * total) / (width * 0.5)) ** 2));
    return Math.min(0.85, dark);
  };
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
  const save = (svg) => {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(OUT + name + ".svg", svg);
    console.log(name, `${W} × ${H}`, `${(svg.length / 1024).toFixed(1)} KB`);
  };

  // Läuft das Band im Bogen, passt kein gerader Verlauf: dann viele kleine, deckende Stücke
  if (slices) {
    let out = "";
    const piece = stripe / 9;
    for (let k = 0; k * piece < total; k++) {
      const s = k * piece, light = 1 - shade(s);
      const color = (Math.floor(k / 9) % 2 ? ROT : KNOCHEN).match(/\w\w/g).map((h) => Math.round(parseInt(h, 16) * light).toString(16).padStart(2, "0")).join("");
      out += `<path fill="#${color}" d="${shape(s, Math.min(total, s + piece + 1))}"/>`;
    }
    return save(`${head}${out}</svg>\n`);
  }

  const samples = 90, stops = [];
  for (let k = 0; k <= samples; k++) {
    const s = (k / samples) * total;
    const [x, y] = at(Math.round(s / step));
    stops.push([vertical ? y / H : x / W, shade(s)]);
  }
  const gradient = stops.sort((a, b) => a[0] - b[0]).map(([o, d]) => `<stop offset="${Math.round(o * 1000) / 1000}" stop-opacity="${Math.round(d * 100) / 100}"/>`).join("");
  const all = shape(0, total);
  save(`${head}<defs><linearGradient id="l" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${vertical ? 0 : W}" y2="${vertical ? H : 0}">${gradient}</linearGradient></defs><path fill="${KNOCHEN}" d="${all}"/><path fill="${ROT}" d="${red}"/><path fill="url(#l)" d="${all}"/></svg>\n`);
}

// Von Station zu Station: fällt von links oben nach rechts unten
band({ name: "abwaerts", size: [900, 420], width: 30, points: [[16, 34], [180, 92], [400, 210], [620, 300], [884, 380]], twists: [[0.34, 90], [0.72, 80]], folds: [[0.14, 0.3], [0.55, 0.22]] });
band({ name: "abwaerts-kurz", size: [600, 220], width: 30, points: [[16, 34], [150, 96], [330, 138], [584, 182]], twists: [[0.58, 84]], folds: [[0.2, 0.3], [0.85, 0.24]] });
// Umzug: streicht Wardersee durch, schlägt am rechten Pfosten um und läuft hoch nach Bad Segeberg
band({ name: "umzug", size: [1000, 560], width: 33, slices: true, points: [[14, 540], [230, 474], [500, 396], [760, 322], [905, 262], [940, 180], [902, 104], [915, 46], [986, 20]], twists: [[0.69, 84], [0.87, 80]], folds: [[0.57, 0.28], [0.77, 0.22]] });
// Die Geschichte: senkrecht an den Jahren entlang
band({ name: "senkrecht", size: [160, 2700], width: 30, vertical: true, points: [[70, -10], [88, 220], [52, 520], [104, 840], [58, 1180], [96, 1500], [66, 1860], [100, 2260], [70, 2710]], twists: [[0.11, 90], [0.31, 80], [0.5, 100], [0.73, 90]], folds: [[0.21, 0.28], [0.41, 0.25], [0.61, 0.3], [0.85, 0.26]] });
band({ name: "senkrecht-schmal", size: [64, 2700], width: 20, vertical: true, points: [[26, -10], [38, 160], [20, 360], [42, 600], [24, 840], [40, 1100], [22, 1360], [40, 1620], [24, 1900], [40, 2200], [26, 2710]], twists: [[0.1, 70], [0.27, 60], [0.45, 70], [0.63, 60], [0.8, 70]], folds: [[0.18, 0.28], [0.36, 0.25], [0.55, 0.3], [0.72, 0.26]] });
