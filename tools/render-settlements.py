"""Render settlements from above as lit relief, with alpha, in atlas map orientation.

Every place is a small height field with colours. Buildings, walls and trees are
original procedural shapes. The sun matches src/widgets/atlas-map/lib/landscape.ts.
Run from the repository root with NumPy, SciPy and Pillow:

    python3 tools/render-settlements.py [slug ...]
"""

import math
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

OUTPUT = Path("public/settlements")
SUN = np.array([-0.75, -0.5, 0.68]) / math.sqrt(0.75**2 + 0.5**2 + 0.68**2)
SUN_RISE = 0.95

STONE = (0.60, 0.57, 0.50)
WHITE = (0.80, 0.78, 0.72)
DARK = (0.17, 0.17, 0.18)
DIRT = (0.50, 0.42, 0.29)
TIMBER = (0.33, 0.23, 0.14)
THATCH = (0.52, 0.42, 0.24)
SLATE = (0.31, 0.34, 0.37)
TILE = (0.45, 0.25, 0.16)
GRASS = (0.33, 0.37, 0.19)
ROCK = (0.42, 0.38, 0.33)
LEAF = (0.13, 0.19, 0.08)
PINE = (0.07, 0.14, 0.09)


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def trace(d, steps=18):
    """Sample an SVG path with absolute M, L, Q, T, C and Z commands."""
    lines, line, control = [], [], None
    for command, body in re.findall(r"([MLQTCZ])([^MLQTCZ]*)", d):
        n = [float(v) for v in re.findall(r"-?[\d.]+", body)]
        p = [np.array(n[i : i + 2]) for i in range(0, len(n), 2)]
        if command == "M":
            line = [p[0]]
            lines.append(line)
            p, command = p[1:], "L"
        if command == "L":
            line += p
        elif command == "Z":
            line.append(line[0])
        elif command == "T":
            for end in p:
                control = 2 * line[-1] - control
                curve(line, [line[-1], control, end], steps)
        else:
            size = 2 if command == "Q" else 3
            for i in range(0, len(p), size):
                control = p[i + size - 2]
                curve(line, [line[-1], *p[i : i + size]], steps)
    return [np.array(line) for line in lines]


def curve(line, points, steps):
    for k in range(1, steps + 1):
        level = points
        while len(level) > 1:
            level = [a + (b - a) * k / steps for a, b in zip(level, level[1:])]
        line.append(level[0])


class Scene:
    def __init__(self, seed, x=-250, y=-250, width=500, height=500, scale=4.8):
        self.rng = np.random.default_rng(seed)
        self.x, self.y, self.scale = x, y, scale
        self.shape = (round(height * scale), round(width * scale))
        self.X = (np.arange(self.shape[1]) + 0.5) / scale + x
        self.Y = (np.arange(self.shape[0]) + 0.5) / scale + y
        self.ground = np.zeros(self.shape, np.float32)
        self.color = np.zeros((*self.shape, 3), np.float32)
        self.alpha = np.zeros(self.shape, np.float32)
        self.glow = np.zeros((*self.shape, 3), np.float32)
        self.wet = np.zeros(self.shape, np.float32)
        # Broad patches, tufts and grit, each around zero.
        self.broad = self.noise(26)
        self.tuft = self.noise(5)
        self.grit = self.noise(0.7)
        # Broken rock: sharp crests between gullies at falling sizes.
        self.crag = sum(
            weight * (0.8 - np.abs(self.noise(size))) for size, weight in ((22, 1), (11, 0.55), (5, 0.3), (2.2, 0.16))
        )

    def noise(self, size):
        step = max(1, int(size * self.scale / 4))
        shape = [n // step + 3 for n in self.shape]
        field = gaussian_filter(self.rng.standard_normal(shape), size * self.scale / step / 2)
        field /= field.std()
        if step > 1:
            image = Image.fromarray(field.astype(np.float32))
            image = image.resize((shape[1] * step, shape[0] * step), Image.BICUBIC)
            field = np.asarray(image)
        return field[: self.shape[0], : self.shape[1]].astype(np.float32)

    def start(self):
        """Objects rise from the finished ground."""
        self.top = self.ground.copy()

    def grid(self):
        return np.meshgrid(self.X, self.Y, sparse=True)

    def window(self, x, y, r):
        def span(axis, c):
            return slice(*np.searchsorted(axis, (c - r, c + r)))

        area = (span(self.Y, y), span(self.X, x))
        return area, self.X[area[1]][None, :] - x, self.Y[area[0]][:, None] - y

    def level(self, x, y):
        i = min(self.shape[0] - 1, max(0, int((y - self.y) * self.scale)))
        j = min(self.shape[1] - 1, max(0, int((x - self.x) * self.scale)))
        return float(self.ground[i, j])

    def paint(self, mask, color, vary=0.12, wet=0):
        """Blend a ground colour under a soft mask."""
        tint = 1 + vary * (0.55 * self.tuft + 0.45 * self.grit) + 0.5 * vary * self.broad
        for k in range(3):
            self.color[..., k] += (color[k] * tint - self.color[..., k]) * mask
        self.alpha = np.maximum(self.alpha, mask)
        self.wet += (wet - self.wet) * mask

    def put(self, area, mask, height, color):
        """Place a shape where it stands above what is already there."""
        top = self.top[area]
        mask = mask & (height > top)
        top[mask] = np.broadcast_to(height, top.shape)[mask]
        self.color[area][mask] = np.broadcast_to(color, (*top.shape, 3))[mask]
        self.alpha[area][mask] = 1
        self.wet[area][mask] = 0

    def shade(self, area, color, amount):
        tint = 1 + amount * self.grit[area]
        return np.asarray(color, np.float32) * tint[..., None]

    def distance(self, lines, reach):
        """Distance to polylines and arc length, up to a limited reach."""
        best = np.full(self.shape, 1e6, np.float32)
        along = np.zeros(self.shape, np.float32)
        for line in lines:
            start = 0.0
            for a, b in zip(line, line[1:]):
                d = b - a
                length = float(np.hypot(*d))
                if length < 1e-6:
                    continue
                area, X, Y = self.window(*((a + b) / 2), length / 2 + reach)
                px, py = X + (b - a)[0] / 2, Y + (b - a)[1] / 2
                t = np.clip((px * d[0] + py * d[1]) / length**2, 0, 1)
                gap = np.hypot(px - t * d[0], py - t * d[1])
                near = gap < best[area]
                best[area][near] = gap[near]
                along[area][near] = (start + t * length)[near]
                start += length
        return best, along

    def inside(self, line):
        X, Y = self.grid()
        result = np.zeros(self.shape, bool)
        for (x0, y0), (x1, y1) in zip(line, np.roll(line, -1, axis=0)):
            if y0 == y1:
                continue
            cross = (Y > y0) != (Y > y1)
            result ^= cross & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
        return result

    def plateau(self, line, feather):
        """1 well inside an outline, 0 outside, with an irregular edge."""
        gap, _ = self.distance([np.vstack([line, line[:1]])], feather * 2.2)
        signed = np.where(self.inside(line), np.minimum(gap, feather * 2), -np.minimum(gap, feather * 2))
        return smooth(-feather, feather, signed + 0.22 * feather * self.tuft)

    def road(self, d, width=7, color=DIRT):
        gap, along = self.distance(trace(d) if isinstance(d, str) else d, width * 1.6)
        edge = width / 2 + 0.05 * width * self.tuft
        self.paint(1 - smooth(edge - 0.7, edge + 1.2, gap), color, 0.13)
        # Two worn ruts.
        rut = np.exp(-(((gap - width * 0.21) / (0.05 * width + 0.25)) ** 2))
        self.color *= (1 - 0.13 * rut * (gap < width))[..., None]

    def field(self, x, y, w, h, angle, kind):
        area, X, Y = self.window(x, y, math.hypot(w, h) / 2)
        u = X * math.cos(angle) + Y * math.sin(angle)
        v = Y * math.cos(angle) - X * math.sin(angle)
        wobble = 0.5 * self.tuft[area]
        gap = np.maximum(np.abs(u) - w / 2, np.abs(v) - h / 2) + wobble
        mask = 1 - smooth(-0.8, 0.6, gap)
        colors = {
            "wheat": (0.62, 0.52, 0.26),
            "stubble": (0.55, 0.47, 0.29),
            "soil": (0.34, 0.25, 0.17),
            "green": (0.29, 0.36, 0.15),
        }
        row = np.sin(u * 2.6)
        tone = np.asarray(colors[kind]) * (1 + 0.14 * row + 0.08 * self.grit[area])[..., None]
        self.color[area] += (tone - self.color[area]) * mask[..., None]
        self.alpha[area] = np.maximum(self.alpha[area], mask)
        self.ground[area] += 0.22 * row * mask
        hedge = np.exp(-(((gap - 0.6) / 0.9) ** 2)) * (self.tuft[area] > -0.9)
        self.color[area] += (np.asarray(LEAF) - self.color[area]) * (0.8 * hedge)[..., None]
        self.ground[area] += hedge * 1.3

    def house(self, x, y, angle, length, width, wall=4.5, rise=None, roof=TILE, base=None, hip=0.0):
        """Gabled roof with courses, a worn ridge, eaves and a chimney."""
        rise = width * 0.42 if rise is None else rise
        area, X, Y = self.window(x, y, math.hypot(length, width) / 2 + 1)
        if min(X.size, Y.size) == 0:
            return
        base = self.level(x, y) if base is None else base
        u = X * math.cos(angle) + Y * math.sin(angle)
        v = Y * math.cos(angle) - X * math.sin(angle)
        au, av = np.abs(u) / (length / 2), np.abs(v) / (width / 2)
        slope = av
        if hip:
            slope = np.maximum(av, 1 - (1 - au) * length / width / hip)
        height = base + wall + rise * (1 - slope)
        tone = self.shade(area, np.asarray(roof) * self.rng.uniform(0.82, 1.16), 0.13)
        tone *= (1 + 0.07 * np.sin(v * 7) + 0.14 * (av < 0.09) - 0.2 * (av > 0.9))[..., None]
        self.put(area, (au < 1) & (av < 1), height, tone)
        if length > 9 and wall < 9 and self.rng.random() < 0.6:
            offset = length * self.rng.uniform(-0.3, 0.3)
            self.box(
                x + offset * math.cos(angle),
                y + offset * math.sin(angle),
                angle, 1.6, 1.6, base + wall + rise + 1.4, ROCK, absolute=True,
            )

    def box(self, x, y, angle, w, h, height, color, absolute=False):
        area, X, Y = self.window(x, y, math.hypot(w, h) / 2 + 0.5)
        u = X * math.cos(angle) + Y * math.sin(angle)
        v = Y * math.cos(angle) - X * math.sin(angle)
        base = 0 if absolute else self.level(x, y)
        mask = (np.abs(u) < w / 2) & (np.abs(v) < h / 2)
        self.put(area, mask, np.float32(base + height), self.shade(area, color, 0.08))

    def tower(self, x, y, r, height, color=STONE, roof=None, base=None, sides=0):
        area, X, Y = self.window(x, y, r + 0.5)
        base = self.level(x, y) if base is None else base
        gap = np.hypot(X, Y)
        angle = np.arctan2(Y, X)
        if sides:
            step = 2 * math.pi / sides
            gap = gap * np.cos((angle + 9 * step) % step - step / 2)
        top = np.full(gap.shape, base + height, np.float32)
        tone = self.shade(area, color, 0.09)
        if roof is None:
            # Parapet with merlons around a sunken floor.
            merlon = np.sin(angle * max(6, round(r * 3))) > -0.2
            top += np.where(gap > r * 0.74, 1.1 * merlon, -0.9)
            tone *= np.where(gap > r * 0.74, 1.08, 0.74)[..., None]
        else:
            top += (1 - gap / r) * r * 1.7
            tone = self.shade(area, roof, 0.1)
        self.put(area, gap < r, top, tone)

    def wall(self, lines, width, height, color=STONE, base=None, merlons=1.0, broken=0.0):
        lines = trace(lines) if isinstance(lines, str) else lines
        gap, along = self.distance(lines, width)
        area = (slice(None), slice(None))
        base = gaussian_filter(self.ground, self.scale * 2) if base is None else base
        top = base + height
        edge = gap > width * 0.28
        top = top + np.where(edge, merlons * (np.sin(along * 2.3) > -0.3), -0.35 * merlons)
        if broken:
            top = top - height * smooth(0.6 - broken, 1.3 - broken, self.tuft * 0.7 + self.broad * 0.5)
        tone = self.shade(area, color, 0.09) * np.where(edge, 1.04, 0.86)[..., None]
        self.put(area, gap < width / 2, top, tone)

    def tree(self, x, y, r, color=LEAF, conifer=False):
        area, X, Y = self.window(x, y, r * 1.2)
        if min(X.size, Y.size) == 0:
            return
        base = self.level(x, y)
        gap = np.hypot(X, Y) / r
        angle = np.arctan2(Y, X) + self.rng.uniform(0, 6)
        tint = np.asarray(color) * self.rng.uniform(0.75, 1.35) * self.rng.uniform(0.92, 1.08, 3)
        if conifer:
            gap = gap * (1.05 + 0.16 * np.sin(angle * 9))
            height = base + r * 2.6 * (1 - gap)
        else:
            gap = gap * (1.06 + 0.1 * np.sin(angle * 5) + 0.06 * np.sin(angle * 11))
            height = base + r * (0.5 + 1.15 * np.sqrt(np.clip(1 - gap**2, 0, 1)))
            height = height + 0.13 * r * self.grit[area]
        self.put(area, gap < 1, height, self.shade(area, tint, 0.2))

    def grove(self, x, y, count, spread, size=(2.6, 5), pines=0.0):
        for _ in range(count):
            a, d = self.rng.uniform(0, 2 * math.pi), spread * math.sqrt(self.rng.random())
            conifer = self.rng.random() < pines
            self.tree(
                x + d * math.cos(a), y + d * math.sin(a),
                self.rng.uniform(*size), PINE if conifer else LEAF, conifer,
            )

    def lit(self, x, y, r, color):
        area, X, Y = self.window(x, y, r * 3)
        strength = np.exp(-(X**2 + Y**2) / r**2)
        self.glow[area] += strength[..., None] * np.asarray(color, np.float32)

    def row(self, x, y, angle, count, spacing=17, roof=TILE, size=(11, 8), wall=4.5):
        for i in range(count):
            d = i * spacing
            self.house(
                x + d * math.cos(angle) + self.rng.uniform(-1, 1),
                y + d * math.sin(angle) + self.rng.uniform(-2, 2),
                angle + self.rng.uniform(-0.12, 0.12) + (math.pi / 2 if self.rng.random() < 0.18 else 0),
                size[0] * self.rng.uniform(0.85, 1.25), size[1] * self.rng.uniform(0.85, 1.15),
                wall, roof=roof if not isinstance(roof, list) else roof[self.rng.integers(len(roof))],
            )

    def save(self, name, quality=84):
        H, scale = self.top, self.scale
        # Shadow edges travel one column at a time, blending two cells up the light.
        shade = np.zeros(self.shape, np.float32)
        slant = abs(SUN[1] / SUN[0])
        drop = SUN_RISE * math.hypot(1, slant) / scale
        for x in range(1, self.shape[1]):
            edge = np.maximum(shade[:, x - 1], H[:, x - 1])
            shade[1:, x] = np.maximum(-99, (1 - slant) * edge[1:] + slant * edge[:-1] - drop)
        sun = 1 - smooth(0, 0.9, shade - H)
        dy, dx = np.gradient(H, 1 / scale)
        # Roof and cliff edges would otherwise flash as single bright or black pixels.
        dx, dy = np.clip(dx, -2.2, 2.2), np.clip(dy, -2.2, 2.2)
        diffuse = np.clip(-dx * SUN[0] - dy * SUN[1] + SUN[2], 0, None) / np.sqrt(dx**2 + dy**2 + 1)
        hollow = sum(
            weight * np.clip(gaussian_filter(H, r * scale) - H, 0, None)
            for r, weight in ((1.2, 0.20), (5, 0.10), (14, 0.035))
        )
        sky = np.exp(-hollow)
        direct = (diffuse * (0.12 + 0.88 * sun))[..., None] * np.array([1.28, 1.19, 1.04])
        color = self.color * (direct + sky[..., None] * np.array([0.40, 0.44, 0.50]))
        glint = self.wet * np.clip(self.tuft * 0.5 + self.grit * 0.5 - 0.7, 0, 1) * sun
        color = color + glint[..., None] * 0.16 + self.glow
        color = np.clip(color, 0, None)
        color = np.where(color > 0.75, 0.75 + 0.25 * np.tanh((color - 0.75) / 0.25), color)
        # Shadows fall on the map outside the drawn ground.
        dark = 0.5 * (1 - sun)
        alpha = 1 - (1 - self.alpha) * (1 - dark)
        premultiplied = color * self.alpha[..., None]
        out = np.dstack([premultiplied, alpha])
        out = out[: self.shape[0] // 2 * 2, : self.shape[1] // 2 * 2]
        out = (out[::2, ::2] + out[1::2, ::2] + out[::2, 1::2] + out[1::2, 1::2]) / 4
        out[..., :3] /= np.maximum(out[..., 3:], 1e-4)
        image = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
        image.save(OUTPUT / f"{name}.webp", quality=quality, method=6)
        return image


def polar(r, a, x=0.0, y=0.0):
    return x + r * math.cos(a), y + r * math.sin(a)


def ring(r, x=0.0, y=0.0, start=0.0, end=2 * math.pi, steps=120):
    return [np.array([polar(r, a, x, y) for a in np.linspace(start, end, steps)])]


def away(a, b):
    return abs((a - b + math.pi) % (2 * math.pi) - math.pi)


def turn(d, angle):
    c, s = math.cos(angle), math.sin(angle)
    return [line @ np.array([[c, s], [-s, c]]) for line in (trace(d) if isinstance(d, str) else d)]


def meadow(scene, mask, color=GRASS):
    scene.paint(mask, color, 0.15)
    dry = smooth(0.2, 1.6, scene.broad + 0.4 * scene.tuft) * mask * 0.45
    for k, tone in enumerate((0.47, 0.43, 0.25)):
        scene.color[..., k] += (tone - scene.color[..., k]) * dry


def rock(scene, mask, color=ROCK):
    streak = 0.12 * scene.tuft + 0.1 * scene.grit
    for k in range(3):
        scene.color[..., k] += (color[k] * (1 + streak) - scene.color[..., k]) * mask


def minas_tirith():
    s = Scene(944)
    X, Y = s.grid()
    r0, step, rise = 214, 28, 9.5
    centre = lambda i: -i * 7.0
    # Mindolluin's shoulder joins the hill from the west, behind the upper circles.
    spur = smooth(66, 26, np.abs(Y + 4) + 6 * s.tuft) * smooth(-60, -150, X + 9 * s.broad)
    s.ground = np.zeros(s.shape, np.float32)
    gates = [0.0] + [0.92 if i % 2 else -0.92 for i in range(1, 7)]
    apron = 1 - smooth(r0 + 2, r0 + 20, np.hypot(X, Y) + 5 * s.tuft)
    meadow(s, apron)
    for i in range(7):
        gap = np.hypot(X - centre(i), Y)
        r = r0 - i * step
        tier = gap < r
        s.ground = np.where(tier, 3 + i * rise, s.ground).astype(np.float32)
        s.paint(tier.astype(np.float32), (0.56, 0.53, 0.46), 0.1)
        lane = np.exp(-(((gap - (r - 14)) / 2.2) ** 2)) * tier
        s.color += (np.asarray((0.66, 0.62, 0.53)) - s.color) * (0.7 * lane)[..., None]
        if i:
            a = np.arctan2(Y, X - centre(i))
            turnoff = np.abs((a - gates[i] + math.pi) % (2 * math.pi) - math.pi) * gap
            ramp = smooth(5, 3.5, turnoff) * (gap >= r) * (gap < r + 13)
            s.ground += ramp * rise * smooth(r + 13, r, gap)
    crag = np.maximum(s.ground, spur * (56 + 11 * s.crag))
    bare = smooth(0.5, 2.5, crag - s.ground)
    s.ground = crag
    rock(s, bare, (0.43, 0.41, 0.38))
    fringe = smooth(-250, -205, X + 6 * s.tuft)
    s.alpha = np.maximum(s.alpha, smooth(0.12, 0.4, spur)) * fringe
    s.ground *= smooth(-250, -190, X)
    # The keel of rock divides every circle above the first.
    along = (X + 42) / 232
    width = 21 * (1 - np.clip(along, 0, 1)) ** 0.8 + 1.2
    keel = smooth(width + 2.4, width, np.abs(Y) + 0.6 * s.tuft) * (along > 0) * (along < 0.96)
    top = 3 + 6 * rise
    s.ground = np.maximum(s.ground, keel * (top - 1))
    rock(s, keel * (s.ground > top - 6), (0.70, 0.67, 0.61))
    s.start()
    roofs = [SLATE, (0.40, 0.40, 0.39), (0.48, 0.44, 0.38), (0.36, 0.36, 0.36)]
    for i in range(7):
        r, cx, base = r0 - i * step, centre(i), 3 + i * rise
        # The outermost wall is of the dark unbreakable stone of Orthanc.
        s.wall(ring(r - 1.6, cx), 4.2 if i else 6, 5.5 if i else 8, WHITE if i else (0.21, 0.21, 0.22), base)
        count = 22 - 2 * i
        for k in range(count):
            a = (k + 0.5) * 2 * math.pi / count
            if away(a, 0) < 0.12:
                continue
            s.tower(*polar(r - 1.6, a, cx), 3.6, 9 if i else 12, WHITE if i else DARK, base=base)
        for side in (-1, 1):
            a = gates[i] + side * 7 / r
            s.tower(*polar(r - 1, a, cx), 4.8, 15 if i else 21, WHITE if i else (0.42, 0.41, 0.40), base=base)
        if i == 6:
            continue
        for line, radius in enumerate((r - 8.2, r - 20.5)):
            a = 0.0
            while a < 2 * math.pi:
                length = s.rng.uniform(5.5, 11)
                a += (length + s.rng.uniform(0.3, 1.6)) / radius
                x, y = polar(radius, a - length / 2 / radius, cx)
                if away(a, gates[i]) < 9 / radius or away(a, gates[i + 1]) < 8 / radius * line:
                    continue
                if (x > -46 and abs(y) < 23 * (1 - (x + 42) / 232) + 5) or s.level(x, y) > base + 2:
                    continue
                if s.rng.random() < 0.1:
                    s.tree(x, y, s.rng.uniform(2, 3))
                    continue
                s.house(
                    x, y, math.atan2(y, x - cx) + math.pi / 2, length, s.rng.uniform(5.4, 7.2),
                    s.rng.uniform(4, 7.5), roof=roofs[s.rng.integers(4)], base=base, hip=0.9,
                )
    # Citadel: the hall of the kings, the White Tower and the court of the fountain.
    cx, base = centre(6), top
    s.house(cx - 5, -1, 0, 30, 12, 9, 5, (0.62, 0.62, 0.60), base)
    for y in (-9, 7):
        s.house(cx - 6, y, 0, 24, 5, 5, 2, SLATE, base)
    s.tower(cx - 25, -1, 7.5, 21, WHITE, base=base, sides=8)
    s.tower(cx - 25, -1, 4.9, 34, (0.88, 0.87, 0.83), base=base, sides=8)
    s.tower(cx - 25, -1, 2.9, 40, WHITE, (0.86, 0.86, 0.85), base=base)
    for a in np.arange(8) * math.pi / 4:
        s.tower(*polar(6.9, a, cx - 25, -1), 1.1, 24, WHITE, WHITE, base=base)
    X, Y = X - (cx + 21), Y
    lawn = np.hypot(X, Y)
    s.color[lawn < 7] = np.asarray(GRASS) * 0.9
    s.color[lawn < 3] = (0.22, 0.38, 0.44)
    s.tree(cx + 25, 1.6, 2.1, (0.55, 0.53, 0.48))
    for x, y, a, n in ((cx - 12, 20, 0.2, 3), (cx - 14, -22, -0.2, 3), (cx + 6, 21, -0.3, 2), (cx + 6, -22, 0.3, 2)):
        s.row(x, y, a, n, 8, SLATE, (6.5, 5), 4)
    s.grove(-226, 10, 14, 18, (2, 3.6), 0.8)
    return s


def edoras():
    s = Scene(750)
    outline = turn(
        "M-12-210L63-198 127-153 177-81 193 2 178 97 110 168 25 201 -65 192 -137 151 -192 71 -198-22 -166-117 -106-177Z",
        -0.31,
    )[0]
    X, Y = s.grid()
    gap, _ = s.distance([outline], 60)
    inner = s.inside(outline)
    signed = np.where(inner, gap, -gap)
    r = np.hypot(X, Y)
    s.ground = (
        46 * smooth(205, 38, r + 9 * s.broad) + 7 * smooth(56, 47, r + 1.2 * s.tuft) + (0.35 * s.tuft + 1.6 * s.crag) * smooth(60, 90, r)
    ).astype(np.float32)
    s.ground *= smooth(-14, 4, signed)
    s.ground -= 4.5 * np.exp(-(((signed + 9) / 4) ** 2))
    meadow(s, smooth(-26, -10, signed + 4 * s.tuft))
    dy, dx = np.gradient(gaussian_filter(s.ground, 4), 1 / s.scale)
    rock(s, smooth(0.40, 0.72, np.hypot(dx, dy) + 0.05 * s.tuft) * inner * (r > 40) * 0.7)
    for d, w in (
        ("M0 223Q-30 130 6 74T1-48", 8),
        ("M-168-81Q-73-73 0 42Q86-44 177-18", 5),
        ("M-119 126Q-62 147 -10 126T110 124", 5),
        ("M-167-16Q-145-157-22-163T162-23Q186 111 57 161T-167-16", 4),
        ("M-132-22Q-106-133-22-127T132-16Q151 113 24 132T-132-22", 4),
        ("M-76-8Q-62-85 2-80T79-2Q80 87 10 79T-76-8", 4),
        ("M-119 107L-35 28", 4), ("M-32-40L-89-146", 4), ("M33-39L95-154", 4), ("M37 34L128 116", 4),
    ):
        s.road(turn(d, -0.31), w)
    s.paint(1 - smooth(41, 44, r), (0.42, 0.43, 0.24), 0.1)
    # A stream falls beside the road in a stone channel.
    stream, _ = s.distance(turn("M14-30Q14 80 -14 138T10 225", -0.31), 6)
    s.paint(1 - smooth(1.8, 2.8, stream), (0.40, 0.37, 0.31))
    s.paint(1 - smooth(0.9, 1.5, stream), (0.20, 0.34, 0.38), 0.1, 1)
    s.start()
    roads, _ = s.distance(
        turn("M0 223Q-30 130 6 74T1-48", -0.31) + turn("M-168-81Q-73-73 0 42Q86-44 177-18", -0.31)
        + turn("M-119 107L-35 28", -0.31) + turn("M-32-40L-89-146", -0.31)
        + turn("M33-39L95-154", -0.31) + turn("M37 34L128 116", -0.31), 20,
    )
    clear = lambda x, y, d: roads[int((y + 250) * s.scale), int((x + 250) * s.scale)] > d
    for radius, size in ((178, 11), (152, 13), (122, 12), (98, 12), (65, 10)):
        a = 0.0
        while a < 2 * math.pi:
            a += s.rng.uniform(1.3, 1.9) * size / radius
            x, y = polar(radius + s.rng.uniform(-5, 5), a)
            if clear(x, y, 9.5) and s.rng.random() < 0.86:
                s.house(
                    x, y, a + math.pi / 2 + s.rng.uniform(-0.3, 0.3) + (math.pi / 2) * (s.rng.random() < 0.25),
                    size * s.rng.uniform(1, 1.45), size * s.rng.uniform(0.62, 0.8), 3, size * 0.42,
                    np.asarray(THATCH) * s.rng.uniform(0.7, 1.08),
                )
            elif clear(x, y, 6):
                s.grove(x, y, 2, 5, (2, 3.4))
    # Palisade of split logs with a walk behind it.
    s.wall([np.vstack([outline, outline[:1]])], 4.4, 8, TIMBER, 0, 1.4)
    for x, y in turn([np.array([[-18, 204], [17, 204]])], -0.31)[0]:
        s.tower(x, y, 6.5, 15, TIMBER, THATCH, 0)
    # Meduseld on its green terrace, roofed with golden thatch.
    a = -0.31 + math.pi / 2
    gold = (0.80, 0.60, 0.24)
    s.house(0, 0, a, 62, 24, 9, 13, gold, 53)
    s.house(0, 0, a, 50, 34, 5, 7, (0.70, 0.52, 0.22), 53)
    s.house(*polar(4, a + math.pi), a + math.pi / 2, 42, 14, 7, 8, gold, 53)
    for d in (-31, 31):
        s.box(*polar(d, a), a, 2, 3, 25, TIMBER)
    for k in range(9):
        s.box(*polar(33 + k * 1.7, a), a, 1.7, 13, 5.5 - k * 0.75, STONE)
    return s


def isengard():
    s = Scene(81)
    X, Y = s.grid()
    r = np.hypot(X, Y)
    a = np.arctan2(Y, X)
    s.ground = (3.0 * smooth(120, 0, r) - 4 * smooth(196, 60, r) + 0.35 * s.tuft).astype(np.float32)
    s.paint(1 - smooth(206, 222, r + 4 * s.tuft), (0.34, 0.33, 0.23), 0.2)
    churned = smooth(-0.6, 0.9, s.broad + 0.5 * s.tuft) * (r < 200)
    rock(s, churned * 0.8, (0.33, 0.29, 0.24))
    for k in range(8):
        end = 228 if k == 2 else 196
        s.road([np.array([polar(34, k * math.pi / 4), polar(end, k * math.pi / 4)])], 9 if k == 2 else 6, (0.42, 0.40, 0.36))
    for radius in (60, 135, 176):
        s.road(ring(radius), 5, (0.42, 0.40, 0.36))
    pits = [(84, 0), (100, 0.0), (155, 0.17), (155, -0.17), (112, 0.22)]
    for k in range(8):
        for radius, shift in pits:
            x, y = polar(radius + s.rng.uniform(-3, 3), k * math.pi / 4 + math.pi / 8 + shift)
            size = s.rng.uniform(4.5, 8.5)
            area, U, V = s.window(x, y, size * 2)
            gap = np.hypot(U, V) + 0.35 * s.tuft[area]
            mound = np.exp(-(((gap - size) / 2.2) ** 2))
            s.ground[area] += 1.8 * mound - 15 * smooth(size, size - 1.4, gap)
            s.color[area] *= (1 - 0.72 * smooth(size, size - 1.4, gap))[..., None]
            s.color[area] += (np.asarray(DARK) * 1.6 - s.color[area]) * (0.55 * mound)[..., None]
            s.lit(x + 0.5, y + 0.5, size * 0.5, (0.36, 0.12, 0.02))
    s.start()
    # Rows of sheds, barracks and storehouses along the paved streets.
    for radius, size in ((186, 10), (166, 11), (145, 11), (125, 10), (70, 8)):
        angle = 0.0
        while angle < 2 * math.pi:
            angle += s.rng.uniform(1.35, 2.4) * size / radius
            x, y = polar(radius, angle)
            if min(away(angle, k * math.pi / 4) for k in range(8)) * radius < 9:
                continue
            if s.top[int((y + 250) * s.scale), int((x + 250) * s.scale)] < -7:
                continue
            s.house(x, y, angle + math.pi / 2, size * s.rng.uniform(1, 1.5), size * 0.62, 4, 2.6, (0.28, 0.27, 0.27))
    for k in range(70):
        x, y = polar(s.rng.uniform(78, 188), s.rng.uniform(0, 2 * math.pi))
        s.tower(x, y, s.rng.uniform(0.7, 1.3), 1.5, (0.32, 0.24, 0.16))
    # The ring-wall is a natural rampart of rock, hollowed and faced by the Númenóreans.
    crest = 21 + 2.6 * s.tuft + 1.6 * s.grit
    opening = np.abs(X) + np.where(Y > 0, 0, 1e3)
    wall = (crest * smooth(17, 8, np.abs(r - 207) + 1.4 * s.tuft)).astype(np.float32)
    wall *= smooth(7, 10, opening)
    tone = np.asarray((0.36, 0.34, 0.32)) * (1 + 0.1 * s.tuft + 0.09 * s.grit)[..., None]
    s.put((slice(None), slice(None)), wall > 1.5, wall, tone)
    s.wall(ring(207, start=math.pi / 2 + 0.05, end=2.5 * math.pi - 0.05), 5, 22, (0.44, 0.42, 0.39), 0)
    s.box(0, 208, 0, 20, 17, 19, (0.36, 0.35, 0.33))
    for x in (-15, 15):
        s.tower(x, 209, 9, 27, (0.33, 0.32, 0.31), base=0)
    # Orthanc: four many-sided piers welded into one, parting into horns at the top.
    black = (0.105, 0.11, 0.125)
    s.tower(0, 0, 38, 3.5, (0.24, 0.24, 0.25), base=0, sides=8)
    s.tower(0, 0, 23, 62, black, base=0, sides=4)
    for k in range(4):
        x, y = polar(19, k * math.pi / 2 + math.pi / 4)
        s.tower(x, y, 11.5, 68, black, base=0, sides=6)
        s.tower(x * 1.08, y * 1.08, 7, 72, black, (0.19, 0.20, 0.22), base=0, sides=6)
    for k in range(9):
        s.box(0, 38 + k * 1.6, 0, 11, 1.6, 7 - k * 0.7, (0.24, 0.24, 0.25), True)
    return s


def bree():
    s = Scene(496)
    X, Y = s.grid()
    hedge = trace("M-201 1Q-183-152-85-171Q29-222 148-130Q207-92 195-20Q194 144 84 170Q-67 215-155 137Q-198 88-201 1Z")[0]
    inner = smooth(-14, 2, np.where(s.inside(hedge), 1, -1) * np.minimum(s.distance([hedge], 24)[0], 23) + 2 * s.tuft)
    hill = 34 * smooth(105, 12, np.hypot((X - 118) / 1.05, (Y + 118) / 0.8) + 9 * s.broad)
    s.ground = (hill + (1.0 * s.broad + 0.4 * s.tuft) * inner).astype(np.float32)
    meadow(s, np.maximum(inner, smooth(3, 9, hill)))
    dyke, _ = s.distance([hedge], 26)
    s.ground += (3.4 * np.exp(-(((dyke) / 5) ** 2)) - 3 * np.exp(-(((dyke - 9) / 3) ** 2)) * ~s.inside(hedge)).astype(np.float32)
    for x, y, w, h, a, kind in (
        (-153, -62, 42, 30, -0.8, "wheat"), (-60, 156, 44, 26, 0.22, "green"), (-14, 162, 34, 24, 0.2, "wheat"),
        (150, 66, 38, 30, -1.13, "soil"), (-92, -128, 40, 28, -0.53, "stubble"), (-143, 68, 34, 34, 0.5, "green"),
        (-110, 116, 36, 30, 0.6, "soil"), (118, 116, 34, 26, -0.6, "wheat"), (-40, -168, 36, 22, -0.2, "green"),
    ):
        s.field(x, y, w, h, a, kind)
    main = "M-238 11Q-111 3 0 0L229-48", "M-115-208L-40-73 0 0 98 209"
    lanes = "M-162 5Q-123-42-74-65T-14-143", "M-80-61L-93-11", "M-55 4Q-82 72-26 115L61 131", "M-62 71L13 44", "M50-10Q42-73 11-125", "M40-56Q80-92 140-86", "M25 52Q128 79 156-28"
    for d in main:
        s.road(d, 9)
    for d in lanes:
        s.road(d, 4.5)
    s.start()
    paths, _ = s.distance([line for d in main + lanes for line in trace(d)], 26)
    clear = lambda x, y, d: paths[int((y + 250) * s.scale), int((x + 250) * s.scale)] > d
    roofs = [TILE, (0.40, 0.29, 0.20), THATCH, (0.38, 0.34, 0.29)]
    placed = [(-36, 31, 26)]
    for d in main + lanes:
        for line in trace(d):
            for (x0, y0), (x1, y1) in zip(line, line[1:]):
                length = math.hypot(x1 - x0, y1 - y0)
                a = math.atan2(y1 - y0, x1 - x0)
                for t in np.arange(0.5, max(1, length / 7)) * 7 / length:
                    for side in (-1, 1):
                        off = side * s.rng.uniform(10.5, 13)
                        x = x0 + (x1 - x0) * t - off * math.sin(a)
                        y = y0 + (y1 - y0) * t + off * math.cos(a)
                        if not (-180 < x < 178 and -150 < y < 156) or not clear(x, y, 9):
                            continue
                        if any(math.hypot(x - u, y - v) < w for u, v, w in placed) or s.rng.random() < 0.25:
                            continue
                        placed.append((x, y, 14.5))
                        s.house(
                            x, y, a + s.rng.uniform(-0.1, 0.1) + math.pi / 2 * (s.rng.random() < 0.3),
                            s.rng.uniform(10, 14), s.rng.uniform(7, 8.6), 4, roof=roofs[s.rng.integers(4)],
                        )
                        if s.rng.random() < 0.5:
                            s.grove(x - off * math.sin(a), y + off * math.cos(a), 2, 5, (1.8, 3.2))
    # The Prancing Pony: two wings running back into the hill around a yard.
    s.house(-38, 21, -0.05, 38, 12, 9, 6, TILE)
    s.house(-52, 38, 1.52, 28, 11, 8, 5, TILE)
    s.house(-25, 38, 1.52, 26, 11, 8, 5, (0.42, 0.26, 0.17))
    # Hobbit-holes: turfed mounds with round fronts on the slope of the hill.
    for k in range(13):
        x, y = polar(s.rng.uniform(62, 92), 1.6 + k * 0.16, 128, -128)
        if not clear(x, y, 8):
            continue
        area, U, V = s.window(x, y, 9)
        mound = s.level(x, y) + 4.2 * np.sqrt(np.clip(1 - (U / 7.5) ** 2 - (V / 5.4) ** 2, 0, 1))
        s.put(area, (U / 7.5) ** 2 + (V / 5.4) ** 2 < 1, mound, s.shade(area, (0.34, 0.42, 0.19), 0.12))
        s.box(x - 1, y + 5.2, 0, 7, 1.4, 3.2, (0.62, 0.55, 0.42))
        s.box(x - 1, y + 6, 0, 1.8, 0.9, 2.4, (0.22, 0.36, 0.20))
    for x, y, n, spread in ((82, -168, 30, 26), (160, -120, 34, 26), (176, -72, 20, 16), (-112, -103, 14, 14), (44, 178, 12, 12), (-168, 34, 10, 9), (168, 28, 14, 12), (112, -132, 16, 20)):
        s.grove(x, y, n, spread, (2.8, 5))
    # A thick hedge crowns the inner side of the dyke, broken by the gates.
    for (x0, y0), (x1, y1) in zip(hedge, hedge[1:]):
        for t in np.linspace(0, 1, 6)[:-1]:
            x, y = x0 + (x1 - x0) * t + s.rng.uniform(-1.4, 1.4), y0 + (y1 - y0) * t + s.rng.uniform(-1.4, 1.4)
            if clear(x, y, 8):
                s.tree(x, y, s.rng.uniform(2.6, 3.9), (0.12, 0.17, 0.07))
    for x, y, a in ((-199, 9, 0.03), (194, -41, -0.2), (-93, -167, 1.06), (77, 165, 1.13)):
        for side in (-1, 1):
            s.house(x - side * 11 * math.sin(a), y + side * 11 * math.cos(a), a, 11, 8, 6, roof=TILE)
        s.box(x, y, a, 1.6, 16, 6, TIMBER)
    return s


def elven_hall(s, x, y, a, length, width, height=7, roof=(0.33, 0.42, 0.42), wings=True):
    s.house(x, y, a, length, width, height, width * 0.55, roof, hip=0.7)
    if wings:
        s.house(x, y, a + math.pi / 2, length * 0.72, width * 0.66, height * 0.8, width * 0.42, roof, hip=0.7)
    for side in (-1, 1):
        s.tower(*polar(side * length * 0.47, a, x, y), width * 0.17, height + 3, (0.74, 0.71, 0.62), roof)


def rivendell():
    s = Scene(1697)
    X, Y = s.grid()
    shelf = trace("M-185-13Q-143-196 14-187Q183-202 192-39L132 47 20 85-90 79Z")[0]
    gorge = trace("M212-190Q217-14 99 43T-69 104Q-129 99-190 222")
    river, along = s.distance(gorge, 70)
    terrace = s.plateau(shelf, 9)
    # Steep valley walls stand behind the terrace, open to the river on the south.
    r = np.hypot(X / 1.05, Y + 30)
    cliff = smooth(150, 208, r + 11 * s.broad + 4 * s.tuft) * smooth(60, -40, Y + 12 * s.broad)
    area = 1 - smooth(196, 236, r + 12 * s.broad)
    ravine = smooth(34, 12, river + 2.4 * s.tuft)
    s.ground = (18 * terrace + cliff * (40 + 13 * s.crag) + 3 * s.broad * area).astype(np.float32)
    s.ground = (s.ground * (1 - ravine) - 8 * ravine) * smooth(0.05, 0.9, np.maximum(area, ravine * smooth(250, 200, np.hypot(X, Y))))
    meadow(s, np.maximum(area, smooth(30, 16, river + 3 * s.tuft) * smooth(252, 222, np.hypot(X, Y))), (0.26, 0.33, 0.15))
    dy, dx = np.gradient(gaussian_filter(s.ground, 4), 1 / s.scale)
    rock(s, smooth(0.5, 1.1, np.hypot(dx, dy) + 0.1 * s.tuft) * smooth(0.3, 0.8, area), (0.46, 0.44, 0.40))
    for d, w in (
        ("M-194 245Q-128 141-39 19T135-100", 6), ("M-163-17Q-101-122 12-135T171-49", 4),
        ("M-138 29Q-104-61-30-54T112-32", 4), ("M-53 30Q39 38 98-4", 4),
    ):
        s.road(d, w, (0.55, 0.50, 0.39))
    water = (1 - smooth(8.5, 10.5, river + 0.9 * s.tuft)) * smooth(262, 232, np.hypot(X, Y))
    s.paint(water, (0.12, 0.25, 0.27), 0.12, 1)
    rapid = water * smooth(0.55, 1.5, 0.8 * s.tuft + 0.7 * s.grit + 0.7 * np.sin(along * 0.11))
    s.paint(0.75 * rapid, (0.74, 0.79, 0.78), 0.08)
    # Falls pour from the cliff into the head of the ravine and down its sides.
    falls = "M232-122L212-113", "M128-22L142 14", "M18 76L22 92"
    veil, _ = s.distance([line for d in falls for line in trace(d)], 9)
    s.paint(smooth(4.5, 2, veil + 0.8 * s.grit), (0.86, 0.90, 0.90), 0.1)
    s.start()
    roads, _ = s.distance(trace("M-194 245Q-128 141-39 19T135-100M-163-17Q-101-122 12-135T171-49M-138 29Q-104-61-30-54T112-32"), 14)
    house = np.hypot((X - 5) / 1.25, Y + 62)
    for _ in range(1500):
        x, y = s.rng.uniform(-236, 236, 2)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if area[i, j] < 0.5 or river[i, j] < 13 or roads[i, j] < 6 or house[i, j] < 62:
            continue
        density = 0.25 + 0.5 * cliff[i, j] + 0.28 * s.broad[i, j] + 0.3 * (river[i, j] < 36)
        if s.rng.random() < density:
            pine = s.rng.random() < 0.3 + 0.5 * cliff[i, j]
            s.tree(x, y, s.rng.uniform(3, 5.4), PINE if pine else LEAF, pine)
    # The Last Homely House: a long hall with courts, porches and a bell tower.
    X0, Y0 = 5, -62
    s.color[house < 50] = np.asarray((0.50, 0.47, 0.38)) * (1 + 0.08 * s.grit[house < 50])[:, None]
    lawn = (np.hypot((X - 8) / 1.5, Y + 36) < 11) & (s.top < 30)
    s.color[lawn] = (0.29, 0.37, 0.16)
    s.color[np.hypot(X - 8, Y + 36) < 4] = (0.18, 0.36, 0.40)
    slate = (0.30, 0.38, 0.38)
    elven_hall(s, X0, Y0 - 12, 0.05, 66, 18, 11, slate)
    elven_hall(s, X0 - 38, Y0 + 14, 1.35, 42, 14, 8, slate)
    elven_hall(s, X0 + 40, Y0 + 12, 1.8, 42, 14, 8, slate)
    s.house(X0, Y0 - 30, 0.05, 40, 11, 7, 6, slate, hip=0.7)
    s.tower(X0 + 20, Y0 - 24, 5.5, 27, (0.74, 0.71, 0.62), slate, sides=8)
    for x in (-20, -10, 10, 20):
        s.tower(X0 + x, Y0 + 1, 1.2, 8, (0.78, 0.75, 0.66))
    for x, y, a, size in ((-135, -42, -0.45, 20), (112, -112, 0.25, 22), (128, -14, 0.3, 19), (-14, 26, 0.05, 20), (-92, -100, -0.22, 21), (62, -146, 0.25, 18), (-72, 44, 0.6, 16)):
        elven_hall(s, x, y, a, size, size * 0.5, 6, slate, size > 18)
    # One narrow bridge without a parapet.
    s.box(-101, 119, -1.0, 62, 7, 12, (0.62, 0.59, 0.51), True)
    for d in (-24, 0, 24):
        s.box(*polar(d, -1.0, -101, 119), -1.0, 4, 10, 11, (0.55, 0.52, 0.46), True)
    return s


def ship(s, x, y, a, length, sail=True):
    area, X, Y = s.window(x, y, length * 0.75)
    u = (X * math.cos(a) + Y * math.sin(a)) / (length / 2)
    v = (Y * math.cos(a) - X * math.sin(a)) / (length / 2)
    beam = 0.29 * np.sqrt(np.clip(1 - np.abs(u) ** 2.3, 0, 1))
    hull = (np.abs(v) < beam) & (np.abs(u) < 1)
    rim = np.abs(v) > beam - 0.07
    tone = np.where(rim[..., None], (0.80, 0.78, 0.72), np.asarray((0.42, 0.31, 0.20)) * (1 + 0.12 * np.sin(v * length * 2.2))[..., None])
    s.put(area, hull, np.where(rim, 3.4, 2.2) + 3.2 * np.abs(u) ** 3, tone)
    # A swan-necked prow and one yard with a white sail.
    s.tower(*polar(length * 0.5, a, x, y), length * 0.05, 8, WHITE, WHITE, 0)
    if sail:
        bow = u - 0.1 - 0.16 * (1 - (v / 0.5) ** 2)
        s.put(area, (np.abs(bow) < 0.075) & (np.abs(v) < 0.5), 9 + 3 * np.cos(v * 3), s.shade(area, (0.86, 0.85, 0.80), 0.04))
    s.tower(x, y, 0.8, 15, TIMBER)


def grey_havens():
    s = Scene(511)
    X, Y = s.grid()
    port = trace("M-141-169Q-2-231 122-150L194-71 198 74Q165 174 56 190L-96 179-156 133-34 71 11 1-32-91Z")[0]
    basin = trace("M-250-145L-184-145-118-143-28-90 18-9-24 90-100 143-185 145-250 145Z")[0]
    land = s.plateau(port, 6)
    sea = s.inside(basin)
    slope = 11 * smooth(20, 190, np.hypot(X + 60, Y) + 9 * s.broad)
    s.ground = ((5 + slope) * s.plateau(port, 26) * land).astype(np.float32)
    shore = smooth(20, 6, s.distance([basin], 22)[0]) * land
    s.ground += (5 - s.ground) * shore
    meadow(s, land)
    pave = land * smooth(118, 96, np.hypot((X - 40) / 1.15, Y) + 7 * s.tuft)
    s.paint(pave, (0.55, 0.53, 0.47), 0.09)
    water = sea * smooth(-246, -165, X + 9 * s.broad) * smooth(150, 118, np.abs(Y) - 40 * smooth(-200, -150, X) + 7 * s.broad)
    deep = smooth(0, 60, s.distance([basin], 62)[0])
    s.ground[sea] = 0
    s.paint(water, (0.13, 0.31, 0.34), 0.1, 1)
    for k, tone in enumerate((0.20, 0.38, 0.38)):
        s.color[..., k] += (tone - s.color[..., k]) * 0.6 * (1 - deep) * water
    for d in ("M15 0Q95-33 230-74", "M43-10Q86-76 74-151", "M37 1Q44 107 91 164", "M-65 139L60 113 174 58", "M87-30Q148-6 140 66"):
        s.road(d, 6, (0.62, 0.59, 0.51))
    s.start()
    quay = trace("M-184-145L-118-143-28-90 18-9-24 90-100 143-185 145")
    s.wall(quay, 11, 6.5, (0.66, 0.64, 0.57), 0, 0)
    s.wall(trace("M-176 144Q-226 128-226 44"), 9, 6, (0.60, 0.58, 0.52), 0, 0)
    for x, y, a in ((-42, -98, 2.87), (-2, -40, 2.92), (-5, 43, 3.3), (-59, 114, 3.42)):
        s.box(*polar(42, a, x, y), a, 84, 7, 5, (0.46, 0.36, 0.25), True)
        for d in range(6, 84, 13):
            for side in (-3.4, 3.4):
                px, py = polar(d, a, x, y)
                s.tower(px - side * math.sin(a), py + side * math.cos(a), 0.9, 7.5, TIMBER, base=0)
        px, py = polar(46, a, x, y)
        side = -1 if y < -80 else 1
        ship(s, px - side * 13 * math.sin(a) * -1, py + side * 13, a, 36, False)
    ship(s, -160, -56, 0.52, 58)
    ship(s, -164, 36, -0.7, 64)
    white = [(0.52, 0.56, 0.58), (0.44, 0.50, 0.53), (0.60, 0.60, 0.57)]
    roads, _ = s.distance([line for d in ("M15 0Q95-33 230-74M43-10Q86-76 74-151M37 1Q44 107 91 164M-65 139L60 113 174 58M87-30Q148-6 140 66",) for line in trace(d)] + quay, 24)
    placed = [(94, -78, 24), (92, 38, 30), (44, 55, 14)]
    for _ in range(1600):
        x, y = s.rng.uniform(-150, 190), s.rng.uniform(-175, 178)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if land[i, j] < 0.98 or sea[i, j] or not 9.5 < roads[i, j] < 22:
            continue
        if any(math.hypot(x - u, y - v) < w for u, v, w in placed):
            continue
        placed.append((x, y, 14))
        gy, gx = roads[i + 3, j] - roads[i - 3, j], roads[i, j + 3] - roads[i, j - 3]
        s.house(x, y, math.atan2(gy, gx) + math.pi / 2, s.rng.uniform(10, 15), s.rng.uniform(7, 9), 6, roof=white[s.rng.integers(3)], hip=0.7)
    for x, y, a, size in ((94, -78, 0.22, 34), (92, 38, -0.26, 46), (44, 55, 0.05, 20)):
        elven_hall(s, x, y, a, size, size * 0.42, 9, (0.34, 0.42, 0.46))
    # Shipwrights' slips with ribbed keels.
    for x, y, a in ((-92, -122, 0.56), (-86, 126, -0.56)):
        s.box(x, y, a, 46, 15, 6.8, (0.42, 0.33, 0.23), True)
        for d in range(-18, 19, 4):
            s.box(*polar(d, a, x, y), a, 1.1, 12 * math.sqrt(1 - (d / 24) ** 2), 10, (0.60, 0.46, 0.29), True)
    # Lamp towers at the harbour mouth.
    for y in (-144, 144):
        s.tower(-180, y, 9, 20, WHITE, base=0, sides=8)
        s.tower(-180, y, 4.4, 30, WHITE, (0.62, 0.55, 0.36), 0)
        s.lit(-180, y, 4, (0.35, 0.26, 0.10))
    s.tower(-226, 42, 7, 15, WHITE, (0.44, 0.50, 0.53), 0)
    for x, y, n, spread in ((140, 118, 30, 28), (150, -92, 26, 22), (20, -172, 26, 24), (176, 10, 22, 20), (-60, -176, 14, 16), (60, 172, 16, 16), (-90, 166, 10, 10)):
        for _ in range(n):
            x1, y1 = x + s.rng.normal(0, spread / 2), y + s.rng.normal(0, spread / 2)
            i, j = int((y1 + 250) * s.scale), int((x1 + 250) * s.scale)
            if land[i, j] > 0.7 and roads[i, j] > 6:
                s.tree(x1, y1, s.rng.uniform(2.8, 4.8))
    return s


def pelennor():
    """Townlands in map coordinates enlarged eight times around (1248, 944)."""
    at = lambda x, y: ((x - 1248) * 8, (y - 944) * 8)
    move = lambda d: [(line - (1248, 944)) * 8 for line in trace(d)]
    s = Scene(1254, -256, -240, 512, 480)
    s.ground = (0.5 * s.broad).astype(np.float32)
    kinds = ("wheat", "green", "stubble", "soil", "wheat", "green")
    rammas = move("M1226 926L1238 923 1249 922 1259 925 1267 931 1274 941 1275 951 1272 958 1262 964 1251 966 1240 966 1230 962 1223 956Z")[0]
    lanes = move("M1239 938Q1245 929 1257 927M1243 942L1250 932 1263 934 1268 943 1265 949M1236 944Q1245 955 1243 963M1241 950L1252 944M1252 944L1256 961M1254 951L1269 956M1228 952L1231 957 1244 958 1255 955")
    highway = move("M1238 944Q1252 942 1260 947T1276 950M1236 942L1226 927M1236 946L1224 957")
    paths, _ = s.distance(lanes + highway, 30)
    within = s.inside(rammas)
    rim, _ = s.distance([rammas], 30)
    clear = lambda x, y, d: (
        -254 < x < 254 and -238 < y < 238 and paths[int((y + 240) * s.scale), int((x + 256) * s.scale)] > d
        and within[int((y + 240) * s.scale), int((x + 256) * s.scale)]
        and rim[int((y + 240) * s.scale), int((x + 256) * s.scale)] > d and math.hypot(x + 80, y) > 62
    )
    # Strips of farmland follow one another along the slope towards the river.
    spots = []
    for _ in range(1500):
        x, y = s.rng.uniform(-200, 215), s.rng.uniform(-175, 176)
        w, h = s.rng.uniform(26, 44), s.rng.uniform(18, 30)
        if not clear(x, y, 14) or any(math.hypot(x - u, (y - v) * 1.2) < 33 for u, v in spots):
            continue
        spots.append((x, y))
        s.field(x, y, w, h, 0.25 + 0.5 * math.sin(x / 90) + math.pi / 2 * (s.rng.random() < 0.3), kinds[s.rng.integers(6)])
    for line in lanes:
        s.road([line], 3.6)
    s.start()
    for x, y in ((1250, 931), (1266, 944), (1243, 951), (1255, 955), (1231, 957), (1261, 933), (1262, 958), (1246, 927), (1238, 962)):
        x, y = at(x, y)
        a = s.rng.uniform(0, 3)
        s.house(x, y, a, 12, 7, 4, roof=TILE)
        s.house(*polar(9, a + 1.2, x, y), a + math.pi / 2, 10, 6, 3.4, roof=THATCH)
        s.house(*polar(10, a - 2, x, y), a, 8, 5, 3, roof=(0.40, 0.29, 0.20))
        s.grove(*polar(14, a + 3, x, y), 7, 8, (2, 3.4))
    for _ in range(420):
        x, y = s.rng.uniform(-205, 215), s.rng.uniform(-178, 178)
        if clear(x, y, 5) and s.broad[int((y + 240) * s.scale), int((x + 256) * s.scale)] > 0.35:
            s.tree(x, y, s.rng.uniform(1.8, 3.6))
    # Orchards in rows.
    for x, y, a in ((1259, 938, 0.4), (1235, 951, 0.1), (1248, 959, 0.2)):
        x, y = at(x, y)
        for i in range(-3, 4):
            for j in range(-2, 3):
                u, v = polar(i * 6.4, a), polar(j * 6.4, a + math.pi / 2)
                if clear(x + u[0] + v[0], y + u[1] + v[1], 5):
                    s.tree(x + u[0] + v[0], y + u[1] + v[1], 2.3, (0.17, 0.22, 0.09))
    return s


def rammas():
    s = Scene(1254, -256, -240, 512, 480)
    line = (trace("M1226 926L1238 923 1249 922 1259 925 1267 931 1274 941 1275 951 1272 958 1262 964 1251 966 1240 966 1230 962 1223 956")[0] - (1248, 944)) * 8
    s.start()
    s.wall([line], 5, 10, STONE, 0)
    gate = np.array([[212, 45], [208, 73]])
    for x, y in np.vstack([line, gate]):
        s.box(x, y, 0.2, 10, 10, 15, STONE)
        s.box(x, y, 0.2, 7, 7, 14, (0.45, 0.43, 0.38))
    return s


def osgiliath(ruined=False):
    # Drawn at twice the plan's coordinates, turned to face the crossing.
    s = Scene(3320, -240, -240, 480, 480)
    twice = lambda d: [2 * line for line in turn(d, math.radians(-37))]
    banks = twice("M-29-82L-56-79-84-56-100-22-106 9-88 38-72 63-43 76-31 49-24 9-25-32Z M34-72L61-69 81-50 95-25 101 5 88 32 67 60 32 79 16 65 23 40 28 15 28-38Z")
    streets = twice("M-106 0L-24 0M26 0L104 0M-83-56L-53-25-61 17-43 75M-95 29L-39 16M33-45L75-28 64 12 37 73M28 23L78 38M35-70L46-7M-29-69L-25 15-35 53M34-55L28 18 19 61")
    paths, _ = s.distance(streets, 30)
    rim, _ = s.distance(banks, 30)
    town = s.inside(banks[0]) | s.inside(banks[1])
    s.ground = (3 * smooth(0, 6, rim) * town).astype(np.float32)
    s.paint(smooth(-1, 1, np.where(town, rim, -1)), (0.46, 0.43, 0.36) if ruined else (0.55, 0.52, 0.45), 0.16)
    if ruined:
        moss = smooth(0, 1.2, s.broad + 0.5 * s.tuft) * town
        for k, tone in enumerate((0.27, 0.31, 0.16)):
            s.color[..., k] += (tone - s.color[..., k]) * 0.8 * moss
    for line in streets:
        s.road([line], 7, (0.50, 0.47, 0.40) if ruined else (0.63, 0.60, 0.52))
    s.alpha *= smooth(-4, 0, np.where(town, rim, -rim))
    s.start()
    plazas = [(*(2 * turn([np.array([[-54, -24]])], math.radians(-37))[0][0]), 27), (*(2 * turn([np.array([[63, 18]])], math.radians(-37))[0][0]), 23)]
    roofs = [SLATE, (0.44, 0.40, 0.35), (0.50, 0.33, 0.23), (0.36, 0.38, 0.39)]
    placed = []
    for _ in range(9000):
        x, y = s.rng.uniform(-215, 215, 2)
        i, j = int((y + 240) * s.scale), int((x + 240) * s.scale)
        if not town[i, j] or rim[i, j] < 10 or paths[i, j] < 9.5:
            continue
        if any(math.hypot(x - u, y - v) < w for u, v, w in plazas + placed[-900:]):
            continue
        size = s.rng.uniform(8, 13)
        placed.append((x, y, size * 0.95))
        gy, gx = paths[i + 2, j] - paths[i - 2, j], paths[i, j + 2] - paths[i, j - 2]
        a = math.atan2(gy, gx) + math.pi / 2
        if not ruined or s.rng.random() < 0.12:
            s.house(x, y, a, size, size * 0.72, s.rng.uniform(6, 10), roof=roofs[s.rng.integers(4)], hip=0.8)
            continue
        # Roofless shells: broken walls around rubble and young trees.
        c, d = polar(size / 2, a), polar(size * 0.36, a + math.pi / 2)
        corner = [np.array((x + p * c[0] + q * d[0], y + p * c[1] + q * d[1])) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for n in range(4):
            if s.rng.random() < 0.8:
                p, q = corner[n], corner[(n + 1) % 4]
                q = p + (q - p) * s.rng.uniform(0.45, 1)
                m = (p + q) / 2
                s.box(*m, math.atan2(*(q - p)[::-1]), np.hypot(*(q - p)), 1.5, s.rng.uniform(2, 7.5), (0.55, 0.52, 0.45))
        for _ in range(3):
            s.tower(x + s.rng.uniform(-4, 4), y + s.rng.uniform(-3, 3), s.rng.uniform(0.7, 1.6), 1.3, (0.44, 0.41, 0.35))
        if s.rng.random() < 0.3:
            s.tree(x, y, s.rng.uniform(2, 3.6))
    for bank in banks:
        s.wall([bank], 5, 11, STONE, 0, broken=0.55 if ruined else 0)
        for x, y in bank[:-1]:
            if not ruined or s.rng.random() < 0.6:
                s.tower(x, y, 6.5, s.rng.uniform(7, 13) if ruined else 18, STONE, base=0)
    for n, (x, y, r) in enumerate(plazas):
        s.tower(x, y, r * 0.72, 3, WHITE, base=3)
        if ruined:
            # The broken Dome of Stars keeps only part of its drum.
            s.wall(ring(r * 0.55, x, y, 0.6, 4.6), 3, 11, (0.60, 0.58, 0.51), 3, broken=0.4)
            continue
        area, U, V = s.window(x, y, r)
        gap = np.hypot(U, V) / (r * 0.58)
        s.tower(x, y, r * 0.62, 13, WHITE, base=3)
        color = (0.44, 0.52, 0.55) if n == 0 else (0.58, 0.55, 0.47)
        s.put(area, gap < 1, 15 + r * 0.55 * np.sqrt(np.clip(1 - gap**2, 0, 1)), s.shade(area, color, 0.05))
        s.tower(x, y, 1.6, 36, WHITE, (0.70, 0.60, 0.32), base=0)
    return s


def stone_bridge():
    # The central span between the two quays of Osgiliath, in the same frame.
    s = Scene(12, -80, -80, 160, 160, 6)
    s.start()
    a = math.radians(-37)
    s.box(0, 0, a, 128, 17, 9, (0.58, 0.55, 0.48))
    s.box(0, 0, a, 128, 11, 9.3, (0.50, 0.47, 0.41))
    for d in range(-56, 57, 16):
        for side in (-1, 1):
            x, y = polar(d, a)
            s.house(x - side * 10 * math.sin(a), y + side * 10 * math.cos(a), a + math.pi / 2, 7, 8, 4, 2.5, STONE)
    for d in (-24, 0, 24):
        for side in (-1, 1):
            x, y = polar(d, a)
            s.house(x - side * 6 * math.sin(a), y + side * 6 * math.cos(a), a, 12, 6, 14, roof=SLATE)
    return s


def barad_dur(ruined=False):
    s = Scene(2951)
    X, Y = s.grid()
    r = np.hypot(X, Y)
    iron = (0.13, 0.125, 0.135)
    base = smooth(222, 120, r + 16 * s.broad)
    s.ground = (base * (16 + 13 * s.crag) + 20 * smooth(150, 70, r)).astype(np.float32)
    s.ground *= smooth(235, 205, r + 8 * s.broad)
    s.paint(smooth(236, 205, r + 10 * s.broad), (0.17, 0.155, 0.16), 0.2)
    moat, _ = s.distance(ring(172), 26)
    s.ground -= (24 * smooth(13, 7, moat + 1.5 * s.tuft)).astype(np.float32)
    lava = smooth(5.5, 2, moat + 2 * s.tuft) * (0.25 if ruined else 1)
    s.color *= (1 - 0.6 * smooth(13, 7, moat))[..., None]
    s.glow += (lava * (0.75 + 0.25 * s.tuft))[..., None] * np.array([0.72, 0.17, 0.02], np.float32)
    s.start()
    if ruined:
        # Foundations survive the fall, heaped with slabs of the tower.
        for k in range(8):
            a = k * math.pi / 4
            s.wall([np.array([polar(52, a), polar(148, a)])], 15, 15, iron, 26, broken=0.9)
        s.wall(ring(118), 11, 16, iron, 22, broken=0.75)
        for _ in range(520):
            d = 150 * s.rng.random() ** 0.7
            x, y = polar(d, s.rng.uniform(0, 6.3))
            w = s.rng.uniform(3, 17)
            s.box(x, y, s.rng.uniform(0, 3), w, w * s.rng.uniform(0.3, 0.8), s.rng.uniform(2, 13), np.asarray(iron) * s.rng.uniform(0.8, 1.7))
        return s
    # Curtain walls and bastions climb in steps towards the topmost tower.
    for level, (radius, height, count) in enumerate(((148, 34, 16), (118, 48, 14), (88, 64, 12), (58, 82, 8))):
        s.tower(0, 0, radius, height - 6, np.asarray(iron) * (1 + 0.12 * level), base=8, sides=count)
        s.wall([np.array([polar(radius * 0.96, k * 2 * math.pi / count + math.pi / count) for k in range(count + 1)])], 7, height + 4, (0.19, 0.18, 0.19), 8, 2)
        for k in range(count):
            x, y = polar(radius * 0.97, (k + 0.5) * 2 * math.pi / count)
            s.tower(x, y, 9.5, height + 16, iron, (0.17, 0.165, 0.18), base=8, sides=6)
        for _ in range(int(radius * 0.7)):
            x, y = polar(s.rng.uniform(radius - 24, radius - 9), s.rng.uniform(0, 6.3))
            s.box(x, y, math.atan2(y, x), s.rng.uniform(5, 10), s.rng.uniform(4, 9), height + s.rng.uniform(0, 7), (0.15, 0.145, 0.155), True)
            if s.rng.random() < 0.35:
                s.lit(x, y, 1.5, (0.55, 0.20, 0.03))
    for k in range(8):
        a = k * math.pi / 4
        s.house(*polar(103, a), a, 92, 12, 60, 9, iron, 8)
    s.tower(0, 0, 33, 108, iron, base=8, sides=8)
    for k in range(6):
        s.tower(*polar(27, k * math.pi / 3), 8, 116, iron, (0.20, 0.19, 0.21), base=8, sides=6)
    s.tower(0, 0, 17, 136, (0.15, 0.145, 0.155), (0.21, 0.20, 0.22), base=8, sides=8)
    # The bridge to the gate.
    s.box(-176, 0, 0, 66, 13, 30, (0.22, 0.21, 0.21), True)
    return s


def black_gate(ruined=False):
    s = Scene(3019)
    X, Y = s.grid()
    tilt = -math.radians(15)
    u = X * math.cos(tilt) + Y * math.sin(tilt)
    v = Y * math.cos(tilt) - X * math.sin(tilt)
    iron = (0.21, 0.20, 0.20)
    fade = smooth(240, 200, np.hypot(X, Y) + 9 * s.broad)
    # Bare hills close in on both ends of the rampart.
    flank = smooth(92, 176, np.abs(u) + 12 * s.broad) * smooth(150, 70, np.abs(v) + 14 * s.broad)
    s.ground = ((flank * (52 + 17 * s.crag)) * fade).astype(np.float32)
    s.paint(fade * np.maximum(smooth(0.05, 0.4, flank), smooth(95, 50, np.abs(v) + 14 * s.broad)), (0.27, 0.25, 0.24), 0.2)
    s.road(turn("M0-200Q8-90 0 0T-6 200", tilt), 15, (0.33, 0.30, 0.28))
    s.alpha *= fade
    s.start()
    place = lambda d, e: (d * math.cos(tilt) - e * math.sin(tilt), d * math.sin(tilt) + e * math.cos(tilt))
    broken = 0.8 if ruined else 0
    for side in (-1, 1):
        s.wall([np.array([place(side * 20, 0), place(side * 128, 0), place(side * 196, -34)])], 19, 34, iron, 0, 2, broken)
        # The Towers of the Teeth stand on hills at either end.
        x, y = place(side * 138, -4)
        if not ruined:
            s.tower(x, y, 30, 52, iron, base=10, sides=8)
            s.tower(x, y, 20, 82, (0.18, 0.175, 0.18), base=10, sides=8)
            for k in range(8):
                s.tower(*polar(23, k * math.pi / 4, x, y), 4.2, 74, iron, (0.24, 0.23, 0.23), base=10)
            s.lit(x, y, 6, (0.40, 0.14, 0.02))
        x, y = place(side * 26, 0)
        s.box(x, y, tilt, 21, 32, 20 if ruined else 45, iron)
    if not ruined:
        # Two leaves of iron under a guarded arch.
        s.box(0, 0, tilt, 36, 12, 38, (0.25, 0.23, 0.22))
        s.box(0, 0, tilt, 34, 4, 41, (0.33, 0.28, 0.24))
    else:
        for _ in range(420):
            side = 1 if s.rng.random() < 0.5 else -1
            d = s.rng.normal(80, 50) * side
            x, y = place(d, s.rng.normal(0, 17))
            if math.hypot(x, y) < 205:
                w = s.rng.uniform(3, 14)
                s.box(x, y, s.rng.uniform(0, 3), w, w * 0.6, s.rng.uniform(2, 10), np.asarray(iron) * s.rng.uniform(0.8, 1.5))
    for e in (62, 84):
        for d in range(-90, 91, 20):
            if abs(d) > 14 and not ruined:
                s.house(*place(d, e), tilt, 14, 8, 4, 3, (0.25, 0.22, 0.20))
    return s


PLACES = {
    "minas-tirith": minas_tirith,
    "edoras": edoras,
    "isengard": isengard,
    "bree": bree,
    "rivendell": rivendell,
    "grey-havens": grey_havens,
}
# Shown without a separate symbol. Ruins replace the plan by date.
SITES = {
    "pelennor": pelennor,
    "rammas": rammas,
    "osgiliath": osgiliath,
    "osgiliath-ruins": lambda: osgiliath(True),
    "stone-bridge": stone_bridge,
    "barad-dur": barad_dur,
    "barad-dur-ruins": lambda: barad_dur(True),
    "black-gate": black_gate,
    "black-gate-ruins": lambda: black_gate(True),
}

if __name__ == "__main__":
    for slug in sys.argv[1:] or [*PLACES, *SITES]:
        if slug in SITES:
            SITES[slug]().save(slug)
        else:
            plan = PLACES[slug]().save(slug + "-plan")
            # The same view at the size of a map symbol.
            plan.resize((288, 288), Image.LANCZOS).save(OUTPUT / f"{slug}.webp", quality=86, method=6)
        print(slug)
