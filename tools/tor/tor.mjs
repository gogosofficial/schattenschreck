// Benutzung:  node tools/tor/tor.mjs
// Zeichnet das Tor des Intros nach public/images/tor/: torpfosten.svg (Pfosten und Zaun), fluegel-links.svg, fluegel-rechts.svg.
// Formen und Maße stammen unverändert aus Pauls Vorlage (Koordinaten im Raster 1000 × 900). Nur Flächen in fast Schwarz.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../public/images/tor/", import.meta.url));
const B = "#030202";

const tip = (x, y, k = 1) => `<path d="M${x} ${y - 46 * k}C${x + 3 * k} ${y - 30 * k} ${x + 10 * k} ${y - 22 * k} ${x + 9 * k} ${y - 14 * k}C${x + 8 * k} ${y - 7 * k} ${x + 3 * k} ${y - 5 * k} ${x + 3 * k} ${y}H${x - 3 * k}C${x - 3 * k} ${y - 5 * k} ${x - 8 * k} ${y - 7 * k} ${x - 9 * k} ${y - 14 * k}C${x - 10 * k} ${y - 22 * k} ${x - 3 * k} ${y - 30 * k} ${x} ${y - 46 * k}Z"/><rect x="${x - 7 * k}" y="${y}" width="${14 * k}" height="${5 * k}" rx="2"/>`;
const bar = (x, y0, y1, w = 8) => `<rect x="${x - w / 2}" y="${y0}" width="${w}" height="${y1 - y0}"/>`;
const scroll = (x, y, s, m) => `<path transform="translate(${x} ${y}) scale(${m * s} ${s})" fill="none" stroke="${B}" stroke-width="7" stroke-linecap="round" d="M0 0C34 -4 44 -44 18 -54C-2 -60 -12 -38 2 -32C10 -29 15 -36 11 -41M0 0C-30 6 -40 42 -17 52C2 59 12 38 -1 31C-9 28 -14 35 -10 40"/>`;
const arch = (t) => 250 - 120 * Math.pow(Math.sin((t * Math.PI) / 2), 1.6); // 0 = Scharnier, 1 = Mitte

// side: -1 = links, 1 = rechts
function wing(side) {
    const X = (t) => (side < 0 ? 212 + t * 284 : 788 - t * 284);
    let o = bar(X(0.012), 225, 880, 17) + bar(X(0.985), 120, 880, 13);
    for (let i = 1; i < 9; i++) {
        const t = i / 9;
        o += bar(X(t), arch(t) - 6, 872) + tip(X(t), arch(t) - 6);
    }
    let a = "", b = "";
    for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        a += `${i ? "L" : "M"}${X(t)} ${arch(t) + 22}`;
        b += `${i ? "L" : "M"}${X(t)} ${arch(t) + 72}`;
    }
    o += `<path d="${a}" fill="none" stroke="${B}" stroke-width="11"/><path d="${b}" fill="none" stroke="${B}" stroke-width="8"/>`;
    for (const y of [560, 612, 846]) o += `<rect x="${Math.min(X(0), X(1))}" y="${y}" width="284" height="${y === 846 ? 15 : 10}"/>`;
    for (let i = 0; i < 9; i++) o += `<circle cx="${X((i + 0.5) / 9)}" cy="591" r="13" fill="none" stroke="${B}" stroke-width="5"/>`;
    for (let i = 0; i < 9; i++) o += bar(X((i + 0.5) / 9), 612, 846, 5);
    o += scroll(X(0.28), 450, 1.25, side) + scroll(X(0.72), 450, 1.25, -side);
    if (side < 0) o += `<rect x="478" y="556" width="26" height="70" rx="3"/>`;
    return o;
}

const post = (x) => `<rect x="${x - 34}" y="215" width="68" height="700"/><rect x="${x - 46}" y="196" width="92" height="20"/><rect x="${x - 40}" y="182" width="80" height="14"/><path d="M${x - 26} 182C${x - 40} 150 ${x - 22} 118 ${x} 104C${x + 22} 118 ${x + 40} 150 ${x + 26} 182Z"/>`;
let fence = "";
for (let k = 0; k < 26; k++) {
    for (const s of [-1, 1]) {
        const x = s < 0 ? 130 - k * 34 : 870 + k * 34;
        fence += bar(x, 392, 900, 7) + tip(x, 392, 0.85);
    }
}
for (const x of [-760, 868]) fence += `<rect x="${x}" y="430" width="892" height="9"/><rect x="${x}" y="800" width="892" height="11"/>`;
fence += `<rect x="-760" y="884" width="2520" height="60"/>`;

const round = (s) => s.replace(/-?\d+\.\d{2,}/g, (v) => String(+(+v).toFixed(2)));
const save = (name, x, w, h, body) =>
    writeFileSync(OUT + name, round(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${w} ${h}" width="${w}" height="${h}" fill="${B}">${body}</svg>\n`));

save("torpfosten.svg", -760, 2520, 944, fence + post(172) + post(828));
save("fluegel-links.svg", 200, 320, 900, wing(-1));
save("fluegel-rechts.svg", 480, 320, 900, wing(1));
