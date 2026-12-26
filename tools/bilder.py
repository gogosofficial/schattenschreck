#!/usr/bin/env python3
"""Erzeugt die beiden großen Bilder für Intro und Startbereich aus den echten Galeriefotos.

Aufruf (aus dem Repo-Root):
    pip install pillow numpy
    python3 tools/bilder.py

  images/hero/gestalt.webp    1800 x 800  Gestalt mit Klinge (Galerie 2024-5)
  images/intro/schaedel.webp   600 x 800  Skelett am Zaun (Galerie 2026-1)

Verändert werden nur Licht, Kontrast und Bildrand. Dazugemalt wird nichts.
"""
from pathlib import Path

import numpy as np
from PIL import Image

IMG = Path(__file__).resolve().parents[1] / "public/images"
BG = np.array([7, 6, 6], dtype=float)  # --bg in base.css
rng = np.random.default_rng(7)


def load(name):
    return np.asarray(Image.open(IMG / f"galerie/{name}.jpg").convert("RGB"), dtype=float)


def save(name, a, quality):
    target = IMG / name
    target.parent.mkdir(exist_ok=True)
    Image.fromarray(a.clip(0, 255).round().astype("uint8")).save(target, quality=quality, method=6)
    print(f"{name:24} {a.shape[1]} x {a.shape[0]}  {target.stat().st_size / 1024:.1f} KB")


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, sigma):
    r = int(sigma * 3) + 1
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    a = np.pad(a, r, "edge")
    for axis in (0, 1):
        a = np.apply_along_axis(lambda m: np.convolve(m, k, "valid"), axis, a)
    return a


# ---------- Gestalt ----------
# Das Foto besteht fast nur aus Rot. Umriss und Klinge bekommen mehr Kontrast, das Licht steht hinter der Schulter.
# Links und rechts läuft die leere rote Wand unscharf weiter, damit das Bild auch breite Fenster füllt.
W, H, SIDE = 1800, 800, 600
y, x = np.mgrid[0:H, 0:W].astype(float)
red = load("2024-5")[..., 0]
fine, near, wide = blur(red, 1.5), blur(red, 10), blur(red, 45)
clear = fine + (fine - near) * 1.5 + (near - wide) * 0.55
soft = blur(np.pad(near, ((0, 0), (SIDE, SIDE)), "edge")[::4, ::4], 16)
soft = np.asarray(Image.fromarray(soft.astype("float32")).resize((W, H), Image.BICUBIC), dtype=float)
inside = smooth(600, 680, x) * (1 - smooth(1120, 1200, x))
light = np.pad(clear, ((0, 0), (SIDE, SIDE)), "edge") * inside + soft * (1 - inside)
light = (np.clip(light, 0, 255) / 255) ** 1.9
light *= 0.3 + 0.75 * np.exp(-(((x - 1090) / 420) ** 2 + ((y - 330) / 430) ** 2))
light *= smooth(0, 420, x) * (1 - smooth(1560, W - 1, x)) * (1 - smooth(500, H - 1, y))
picture = np.stack([light * 232, light**2.2 * 34, light**2 * 30], axis=2) + BG
picture += rng.normal(0, 1.3, (H, W, 1)) * (light[..., None] > 0.004)  # Korn gegen Farbstufen
save("hero/gestalt.webp", picture, 86)

# ---------- Schädel ----------
# Hauswand, Himmel und Blaustich verschwinden im Dunkeln, übrig bleibt nur das Skelett.
y, x = np.mgrid[0:800, 0:600].astype(float)
photo = load("2026-1")
skull = 1 - smooth(0.88, 1.2, np.hypot((x - 212) / 112, (y - 222) / 165))
ribs = 1 - smooth(0.82, 1.1, np.hypot((x - 240) / 262, (y - 520) / 210))
mask = np.maximum(skull, ribs) * smooth(0, 40, x) * (1 - smooth(500, 590, x)) * (1 - smooth(620, 780, y))
r, g, b = photo[..., 0], photo[..., 1], photo[..., 2]
g = np.minimum(g, r)
b = np.minimum(b, g * 0.86)
save("intro/schaedel.webp", np.stack([r, g, b], axis=2) * mask[..., None], 84)
