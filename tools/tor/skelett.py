"""Benutzung:  python3 tools/tor/skelett.py   (braucht pillow und numpy)
Macht aus dem Galeriebild 2023-1 das Hero-Foto public/images/hero/skelett.webp (800 x 800, durchsichtige Ränder).
Der Schädel sitzt im Original fast am rechten Rand. Deshalb wird das Foto dort um 200 px weichen Dunst verlängert:
nur die verwischten Farben der letzten Spalten, nichts dazugemalt. Links, oben, unten und rechts läuft es weich aus."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
photo = Image.open(ROOT / "public/images/galerie/2023-1.webp").convert("RGB")
W, H, OUT = 600, 800, 800

src = np.asarray(photo, dtype=float)
edge = src[:, 592:599].mean(axis=1, keepdims=True)            # Farbe des Himmels bzw. Nebels neben dem Schädel
haze = np.repeat(edge, OUT, axis=1)
def blur(a, r):
    return np.asarray(Image.fromarray(a.clip(0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(r)), dtype=float)
near, far = blur(haze, 22), blur(haze, 60)
x = np.arange(OUT, dtype=float)[None, :, None]
y = np.arange(H, dtype=float)[:, None, None]
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
below = smooth(385, 450, y)                                     # ab der Schulter: Rippen lösen sich im Dunst auf
t = np.maximum(smooth(600, 660, x), below)
haze = near * (1 - t) + far * t

full = np.zeros((H, OUT, 3))
full[:, :W] = src
above = 1 - smooth(195, 245, y)                               # über dem Schädel: Baumkronen laufen weich aus
start = 588 - 98 * below - 110 * above
seam = smooth(0, 1, (x - start) / (601 - start))
out = full * (1 - seam) + haze * seam

# Runde, leicht unruhige Nebelkante statt eines erkennbaren Rechtecks. Der Schädel (x 472-590, y 222-388) bleibt voll deckend.
rng = np.random.default_rng(7)
def noise(cells):
    small = Image.fromarray((rng.random((cells, cells)) * 255).astype("uint8"))
    return np.asarray(small.resize((OUT, H), Image.BICUBIC), dtype=float)[:, :, None] / 255 - 0.5
wobble = noise(5) * 0.42 + noise(11) * 0.2
dx = np.maximum(np.maximum(0, (330 - x) / 330), np.maximum(0, (x - 590) / 206))
dy = np.maximum(np.maximum(0, (222 - y) / 222), np.maximum(0, (y - 560) / 238))
d = np.sqrt(dx ** 2 + dy ** 2)
alpha = 1 - smooth(0.12, 0.94, d + wobble * smooth(0, 0.45, d))
# Sicherheitsrand: am Bildrand immer ganz durchsichtig
alpha = alpha * smooth(0, 70, x) * (1 - smooth(720, 798, x)) * smooth(0, 60, y) * (1 - smooth(720, 798, y))
rgba = np.concatenate([out, alpha * 255], axis=2).clip(0, 255).astype("uint8")
target = ROOT / "public/images/hero/skelett.webp"
target.parent.mkdir(exist_ok=True)
Image.fromarray(rgba, "RGBA").save(target, quality=86, method=6)
print(target.name, round(target.stat().st_size / 1024, 1), "KB")
