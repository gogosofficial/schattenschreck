"""Benutzung:  python3 tools/bilder.py   (braucht pillow und numpy)

Baut aus den Galeriebildern die Bilder für Hero, Hintergründe und „Mitmachen“. Nichts wird dazugemalt:
Wo ein Foto zu Ende ist, geht es in seine eigenen, stark verwischten Farben und dann ins Schwarz über.

  hero/skelett.webp      2023-1, 800 x 800, Ränder durchsichtig
  hero/dunst.webp        dieselbe Aufnahme verwischt und viel größer; liegt passgenau dahinter
  hero/licht.webp        roter Nebel über die ganze Breite, Farbe aus derselben Aufnahme, ohne Formen darin
  mitmachen/gestalt.webp und mitmachen/dunst.webp   ebenso aus 2024-3
  hintergrund/*.webp     verwischte, sehr dunkle Hintergründe
"""
from pathlib import Path
import numpy as np
from PIL import Image

IMG = Path(__file__).resolve().parents[1] / "public/images"
BLACK = np.array([6, 5, 5], dtype=float)  # --bg
rng = np.random.default_rng(7)


def load(name, size=None):
    im = Image.open(IMG / f"galerie/{name}.webp").convert("RGB")
    return np.asarray(im.resize(size, Image.LANCZOS) if size else im, dtype=float)


def save(name, a, quality):
    target = IMG / name
    target.parent.mkdir(exist_ok=True)
    Image.fromarray(a.clip(0, 255).round().astype("uint8")).save(target, quality=quality, method=6)
    print(f"{name:26} {a.shape[1]} x {a.shape[0]}  {target.stat().st_size / 1024:.1f} KB")


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, sigma):
    r = int(sigma * 3) + 1
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    for axis in (0, 1):
        a = np.apply_along_axis(lambda m: np.convolve(m, k)[r:-r], axis, a)
    return a


def noise(h, w, cells):
    small = Image.fromarray((rng.random((cells, cells)) * 255).astype("uint8"))
    return np.asarray(small.resize((w, h), Image.BICUBIC), dtype=float)[:, :, None] / 255 - 0.5


def grid(h, w):
    return np.arange(h, dtype=float)[:, None, None], np.arange(w, dtype=float)[None, :, None]


def haze(photo, canvas, offset, center, radius, red_right=None, step=5):
    """Foto (600 x 800) in eine große Fläche setzen und nach außen in Unschärfe und Schwarz auslaufen lassen.
    Alle Maße in Foto-Pixeln, gerechnet wird mit 1/step der Auflösung."""
    cw, ch = canvas[0] // step, canvas[1] // step
    small = np.asarray(Image.fromarray(photo.astype("uint8")).resize((600 // step, 800 // step), Image.LANCZOS), dtype=float)
    ox, oy = offset[0] // step, offset[1] // step
    full, mask = np.zeros((ch, cw, 3)), np.zeros((ch, cw, 1))
    full[oy:oy + small.shape[0], ox:ox + small.shape[1]] = small
    mask[oy:oy + small.shape[0], ox:ox + small.shape[1]] = 1
    out = np.broadcast_to(small.mean(axis=(0, 1)), full.shape)
    for sigma in (500, 220, 110, 60):
        m = blur(mask, sigma / step)
        w = smooth(0.02, 0.5, m)
        out = out * (1 - w) + blur(full, sigma / step) / np.maximum(m, 1e-4) * w
    y, x = grid(ch, cw)
    d = np.hypot((x * step - offset[0] - center[0]) / radius[0], (y * step - offset[1] - center[1]) / radius[1])
    d = d + noise(ch, cw, 7) * 0.45 + noise(ch, cw, 15) * 0.16
    light = 1 - smooth(0.05, 1, d)
    if red_right:  # Rechts vom Motiv nur roter Nebel statt Himmel
        px = x * step - offset[0] + noise(ch, cw, 9) * 260
        w = smooth(red_right[0], red_right[1], px)
        out = out * (1 - w) + red_right[2] * w
    edge = np.minimum(np.minimum(x, cw - 1 - x) / (cw * 0.12), np.minimum(y, ch - 1 - y) / (ch * 0.12))
    light = light * smooth(0, 1, edge)
    return out * light  # Schwarz = 0: das CSS legt es mit mix-blend-mode: lighten über den Seitenhintergrund


# ---------- Hero ----------
photo = load("2023-1")
FOG = photo[420:560, 190:300].mean(axis=(0, 1)) * 0.6  # Rot des Nebels hinter dem Zaun
H, W, SIZE = 800, 600, 800
y, x = grid(H, SIZE)
wide = np.zeros((H, SIZE, 3))
wide[:, :W] = photo
wide[:, W:] = photo[:, 592:599].mean(axis=1, keepdims=True)
soft = np.asarray(wide)
soft = blur(soft, 26)
# Rechts vom Schädel (x 472-590, y 222-388) endet das Foto. Darunter verschwinden Rippen und Zaun in einem breiten Schatten.
wobble = noise(H, SIZE, 6) * 130 + noise(H, SIZE, 13) * 50
below = smooth(378, 470, y)
fall = smooth(330, 640, y)  # Schatten: beginnt neben dem Schädel und wird nach unten langsam breiter
above = 1 - smooth(185, 245, y)
start = 592 - 150 * below - 120 * above
melt = smooth(0, 1, (x - start) / (12 + 90 * np.maximum(below, above)))
base = wide * (1 - melt) + soft * melt
shadow = smooth(0, 1, (x + wobble * np.maximum(fall, above * 0.6) - (598 - 190 * fall)) / (130 + 110 * fall))
# Der Schatten hat die Farbe des Nebels, sonst steht neben dem Skelett ein schwarzer Fleck
mist = FOG * 0.75 * (1 + noise(H, SIZE, 9) * 0.5)
base = base * (1 - 0.93 * shadow) + mist * 0.93 * shadow
# Ränder: unruhige Nebelkante, erst dunkler, dann durchsichtig
dx = np.maximum(np.maximum(0, (400 - x) / 400), np.maximum(0, (x - 592) / 200))
dy = np.maximum(np.maximum(0, (240 - y) / 240), np.maximum(0, (y - 520) / 280))
d = np.hypot(dx, dy)
d = d + (noise(H, SIZE, 5) * 0.3 + noise(H, SIZE, 11) * 0.14) * smooth(0, 0.4, d)
base = BLACK + (base - BLACK) * (1 - 0.55 * smooth(0.25, 0.95, d))
alpha = 1 - smooth(0.1, 0.92, d)
alpha = alpha * smooth(0, 60, x) * (1 - smooth(730, 799, x)) * smooth(0, 50, y) * (1 - smooth(735, 799, y))
save("hero/skelett.webp", np.concatenate([base, alpha * 255], axis=2), 86)
save("hero/dunst.webp", haze(photo, (2400, 1600), (1000, 500), (280, 430), (900, 740), (560, 800, FOG)), 80)

# Licht über die ganze Breite: Farbe des Nebels aus dem Foto, dazu Wolken aus weichem Rauschen
y, x = grid(300, 480)
clouds = 1 + noise(300, 480, 6) * 0.7 + noise(300, 480, 11) * 0.35
glow = np.exp(-(((x - 270) / 230) ** 2 + ((y - 170) / 130) ** 2))
save("hero/licht.webp", FOG * 1.5 * glow * clouds, 82)


# ---------- Hintergründe ----------
def backdrop(name, source, sigma, crop=(0, 800)):
    """Stark verwischt. Dunkel wird es erst im CSS über die Deckkraft, sonst entstehen sichtbare Farbstufen."""
    a = load(source)[crop[0]:crop[1]]
    a = np.asarray(Image.fromarray(a.astype("uint8")).resize((480, 320), Image.LANCZOS), dtype=float)
    pad = int(sigma * 3)
    a = blur(np.pad(a, ((pad, pad), (pad, pad), (0, 0)), mode="edge"), sigma)[pad:-pad, pad:-pad]
    save(f"hintergrund/{name}.webp", a, 82)


backdrop("besuch", "2024-1", 12, (120, 760))
backdrop("fragen", "2025-4", 12, (180, 800))
backdrop("dranbleiben", "2024-4", 14, (0, 640))


# ---------- Mitmachen ----------
# Das Foto besteht fast nur aus Rot. Damit die Maske klar zu sehen ist: helle Wand rechts abdunkeln,
# örtlichen Kontrast anheben und die Lichter leicht ins Weiße ziehen. Dazugemalt wird nichts.
photo = load("2024-3")
y, x = grid(800, 600)
red = photo[:, :, :1]
red = red * (1 - 0.6 * smooth(320, 440, x))
near, wide_light = blur(red, 2), blur(red, 60)
figure = 1 - smooth(330, 440, x)
face = 1 - smooth(0.6, 1.25, np.hypot((x - 212) / 75, (y - 222) / 85))  # Maske
knife = 1 - smooth(0.6, 1.2, np.hypot((x - 295) / 60, (y - 345) / 110))  # Klinge und Hand
focus = np.maximum(face, knife * 0.8)
red = red + (red - near) * 0.8 * figure + (near - blur(red, 14)) * 1.7 * focus + (near - wide_light) * 0.35 * figure
red = np.clip(red - 26, 0, 200)
shine = np.clip((near - blur(near, 14) - 7) * 4, 0, 150) * focus  # Nur echte Glanzlichter
photo = np.concatenate([red + shine * 0.45, shine * 0.72, shine * 0.6], axis=2)
CENTER = (225, 330)  # Zwischen Maske und Klinge
dx = np.maximum(np.maximum(0, (150 - x) / 150), np.maximum(0, (x - 330) / 270))
dy = np.maximum(np.maximum(0, (130 - y) / 130), np.maximum(0, (y - 480) / 320))
d = np.hypot(dx, dy)
d = d + (noise(800, 600, 5) * 0.3 + noise(800, 600, 11) * 0.12) * smooth(0, 0.4, d)
photo_dark = BLACK + (photo - BLACK) * (1 - 0.45 * smooth(0.35, 1, d))
alpha = (1 - smooth(0.15, 0.95, d)) * smooth(0, 50, x) * (1 - smooth(550, 599, x)) * smooth(0, 40, y) * (1 - smooth(740, 799, y))
save("mitmachen/gestalt.webp", np.concatenate([photo_dark, alpha * 255], axis=2), 90)
save("mitmachen/dunst.webp", haze(photo, (2400, 1600), (900, 400), CENTER, (680, 600)), 80)
