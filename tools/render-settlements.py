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
        rows, cols = (np.minimum(np.arange(n), np.arange(n)[::-1]) / scale for n in self.shape)
        dark *= smooth(0, 14, np.minimum(rows[:, None], cols[None, :]))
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
    s = Scene(1254, -256, -240, 512, 480, 8.4)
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
    s = Scene(1254, -256, -240, 512, 480, 8.4)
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


def delve(s, mass, rooms, tunnels, height=19, floor=(0.36, 0.34, 0.31)):
    """Cut the roof off a mountain: sunken halls with dressed rims, linked by passages.

    Rooms are (x, y, width, depth, angle, floor colour or None).
    """
    X, Y = s.grid()
    shapes = []
    for x, y, w, h, a, tone in rooms:
        u = (X - x) * math.cos(a) + (Y - y) * math.sin(a)
        v = (Y - y) * math.cos(a) - (X - x) * math.sin(a)
        shapes.append((np.maximum(np.abs(u) - w / 2, np.abs(v) - h / 2), u, v, tone or floor))
    paths, _ = s.distance(tunnels, 16)
    near = np.min([gap for gap, *_ in shapes], axis=0)
    mass = np.maximum(mass, smooth(33, 13, near + 4 * s.broad + 2 * s.tuft))
    s.ground = (mass * (height + 5 + 9 * s.crag + 3 * s.broad)).astype(np.float32)
    s.paint(smooth(0.03, 0.3, mass), ROCK, 0.1)
    rock(s, smooth(0.03, 0.3, mass), (0.41, 0.39, 0.37))
    # Snow lies on the crests around the cut, as on the map.
    snow = smooth(0.1, 0.8, s.crag + 0.3 * s.broad) * smooth(0.15, 0.7, mass)
    for k, tone in enumerate((0.74, 0.76, 0.79)):
        s.color[..., k] += (tone - s.color[..., k]) * 0.8 * snow
    for gap, *_ in [*shapes, (paths - 5,)]:
        rim = gap < 5
        s.ground[rim] = height
        s.color[rim] = (np.asarray((0.55, 0.52, 0.46)) * (1 + 0.07 * s.grit[rim])[:, None])
    for gap, u, v, tone in shapes:
        inside = gap < 0
        s.ground[inside] = 0
        joint = np.minimum(np.abs((u + 400) % 9.5 - 4.75), np.abs((v + 400) % 9.5 - 4.75))
        paved = np.asarray(tone) * (1 + 0.06 * s.tuft + 0.05 * s.grit - 0.22 * (joint < 0.45))[..., None]
        s.color[inside] = paved[inside]
        border = inside & (gap > -4) & (gap < -2.6)
        s.color[border] = np.asarray((0.62, 0.53, 0.33))
    lane = (paths < 5) & (np.min([gap for gap, *_ in shapes[1:]], axis=0) > 0)
    s.ground[lane] = 0
    s.color[lane] = np.asarray((0.45, 0.42, 0.36)) * (1 + 0.08 * s.grit[lane])[:, None]


def pillars(s, x, y, w, h, a, cols, rows, height=16, r=3.1):
    for i in range(1, cols):
        for j in range(1, rows):
            if 2 * i == cols or 2 * j == rows:
                continue
            u, v = i * w / cols - w / 2, j * h / rows - h / 2
            px, py = x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)
            s.tower(px, py, r * 1.45, 2, (0.46, 0.44, 0.40), (0.46, 0.44, 0.40), 0, 8)
            s.box(px, py, a, r * 1.9, r * 1.9, height, (0.60, 0.57, 0.51), True)


def moria():
    s = Scene(1981)
    X, Y = s.grid()
    a = -0.22
    at = lambda x, y: (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a))
    move = lambda d: turn(d, a)
    edge = 0.99 + 0.03 * np.sin(np.arctan2(Y, X) * 5 + 1)
    mass = smooth(248, 196, np.hypot(X, Y) / edge + 9 * s.broad + 3 * s.tuft)
    halls = [(0, 0, 8, 10), (0, -157, 6, 4), (0, 153, 4, 4)]
    for x in (-130, 130):
        halls += [(x, -87, 4, 4), (x, 101, 4, 4), (x, 5, 2, 2)]
    rooms = [(*at(x, y), 19 * c, 19 * r, a, (0.33, 0.33, 0.33) if c == 8 else None) for x, y, c, r in halls]
    # The mined levels sink into the dark between the halls.
    delve(s, mass, rooms, move("M-215 5L214 5" "M-130-87L-130 106M130-100L130 98M-130-86L126-86M-130 101L130 101M0-150L0 150"))
    rift = move("M172-92L191-40 182-14 193 44 181 90")
    chasm, _ = s.distance(rift, 40)
    pit = smooth(12.5, 9, chasm + 1.8 * s.tuft)
    s.ground = (s.ground * (1 - pit) - 46 * pit).astype(np.float32)
    s.color *= (1 - 0.86 * pit)[..., None]
    s.alpha = np.maximum(s.alpha, pit)
    s.glow += (0.5 * smooth(6, 0, chasm + 2 * s.tuft))[..., None] * np.array([0.26, 0.07, 0.01], np.float32)
    # The lake before the western doors.
    lake = smooth(40, 34, np.hypot((X + 236) / 0.75, (Y - 62) / 1.5) + 2.5 * s.tuft) * smooth(-249, -238, X + 1.5 * s.tuft)
    s.ground *= 1 - lake
    s.paint(lake, (0.10, 0.17, 0.18), 0.1, 1)
    s.start()
    for x, y, c, r in halls:
        pillars(s, *at(x, y), 19 * c, 19 * r, a, c, r)
    # The narrow bridge without kerb or rail.
    s.box(*at(186, 5), a, 38, 3.2, 1, (0.62, 0.59, 0.52), True)
    # The doors of Durin between two great hollies.
    s.box(*at(-216, 5), a, 6, 17, 21, (0.50, 0.50, 0.49), True)
    for y in (-10, 20):
        s.tree(*at(-222, y), 6.5, (0.10, 0.17, 0.08))
    # The Great Gates and the stair down to the valley.
    for y in (-6, 16):
        s.box(*at(217, y), a, 11, 11, 25, (0.52, 0.50, 0.46), True)
    for k in range(7):
        s.box(*at(222 + 3 * k, 5), a, 3, 13, 4 - 0.6 * k, STONE, True)
    # Balin's tomb in the chamber of records.
    x, y = at(130, -87)
    s.box(x, y, a, 11, 5, 4, (0.80, 0.80, 0.78), True)
    for x, y, c, r in halls:
        for u in (-0.36, 0.36):
            for v in (-0.36, 0.36):
                s.lit(*at(x + u * 19 * c, y + v * 19 * r), 4.6, (0.34, 0.20, 0.07))
    s.lit(*at(0, 0), 13, (0.26, 0.16, 0.06))
    return s


def erebor():
    s = Scene(1999)
    X, Y = s.grid()
    r, a = np.hypot(X, Y), np.arctan2(Y, X)
    # Six great spurs spread from the Lonely Mountain. The gate opens between the southern two.
    spur = 0.80 + 0.19 * np.cos(6 * (a - math.pi / 3)) + 0.02 * np.sin(a * 3)
    mass = smooth(246, 176, r / spur + 8 * s.broad + 3 * s.tuft)
    gold = (0.58, 0.43, 0.15)
    rooms = [
        (0, -12, 148, 160, 0, (0.31, 0.33, 0.33)), (0, -143, 104, 56, 0, gold), (-128, -32, 56, 68, 0, (0.30, 0.22, 0.18)),
        (128, -32, 56, 68, 0, None), (-114, 68, 52, 52, 0, None), (114, 68, 52, 52, 0, None), (0, 112, 58, 40, 0, None),
    ]
    delve(s, mass, rooms, trace("M0-156L0 150M-128-36L128-36M-112 68L112 68M-128-36L-128 68M128-36L128 68"))
    secret, _ = s.distance(trace("M-150-40Q-176-34-206-66"), 12)
    s.ground[secret < 2.6] = 0
    s.color[secret < 2.6] = (0.40, 0.37, 0.32)
    # Running River springs within the halls and leaves through the Front Gate.
    river, _ = s.distance(trace("M0 100Q4 150 2 246"), 40)
    vale = smooth(30, 17, river + 2 * s.tuft) * smooth(132, 150, Y)
    s.ground *= 1 - vale
    s.color += (np.asarray((0.37, 0.36, 0.33)) * (1 + 0.1 * s.tuft)[..., None] - s.color) * vale[..., None]
    s.alpha *= smooth(250, 232, Y)
    water = smooth(7.5, 6.3, river + 0.5 * s.tuft)
    s.ground[water > 0.5] = -2
    s.paint(water, (0.12, 0.28, 0.32), 0.12, 1)
    foam = water * smooth(0.7, 1.6, s.tuft + 0.7 * s.grit)
    s.paint(0.7 * foam, (0.72, 0.78, 0.78))
    s.road("M-13 140L-12 246", 7, (0.55, 0.52, 0.45))
    # The hoard is heaped across the floor of the lowest hall.
    heap = 9 * smooth(1, 0.1, np.hypot((X - 4) / 47, (Y + 143) / 24) + 0.1 * s.tuft)
    s.ground += heap.astype(np.float32)
    shine = smooth(0.4, 2.5, heap)
    for k, tone in enumerate((0.86, 0.62, 0.20)):
        s.color[..., k] += (tone * (1 + 0.3 * s.grit) - s.color[..., k]) * shine
    s.glow += (shine * np.clip(s.grit - 0.9, 0, 1))[..., None] * np.array([0.5, 0.38, 0.12], np.float32)
    s.start()
    pillars(s, 0, -12, 148, 160, 0, 6, 8, r=3.6)
    for x, y, c in ((128, -32, 4), (-114, 68, 4), (114, 68, 4)):
        pillars(s, x, y, 52, 52, 0, c, 4, 13, 2.4)
    # Throne on its stepped dais.
    for k in range(4):
        s.tower(0, -12, 19 - 4 * k, 1.5 + 1.5 * k, (0.55, 0.51, 0.42), (0.55, 0.51, 0.42) if k == 3 else None, 0, 8)
    s.box(0, -14, 0, 5, 3, 12, (0.72, 0.58, 0.28), True)
    # Forges, anvils and bellows.
    for x, y in ((-142, -50), (-114, -50), (-142, -14), (-114, -14)):
        s.box(x, y, 0, 11, 9, 6, (0.24, 0.22, 0.21), True)
        s.lit(x, y, 5.5, (0.95, 0.36, 0.06))
        s.box(x, y + 9, 0, 4, 2.4, 3, (0.40, 0.41, 0.42), True)
    # Long tables and stores.
    for y in (-54, -10):
        s.box(128, y, 0, 34, 4, 3, TIMBER, True)
    for _ in range(26):
        x, y = s.rng.uniform(92, 136), s.rng.uniform(47, 89)
        s.box(x, y, s.rng.uniform(0, 3), 3.4, 3, 3, (0.42, 0.30, 0.18), True)
    # The Front Gate and its battlement.
    for x in (-24, 24):
        s.box(x, 146, 0, 24, 18, 27, (0.53, 0.51, 0.47), True)
        s.tower(x * 1.6, 151, 10, 33, (0.50, 0.48, 0.45), base=0, sides=8)
    s.box(0, 144, 0, 26, 7, 25, (0.58, 0.55, 0.50), True)
    s.tower(-88, 208, 8, 15, (0.48, 0.46, 0.43), base=4, sides=8)
    for x, y in ((-58, -76), (58, -76), (-58, 54), (58, 54), (-20, 112), (20, 112), (112, -32), (-114, 68), (114, 68)):
        s.lit(x, y, 5, (0.36, 0.22, 0.08))
    s.lit(0, -12, 13, (0.26, 0.18, 0.07))
    return s


def rohan():
    """Farms of the Westfold in map coordinates enlarged eight times around (1018, 870)."""
    s = Scene(2510, -1248, -304, 2496, 608, 2.5)
    at = lambda x, y: ((x - 1018) * 8, (y - 870) * 8)
    lanes = [(line - (1018, 870)) * 8 for line in trace(
        "M875 891Q888 882 894 867L901 854M894 867Q905 866 919 876L926 864M939 872Q943 866 952 868L961 866 967 870Q970 876 967 887"
        "M951 877L945 887M968 886Q977 879 972 868M986 882Q995 877 1005 876L1012 882M1013 882Q1017 870 1032 872T1052 867L1062 878"
        "M1096 879Q1107 872 1121 869L1131 859M1121 869Q1133 867 1142 875L1147 890"
    )]
    snowbourn = [(line - (1018, 870)) * 8 for line in trace("M971 912 Q975 906 973 903 C969 896 981 896 978 888 S986 879 990 874 ")]
    water, _ = s.distance(snowbourn, 60)
    s.ground = (0.5 * s.broad).astype(np.float32)
    paths, _ = s.distance(lanes, 60)
    cell = lambda x, y: (min(s.shape[0] - 1, max(0, int((y + 304) * 2.5))), min(s.shape[1] - 1, max(0, int((x + 1248) * 2.5))))
    clear = lambda x, y, d: abs(x) < 1225 and abs(y) < 262 and paths[cell(x, y)] > d and water[cell(x, y)] > 32 and math.hypot(x + 400, y - 144) > 72
    farms = [at(*p) for p in ((919, 876), (972, 868), (1131, 859), (945, 887), (1005, 876), (1121, 869), (894, 867), (1052, 867), (1142, 875))]
    # Trodden yards, then strips of tilled land and wide horse paddocks close to each farm.
    X, Y = s.grid()
    for x, y in farms:
        s.paint(0.75 * smooth(34, 16, np.hypot(X - x, Y - y) + 6 * s.tuft), (0.47, 0.40, 0.27))
    spots, kinds = [], ("wheat", "green", "stubble", "soil", "green")
    paddocks = []
    for fx, fy in farms:
        for _ in range(260):
            d, a = s.rng.uniform(46, 128), s.rng.uniform(0, 2 * math.pi)
            x, y = polar(d, a, fx, fy)
            if not clear(x, y, 24) or any(math.hypot(x - u, (y - v) * 1.35) < 58 for u, v in spots) or any(math.hypot(x - u, y - v) < 46 for u, v in farms):
                continue
            spots.append((x, y))
            tilt = 0.35 * math.sin(x / 130)
            w, h = s.rng.uniform(46, 60), s.rng.uniform(32, 42)
            if s.rng.random() < 0.45:
                paddocks.append((x, y, w + 4, h + 4, tilt))
                area, U, V = s.window(x, y, 40)
                mask = 1 - smooth(-2, 1, np.maximum(np.abs(U * math.cos(tilt) + V * math.sin(tilt)) - w / 2, np.abs(V * math.cos(tilt) - U * math.sin(tilt)) - h / 2))
                full = np.zeros(s.shape, np.float32)
                full[area] = 0.8 * mask
                s.paint(full, (0.38, 0.42, 0.20), 0.16)
            else:
                s.field(x, y, w, h, tilt, kinds[s.rng.integers(5)])
    # Weathered tones sit closer to the open grassland than the gardens of Gondor do.
    grey = s.color.mean(axis=2, keepdims=True)
    s.color += (0.35 * grey + 0.65 * np.asarray((0.40, 0.38, 0.22)) - s.color) * 0.42
    s.alpha *= 0.86
    for line in lanes:
        s.road([line], 4)
    s.start()
    for x, y in farms:
        a = s.rng.uniform(0, 3)
        s.house(x, y, a, 19, 9, 4, 5, THATCH)
        s.house(*polar(15, a + 1.4, x, y), a + math.pi / 2, 15, 8, 3.6, 4, np.asarray(THATCH) * 0.85)
        s.house(*polar(15, a - 1.7, x, y), a, 12, 7, 3, 3.4, (0.42, 0.33, 0.21))
        s.house(*polar(17, a + 3.1, x, y), a + 1.5, 8, 6, 3, 3, THATCH)
        s.grove(*polar(30, a + 2.3, x, y), 9, 11, (2.6, 4.8))
        for k in range(4):
            s.tower(*polar(22 + 4 * k, a + 0.5, x, y), 1.9, 2.4, (0.62, 0.50, 0.25), (0.62, 0.50, 0.25))
    for x, y, w, h, a in paddocks:
        c, d = np.array(polar(w / 2, a)), np.array(polar(h / 2, a + math.pi / 2))
        o = np.array((x, y))
        corners = [o - c - d, o + c - d, o + c + d, o - c + d]
        for p, q in zip(corners, corners[1:] + corners[:1]):
            m, e = (p + q) / 2, q - p
            s.box(*m, math.atan2(e[1], e[0]), np.hypot(*e), 0.9, 2.2, (0.46, 0.36, 0.23))
        for _ in range(s.rng.integers(3, 8)):
            u, v = s.rng.uniform(-0.8, 0.8, 2)
            coat = [(0.72, 0.68, 0.60), (0.34, 0.20, 0.11), (0.20, 0.14, 0.10), (0.52, 0.36, 0.20)][s.rng.integers(4)]
            s.box(*(o + u * c + v * d), s.rng.uniform(0, 3), 2.6, 1, 1.9, coat)
    for _ in range(900):
        fx, fy = farms[s.rng.integers(len(farms))]
        x, y = polar(s.rng.uniform(40, 200), s.rng.uniform(0, 6.3), fx, fy)
        if clear(x, y, 7) and all(math.hypot(x - u, (y - v) * 1.2) > 35 for u, v in spots):
            s.tree(x, y, s.rng.uniform(2, 4.4))
    return s


def helms_deep():
    s = Scene(3019)
    X, Y = s.grid()
    # The gorge opens to the north-west: u runs out of it, v towards the northern cliff.
    c, d = math.cos(math.radians(222)), math.sin(math.radians(222))
    u, v = X * c + Y * d, X * -d + Y * c
    at = lambda p, q: (p * c - q * d, p * d + q * c)
    line = lambda *points: [np.array([at(*p) for p in points])]
    r = np.hypot(X, Y)
    fade = smooth(246, 205, r + 9 * s.broad)
    half = 33 + 8 * np.sin(u / 34) + 1.35 * np.clip(u - 34, 0, None) + 20 * smooth(-90, -130, u) * smooth(-185, -160, u)
    cliff = smooth(half, half + 15, np.abs(v) + 5 * s.tuft + 6 * s.broad)
    cliff = np.maximum(cliff, smooth(-168, -186, u + 6 * s.broad))
    cliff *= smooth(35, 47, np.hypot(u - 50, v - 38) + 1.5 * s.tuft)
    high = cliff * (44 + 7 * s.crag + 5 * s.broad + 9 * smooth(0, 160, np.abs(v)))
    heel = smooth(44, 35, np.hypot(u - 50, v - 38) + 2 * s.tuft)
    floor = 1.2 * s.broad + 6 * smooth(120, -60, u)
    s.ground = (np.maximum(np.maximum(high, floor), heel * (22 + 0.8 * s.tuft)) * fade).astype(np.float32)
    meadow(s, fade, (0.32, 0.37, 0.18))
    dy, dx = np.gradient(gaussian_filter(s.ground, 3), 1 / s.scale)
    rock(s, smooth(0.45, 0.95, np.hypot(dx, dy) + 0.1 * s.tuft) * fade, (0.47, 0.43, 0.38))
    # The stream runs under the wall, past the foot of the Hornrock and out through the dike.
    stream = line((-160, 8), (-110, -8), (-60, 6), (-10, -10), (32, -16), (70, -14), (104, 10), (140, 4), (190, 14), (250, 6))
    smooth_stream = [np.array([gaussian_filter(np.interp(np.linspace(0, 9, 200), range(10), stream[0][:, k]), 7, mode="nearest") for k in (0, 1)]).T]
    gap, _ = s.distance(smooth_stream, 12)
    s.ground -= (2.5 * smooth(5, 1.5, gap)).astype(np.float32)
    s.paint(smooth(4.6, 3.2, gap + 0.4 * s.tuft) * fade, (0.40, 0.36, 0.28))
    s.paint(smooth(3, 2, gap + 0.3 * s.tuft) * fade, (0.16, 0.29, 0.31), 0.1, 1)
    # Helm's Dike: a trench and rampart across the coomb.
    dike = line(*((172 + 16 * math.cos(q / 95), q) for q in range(-150, 151, 10)))
    bank, _ = s.distance(dike, 22)
    breach = smooth(9, 14, gap) * fade * (1 - cliff)
    s.ground += (9 * np.exp(-((bank / 5) ** 2)) * breach).astype(np.float32)
    outer, _ = s.distance(line(*((183 + 16 * math.cos(q / 95), q) for q in range(-150, 151, 10))), 16)
    s.ground -= (5 * np.exp(-((outer / 4) ** 2)) * breach).astype(np.float32)
    s.road(line((248, 30), (190, 26), (150, 26), (124, 34), (110, 38)), 6)
    s.alpha *= fade
    s.start()
    grey = (0.50, 0.48, 0.44)
    s.wall(line((38, 12), (31, -14), (34, -54)), 9, 21, grey, 5, 1.6)
    s.box(*at(32, -16), math.atan2(d, c), 11, 5, 11, (0.16, 0.16, 0.16), True)
    # The Hornburg: two rings of wall round the tall tower on its heel of rock.
    hx, hy = at(50, 38)
    s.wall(ring(30, hx, hy), 5.5, 13, grey, 22, 1.5)
    for k in range(7):
        s.tower(*polar(30, k * 2 * math.pi / 7 + 0.3, hx, hy), 5, 18, grey, base=22)
    s.wall(ring(17, hx, hy), 4, 19, grey, 22, 1.4)
    s.tower(hx, hy, 10.5, 42, (0.55, 0.53, 0.48), base=22, sides=8)
    s.tower(hx, hy, 6, 50, (0.55, 0.53, 0.48), base=22, sides=8)
    for k in range(9):
        s.house(*polar(23.6, k * 0.7, hx, hy), k * 0.7 + math.pi / 2, 9, 5.5, 5, 2.4, SLATE, 22)
    # The causeway climbs to the great gate.
    for k in range(18):
        s.box(*at(79 + 1.8 * k, 38), math.atan2(d, c), 1.9, 9, 23 - 1.15 * k, STONE, True)
    # Huts and corrals of the Westfolders in the coomb and gorge.
    for p, q in ((128, -52), (140, -72), (120, -78), (134, 84), (146, 66), (-40, 16), (-58, -18), (-78, 20), (-96, 14)):
        s.house(*at(p, q), s.rng.uniform(0, 3), 11, 7, 3.4, roof=THATCH)
    # The Glittering Caves open at the head of the gorge.
    for p, q in ((-166, 4), (-140, 44), (-146, -42)):
        x, y = at(p, q)
        area, U, V = s.window(x, y, 9)
        mouth = np.hypot(U, V) < 7 + 0.8 * s.tuft[area]
        s.top[area] = np.where(mouth, s.level(x, y) - 14, s.top[area])
        s.color[area][mouth] = (0.07, 0.07, 0.09)
        s.lit(x, y, 2.4, (0.20, 0.22, 0.30))
    for _ in range(1500):
        x, y = s.rng.uniform(-235, 235, 2)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if fade[i, j] > 0.8 and gap[i, j] > 7 and heel[i, j] < 0.05 and math.hypot(dx[i, j], dy[i, j]) < 0.8:
            if s.rng.random() < 0.10 + 0.5 * cliff[i, j] * (s.broad[i, j] > -0.2):
                s.tree(x, y, s.rng.uniform(2.4, 4.6), PINE, True)
    return s


def morgul_vale(fallen=True):
    """The city in the pass, first as Minas Ithil and then in the hands of the Nazgûl."""
    s = Scene(2002)
    X, Y = s.grid()
    r = np.hypot(X, Y)
    fade = smooth(246, 200, r + 10 * s.broad)
    cx, cy = 34, 30
    town = np.hypot(X - cx, Y - cy)
    stream, _ = s.distance(trace("M250-96Q150-70 82-104T-70-60Q-112-10-150 40T-250 78"), 90)
    # Black knees of the mountains to the south and east, a lower ridge to the north.
    south = smooth(50, 135, Y - 0.32 * X + 16 * s.broad)
    north = smooth(-128, -190, Y + 0.12 * X + 13 * s.broad)
    east = smooth(130, 215, X + 14 * s.broad) * smooth(20, 60, stream)
    steep = np.maximum(np.maximum(south, 0.8 * north), east) * smooth(112, 142, town + 4 * s.tuft) * smooth(18, 60, stream)
    ledge = smooth(136, 112, town + 4 * s.tuft)
    s.ground = (np.maximum(steep * (50 + 9 * s.crag + 4 * s.broad), ledge * 17) * fade).astype(np.float32)
    meadow(s, fade, (0.24, 0.26, 0.17) if fallen else (0.30, 0.36, 0.18))
    dy, dx = np.gradient(gaussian_filter(s.ground, 3), 1 / s.scale)
    rock(s, smooth(0.32, 0.75, np.hypot(dx, dy) + 0.1 * s.tuft) * fade, (0.23, 0.225, 0.23) if fallen else (0.40, 0.38, 0.35))
    water = smooth(6.5, 5.2, stream + 0.7 * s.tuft) * fade
    s.ground -= 3 * smooth(11, 5, stream)
    if fallen:
        # Wide flats of pale white flowers on both banks.
        flowers = smooth(52, 34, stream + 6 * s.broad) * smooth(8, 13, stream) * (1 - steep) * smooth(-0.7, 0.8, s.tuft + 0.6 * s.grit)
        s.paint(0.72 * flowers * fade, (0.58, 0.63, 0.53), 0.1)
    s.paint(water, (0.16, 0.24, 0.21) if fallen else (0.15, 0.30, 0.33), 0.1, 1)
    s.road("M-250 0Q-190-30-140-28L-74-6", 8, (0.55, 0.53, 0.47))
    # The path to the high pass climbs away to the north-east.
    s.road("M-146-28Q-118-84-52-116T72-152T190-196", 5, (0.48, 0.45, 0.39))
    s.alpha *= fade
    s.start()
    white = (0.56, 0.61, 0.56) if fallen else (0.82, 0.80, 0.73)
    roof = (0.25, 0.28, 0.27) if fallen else (0.42, 0.46, 0.50)
    gate = math.atan2(-2 - cy, -46 - cx)
    s.box(-101, -15, 0.32, 40, 11, 5, white, True)
    for x, y in ((-122, -28), (-118, -15), (-84, -15), (-80, -2)):
        s.tower(x, y, 2.4, 12, white, base=0)
    for level, (radius, count) in enumerate(((104, 13), (72, 10), (43, 8))):
        base = 17 + 9 * level
        s.tower(cx, cy, radius, 0.6, np.asarray(white) * 0.72, None, base, count)
        s.top[(town < radius * 0.93) & (s.top < base + 0.6)] = base
        corners = [np.array(polar(radius, gate + (k + 0.5) * 2 * math.pi / count, cx, cy)) for k in range(count + 1)]
        s.wall([np.array(corners)], 6, 11 + 2 * level, white, base, 1.8)
        for x, y in corners[:-1]:
            s.tower(x, y, 6.2 - level, 19 + 3 * level, white, None if fallen else roof, base, 6)
        for line, inset in enumerate((10.5, 23)):
            a = 0.0
            while level < 2 and a < 2 * math.pi:
                size = s.rng.uniform(7, 12)
                a += (size + s.rng.uniform(0.6, 3)) / (radius - inset)
                if away(a, gate) < 0.13 or (fallen and s.rng.random() < 0.16):
                    continue
                x, y = polar((radius - inset) * math.cos(math.pi / count), a, cx, cy)
                s.house(x, y, a + math.pi / 2, size, 7.4, s.rng.uniform(5, 9), roof=roof, base=base, hip=0.8)
    # The tower of the moon.
    s.tower(cx, cy, 24, 26, white, base=35, sides=8)
    s.tower(cx, cy, 16, 62, white, base=35, sides=8)
    s.tower(cx, cy, 11, 84, np.asarray(white) * 1.08, base=35)
    for k in range(6):
        s.tower(*polar(11.5, k * math.pi / 3, cx, cy), 2, 90, white, white, 35)
    for side in (-1, 1):
        s.tower(*polar(106, gate + side * 0.1, cx, cy), 8, 27, white, base=17, sides=6)
    if fallen:
        # Corpse-light: pale and without warmth, brightest at the topmost course.
        s.glow += (0.11 * smooth(150, 40, town))[..., None] * np.array([0.35, 0.85, 0.62], np.float32) * s.alpha[..., None]
        s.lit(cx, cy, 13, (0.10, 0.30, 0.21))
    else:
        s.lit(cx, cy, 9, (0.16, 0.17, 0.20))
    for _ in range(1300):
        x, y = s.rng.uniform(-235, 235, 2)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if fade[i, j] < 0.8 or stream[i, j] < 14 or town[i, j] < 134 or (abs(y + 20) < 26 and x < -40):
            continue
        if s.rng.random() < (0.10 if fallen else 0.42) * (1.2 - steep[i, j]):
            s.tree(x, y, s.rng.uniform(2.2, 4.8), (0.13, 0.12, 0.10) if fallen else LEAF)
    return s


def caras_galadhon():
    s = Scene(1980)
    X, Y = s.grid()
    r, a = np.hypot(X, Y), np.arctan2(Y, X)
    edge = r + 4 * np.sin(3 * a + 1) + 3 * np.sin(5 * a)
    gate = math.radians(118)
    s.ground = (30 * smooth(196, 30, edge + 5 * s.broad) + 0.5 * s.tuft - 13 * smooth(11, 4, np.abs(edge - 212))).astype(np.float32)
    s.ground[edge > 224] = 0
    meadow(s, smooth(243, 232, edge + 2 * s.tuft), (0.30, 0.40, 0.17))
    s.road([np.array([polar(229 - 4 * math.sin(3 * t + 1) - 3 * math.sin(5 * t), t) for t in np.linspace(0, 2 * math.pi, 160)])], 7, (0.72, 0.71, 0.66))
    s.road([np.array([polar(q, gate - 0.9 * ((196 - q) / 196) ** 1.4 * 3.2) for q in range(196, 26, -4)])], 6, (0.72, 0.71, 0.66))
    for t in (0.4, 2.9, 4.4, 5.5):
        s.road([np.array([polar(q, t + 0.5 * math.sin(q / 60)) for q in range(38, 188, 6)])], 3.6, (0.64, 0.62, 0.54))
    s.paint(smooth(44, 38, r + 1.5 * s.tuft), (0.34, 0.47, 0.18), 0.1)
    s.paint(smooth(11, 9.6, r), (0.80, 0.80, 0.76))
    s.paint(smooth(8.4, 7.4, r), (0.20, 0.38, 0.41), 0.1, 1)
    # A brook runs from the fountain down to Galadriel's glade on the southern slope.
    brook, _ = s.distance(trace("M4 9Q24 50 14 84T46 150T52 186"), 12)
    s.paint(smooth(3, 1.8, brook), (0.24, 0.41, 0.42), 0.1, 1)
    paths = np.minimum(brook, 99)
    bright = s.color.min(axis=2) > 0.5
    s.start()
    s.tower(0, 0, 2, 7, (0.84, 0.84, 0.80))
    rim = [np.array([polar(199 - 4 * math.sin(3 * t + 1) - 3 * math.sin(5 * t), t) for t in np.linspace(gate + 0.06, gate + 2 * math.pi - 0.06, 200)])]
    s.wall(rim, 7, 13, (0.38, 0.45, 0.27), 0, 0.4)
    # The bridge of white stone and the overlapping ends of the wall at the gate.
    s.box(*polar(212, gate), gate, 34, 10, 2.4, (0.76, 0.75, 0.70), True)
    for side in (-1, 1):
        s.tower(*polar(199, gate + side * 0.075), 6.5, 21, (0.74, 0.74, 0.68), (0.46, 0.55, 0.50), 0)
        s.lit(*polar(199, gate + side * 0.075), 3, (0.34, 0.30, 0.16))
    placed = [(0, 0, 44)]

    def mallorn(x, y, size, house):
        # Many boughs spread in tiers. A flet of pale wood shows between them.
        base = s.level(x, y)
        if house:
            area, U, V = s.window(x, y, size)
            s.put(area, np.hypot(U, V) < size * 0.6, base + size * 2.1, s.shade(area, (0.60, 0.55, 0.44), 0.08))
            elven_hall(s, x, y, s.rng.uniform(0, 3), size * 0.72, size * 0.42, size * 2.1 + 2.5, (0.62, 0.66, 0.62), False)
        for k in range(26):
            t = k * 2.4 + s.rng.uniform(-0.2, 0.2)
            q = size * (s.rng.uniform(0.6, 0.96) if house else 0.92 * math.sqrt((k + 0.3) / 26))
            px, py = polar(q, t, x, y)
            area, U, V = s.window(px, py, size * 0.42)
            gap = np.hypot(U, V) / (size * s.rng.uniform(0.2, 0.34))
            gap = gap * (1 + 0.12 * s.grit[area])
            top = base + size * (1.9 - 0.75 * (q / size) ** 2) + size * 0.34 * np.sqrt(np.clip(1 - gap**2, 0, 1))
            tone = np.asarray((0.55, 0.42, 0.15)) * s.rng.uniform(0.78, 1.18) * np.array([1, s.rng.uniform(0.93, 1.08), 1])
            s.put(area, gap < 1, top + 0.5 * s.grit[area], s.shade(area, tone, 0.2))

    homes = []
    for _ in range(5000):
        x, y = polar(188 * math.sqrt(s.rng.random()), s.rng.uniform(0, 6.3))
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        size = s.rng.uniform(11, 17)
        if edge[i, j] > 184 - 0.4 * size or paths[i, j] < size * 0.8 or bright[i - 9 : i + 10, j - 9 : j + 10].any():
            continue
        if any(math.hypot(x - u, y - v) < 0.78 * (size + w) for u, v, w in placed):
            continue
        placed.append((x, y, size))
        house = s.rng.random() < 0.3
        mallorn(x, y, size, house)
        if house:
            homes.append((x, y))
    # The greatest tree bears the hall of Celeborn and Galadriel.
    mallorn(-31, -36, 25, True)
    for x, y in homes + [(-31, -36)]:
        s.lit(*polar(6, s.rng.uniform(0, 6), x, y), 3, (0.30, 0.27, 0.16))
    return s


def esgaroth():
    s = Scene(2941)
    X, Y = s.grid()
    r, a = np.hypot(X, Y), np.arctan2(Y, X)
    plank = (0.45, 0.36, 0.25)
    # Timber quarters on piles around a round market pool, parted by water lanes.
    outer = 142 + 9 * np.sin(3 * a + 0.6) + 6 * np.sin(5 * a + 2)
    cuts = [0.55, 1.75, 2.75, 4.05, 5.2]
    lane = np.min([np.abs((a - c + math.pi) % (2 * math.pi) - math.pi) * r for c in cuts], axis=0)
    deck = (r > 41) & (r < outer) & (lane > 5.5)
    s.start()
    grain = 1 + 0.10 * np.sin(np.where(np.cos(a * 5) > 0, X, Y) * 3.4) + 0.08 * s.tuft + 0.06 * s.grit
    full = (slice(None), slice(None))
    s.put(full, deck, np.full(s.shape, 5.0, np.float32), np.asarray(plank) * grain[..., None])
    s.ground = s.top.copy()
    # Piles along every edge, steps to the water and footbridges over the lanes.
    for k in range(230):
        t = k * 2 * math.pi / 230
        for q in (40, 142 + 9 * math.sin(3 * t + 0.6) + 6 * math.sin(5 * t + 2)):
            if min(away(t, c) for c in cuts) * q > 6 and (q > 41 or k % 3 == 0):
                s.tower(*polar(q, t), 1.3, 7.4, TIMBER, TIMBER, 0)
    for c in cuts:
        for q in (62, 118):
            s.box(*polar(q, c), c, 6, 16, 6.4, (0.54, 0.44, 0.31), True)
    # The long bridge to the western shore, with its guardhouse.
    s.box(-192, 6, 0.02, 116, 11, 5.4, (0.50, 0.41, 0.29), True)
    for k in range(20):
        for side in (-6, 6):
            s.tower(-248 + 6 * k, 5 + side + 0.02 * 6 * k, 1.1, 7.6, TIMBER, TIMBER, 0)
    for side in (-1, 1):
        s.house(-133, 6 + side * 13, 0, 13, 11, 13, roof=(0.36, 0.27, 0.19), base=5)
    s.box(-133, 6, 0, 4, 16, 13, TIMBER, True)
    roofs = [(0.40, 0.29, 0.19), (0.34, 0.26, 0.19), THATCH, (0.45, 0.31, 0.20), (0.37, 0.33, 0.28)]
    great = (64, -68)
    placed = [(*great, 32), (-133, 6, 24)]
    for q, size in ((52, 12), (70, 12), (88, 12), (106, 12.5), (125, 12)):
        t = 0.0
        while t < 2 * math.pi - 0.1:
            w = size * s.rng.uniform(0.9, 1.35)
            t += (w + s.rng.uniform(0.5, 3)) / q
            x, y = polar(q + s.rng.uniform(-1.5, 1.5), t)
            if min(away(t, c) for c in cuts) * q < 12 or (abs(y - 6) < 9 and x < -50):
                continue
            if any(math.hypot(x - u, y - v) < d for u, v, d in placed) or s.rng.random() < 0.08:
                continue
            s.house(x, y, t + math.pi / 2 * (s.rng.random() < 0.72), w, size * 0.68, 9 if q < 60 else 6, roof=roofs[s.rng.integers(5)], base=5)
    # The great house of the Master.
    s.house(*great, -0.8, 44, 19, 13, 10, (0.45, 0.30, 0.17), 5)
    s.house(*great, -0.8 + math.pi / 2, 30, 13, 11, 7, (0.45, 0.30, 0.17), 5)
    s.tower(*polar(17, -0.8, *great), 4, 30, TIMBER, (0.46, 0.42, 0.30), 5, 6)
    # Boats in the pool, at the quays and out on the lake.
    for x, y, t, n in ((-12, -14, 0.5, 13), (15, 12, 2.2, 14), (3, -26, 0.1, 11), (-20, 16, 1.2, 12), (182, 40, 1.4, 22), (176, -60, 1.9, 20), (60, 178, 0.1, 22), (-70, 172, 2.7, 20), (-60, -178, 0.4, 20), (40, -188, 3.0, 23)):
        area, U, V = s.window(x, y, n)
        p, q = (U * math.cos(t) + V * math.sin(t)) / n * 2, (V * math.cos(t) - U * math.sin(t)) / n * 2
        beam = 0.27 * np.sqrt(np.clip(1 - np.abs(p) ** 2.4, 0, 1))
        rim = np.abs(q) > beam - 0.09
        s.put(area, np.abs(q) < beam, np.where(rim, 2.4, 1.2), np.where(rim[..., None], (0.52, 0.40, 0.26), (0.30, 0.21, 0.13)))
    for _ in range(90):
        x, y = polar(s.rng.uniform(44, 140), s.rng.uniform(0, 6.3))
        if deck[int((y + 250) * s.scale), int((x + 250) * s.scale)] and s.top[int((y + 250) * s.scale), int((x + 250) * s.scale)] < 6:
            s.box(x, y, s.rng.uniform(0, 3), 2.6, 2.2, 2.2, [(0.55, 0.41, 0.24), (0.50, 0.24, 0.16), (0.36, 0.40, 0.42)][s.rng.integers(3)])
    return s


def dale():
    s = Scene(1541)
    X, Y = s.grid()
    outline = trace("M-140-120Q-90-190 0-184T126-128Q176-60 170 14T112 140Q40 196-60 178T-168 84Q-190-20-140-120Z")[0]
    gap, _ = s.distance([outline], 60)
    inner = s.inside(outline)
    signed = np.where(inner, gap, -gap)
    s.ground = (6 * smooth(-4, 6, signed) + 9 * smooth(150, 20, np.hypot(X + 10, Y + 20) + 8 * s.broad)).astype(np.float32) * inner
    meadow(s, smooth(-44, -16, signed + 3 * s.tuft + 5 * s.broad), (0.34, 0.38, 0.19))
    s.paint(smooth(0, 5, signed) * smooth(0.9, -0.3, s.broad + 0.3 * s.tuft) * 0.8, (0.50, 0.46, 0.38), 0.12)
    streets = "M-6-184Q-16-100-8-20Q0 90-16 184", "M-176 10Q-90-10-8-20T168-10", "M-120-110Q-70-70-8-20Q60 50 104 118", "M-128 128Q-66 60-8-20Q50-90 100-128", "M-98-60Q-118 20-84 84Q-10 130 72 84Q112 10 82-70Q0-128-98-60"
    for d in streets:
        s.road(d, 6.5, (0.62, 0.58, 0.49))
    # Channels cut by the dwarves carry clear water beside the streets.
    canal, _ = s.distance(trace("M64-160Q34-90 44-20T22 176"), 9)
    s.paint(smooth(4.2, 3.4, canal) * inner, (0.60, 0.57, 0.50))
    s.paint(smooth(2.7, 2, canal) * inner, (0.17, 0.35, 0.39), 0.1, 1)
    square = np.hypot(X + 8, Y + 20)
    s.paint(smooth(31, 29, square), (0.66, 0.61, 0.51), 0.08)
    s.start()
    paths, _ = s.distance([line for d in streets for line in trace(d)], 60)
    roofs = [TILE, (0.52, 0.29, 0.17), (0.40, 0.27, 0.19), SLATE, (0.50, 0.35, 0.20)]
    placed = [(-8, -20, 36), (-62, -122, 24)]
    for _ in range(9000):
        x, y = s.rng.uniform(-180, 175, 2)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if signed[i, j] < 13 or paths[i, j] < 9 or canal[i, j] < 8.5:
            continue
        size = s.rng.uniform(9.5, 14)
        if any(math.hypot(x - u, y - v) < 0.5 * size + w for u, v, w in placed):
            continue
        placed.append((x, y, 0.52 * size))
        gy, gx = paths[i + 3, j] - paths[i - 3, j], paths[i, j + 3] - paths[i, j - 3]
        s.house(x, y, math.atan2(gy, gx) + math.pi / 2 * (s.rng.random() < 0.7), size, size * 0.68, s.rng.uniform(6, 9), roof=roofs[s.rng.integers(5)])
    pale = (0.66, 0.61, 0.52)
    s.wall([np.vstack([outline, outline[:1]])], 6.5, 15, pale, 2, 1.5)
    for k in range(0, len(outline) - 1, max(1, len(outline) // 16)):
        s.tower(*outline[k], 7, 21, pale, (0.44, 0.27, 0.18), 2, 8)
    for x, y, a in ((-6, -184, 0), (-16, 184, 0), (-178, 10, 1.57)):
        for side in (-1, 1):
            s.tower(*polar(side * 10, a, x, y), 7.5, 25, pale, SLATE, 2, 8)
        s.box(x, y, a, 14, 9, 17, pale, True)
    # Bell tower, fountain and market stalls on the square, the king's hall to the north.
    s.box(-32, -42, 0.4, 13, 13, 30, pale)
    s.house(-32, -42, 0.4, 12, 12, 30, 12, (0.36, 0.45, 0.42), hip=1)
    s.tower(-6, -18, 6.5, 2.4, pale)
    s.tower(-6, -18, 1.4, 6, pale, pale)
    for k in range(11):
        s.house(*polar(20, 0.3 + k * 0.5, -6, -18), 0.3 + k * 0.5, 4.4, 3.8, 2.2, 1.6, [(0.62, 0.22, 0.15), (0.72, 0.62, 0.40), (0.26, 0.38, 0.46)][k % 3])
    s.house(-62, -122, 0.5, 44, 17, 14, 9, (0.30, 0.40, 0.40), hip=0.6)
    s.house(-62, -122, 0.5 + math.pi / 2, 30, 13, 12, 7, (0.30, 0.40, 0.40), hip=0.6)
    for _ in range(330):
        x, y = s.rng.uniform(-200, 200, 2)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if (signed[i, j] > 10 and paths[i, j] > 12 and canal[i, j] > 6 and s.top[i, j] - s.ground[i, j] < 1) or (-24 < signed[i, j] < -9 and s.rng.random() < 0.3):
            s.tree(x, y, s.rng.uniform(2.6, 4.6))
    return s


def hobbiton():
    """Hobbiton and the Hill. The Water runs along the north, where the atlas draws it."""
    s = Scene(1420)
    X, Y = s.grid()
    r = np.hypot(X, Y)
    land = 1 - smooth(204, 244, r + 11 * s.broad + 4 * s.tuft)
    hill = np.hypot((X - 22) / 1.35, Y + 206)
    s.ground = ((46 * smooth(84, 8, hill + 5 * s.broad) + 2.2 * s.broad + 0.4 * s.tuft) * land).astype(np.float32)
    meadow(s, land, (0.295, 0.35, 0.165))
    river, _ = s.distance(trace("M-250-127Q-150-124-60-125T96-121T250-105"), 60)
    s.ground = np.where(river < 24, s.ground * smooth(12, 24, river), s.ground).astype(np.float32)
    bed = smooth(13.5, 11, river + 1.3 * s.tuft) * smooth(246, 214, r)
    s.paint(smooth(18, 13, river + 2 * s.tuft) * smooth(246, 214, r), (0.27, 0.31, 0.15), 0.16)
    s.paint(bed, (0.13, 0.27, 0.28), 0.1, 1)
    for x, y, w, h, a, kind in (
        (-168, 40, 52, 34, 0.2, "wheat"), (-120, 88, 46, 32, 0.25, "green"), (-176, 92, 38, 30, 0.22, "soil"),
        (-62, 150, 54, 34, 0.1, "stubble"), (0, 172, 46, 32, 0.1, "green"), (72, 160, 52, 36, -0.12, "wheat"),
        (134, 120, 46, 36, -0.3, "soil"), (176, 62, 38, 34, -0.4, "green"), (-150, -70, 48, 32, 0.1, "green"),
        (142, -58, 50, 34, 0.15, "wheat"), (-118, -182, 42, 26, -0.25, "stubble"),
    ):
        s.field(x, y, w, h, a, kind)
    lanes = "M-10 4Q-6-60-14-122T-4-152Q12-160 44-158T92-168", "M-112-26Q-90 24-54 48T40 62T138 40", "M-58 47Q-62 88-90 122", "M42 62Q50 96 40 130", "M-14-146Q-60-150-112-160", "M70 20Q84-44 78-84"
    main = "M-246-54Q-120-26 0 4T246 60",
    for d in main:
        s.road(d, 8.5)
    for d in lanes:
        s.road(d, 4.6)
    s.start()
    paths, _ = s.distance([line for d in lanes + main for line in trace(d)], 30)
    cell = lambda x, y: (int((y + 250) * s.scale), int((x + 250) * s.scale))
    taken = [(26, -92, 26), (-46, 18, 20), (-150, -70, 30), (142, -58, 32)]
    free = lambda x, y, d: abs(x) < 236 and abs(y) < 236 and paths[cell(x, y)] > d and river[cell(x, y)] > 20 + d / 3 and all(math.hypot(x - u, y - v) > w for u, v, w in taken)

    def hole(x, y, size, door):
        """A turfed mound with a round door and a small walled garden."""
        area, U, V = s.window(x, y, size * 1.2)
        reach = (U / size) ** 2 + (V / (size * 0.72)) ** 2
        s.put(area, reach < 1, s.level(x, y) + size * 0.55 * np.sqrt(np.clip(1 - reach, 0, 1)), s.shade(area, (0.31, 0.39, 0.17), 0.13))
        s.box(x, y + size * 0.72, 0, size * 0.95, 1.6, size * 0.42, (0.66, 0.60, 0.46))
        s.tower(x, y + size * 0.80, size * 0.13, size * 0.34, door, door)
        s.box(x + size * 0.45, y - size * 0.1, 0, 1.3, 1.3, size * 0.72, (0.50, 0.33, 0.24))
        for k in range(3):
            s.box(x + (k - 1) * size * 0.38, y + size * 1.15, 0, size * 0.24, size * 0.30, 0.8, ((0.42, 0.44, 0.18), (0.62, 0.45, 0.20), (0.50, 0.24, 0.22))[k])

    doors = [(0.18, 0.36, 0.20), (0.58, 0.44, 0.16), (0.20, 0.30, 0.42), (0.50, 0.20, 0.14)]
    # Bag End under the crown of the Hill, Bagshot Row in the bank below it.
    hole(30, -204, 19, (0.13, 0.42, 0.18))
    hole(-2, -196, 8, (0.13, 0.42, 0.18))
    for k in range(3):
        hole(8 + 21 * k, -171 + 2 * k, 7.5, doors[k])
    # The Party Tree stands alone in its field.
    s.tree(-56, -174, 11, (0.17, 0.25, 0.09))
    # The mill beside the bridge, with its wheel in the stream.
    s.box(-13, -123, 1.5, 34, 8, 5, (0.60, 0.55, 0.45), True)
    s.house(16, -99, 0.05, 19, 13, 9, 6, (0.40, 0.27, 0.18), base=1)
    s.box(16, -108, 0, 12, 3, 9, TIMBER, True)
    s.house(35, -95, 1.5, 15, 10, 6, 5, THATCH, base=1)
    # The old Grange and the inn, larger than the houses round them.
    s.house(-46, 18, 0.24, 36, 14, 7, 7, THATCH)
    s.house(-62, 32, 1.8, 20, 11, 6, 5, THATCH)
    s.house(56, -14, 0.24, 26, 12, 7, 6, TILE)
    for d in main + lanes:
        for line in trace(d):
            for (x0, y0), (x1, y1) in zip(line, line[1:]):
                length, a = math.hypot(x1 - x0, y1 - y0), math.atan2(y1 - y0, x1 - x0)
                for t in np.arange(0.5, max(1, length / 9)) * 9 / length:
                    side = s.rng.choice((-1, 1)) * s.rng.uniform(15, 21)
                    x, y = x0 + (x1 - x0) * t - side * math.sin(a), y0 + (y1 - y0) * t + side * math.cos(a)
                    if math.hypot(x, y) > 178 or y < -90 or not free(x, y, 11) or s.rng.random() < 0.35:
                        continue
                    taken.append((x, y, 25))
                    if s.rng.random() < 0.55:
                        hole(x, y, s.rng.uniform(8, 11), doors[s.rng.integers(4)])
                    else:
                        s.house(x, y, a + s.rng.uniform(-0.15, 0.15), s.rng.uniform(12, 16), s.rng.uniform(8, 9.5), 3.4, 3.8, (THATCH, TILE, (0.40, 0.29, 0.20))[s.rng.integers(3)])
                    s.grove(*polar(14, s.rng.uniform(0, 6.3), x, y), 3, 5, (2, 3.6))
    for _ in range(520):
        x, y = s.rng.uniform(-215, 215, 2)
        if math.hypot(x, y) < 214 and free(x, y, 7) and s.top[cell(x, y)] - s.ground[cell(x, y)] < 0.6 and (s.broad[cell(x, y)] > 0.75 or 17 < river[cell(x, y)] < 24 or s.rng.random() < 0.10):
            s.tree(x, y, s.rng.uniform(2.6, 4.8))
    return s


def weathertop(ruined=False):
    s = Scene(1409)
    X, Y = s.grid()
    r, a = np.hypot(X, Y), np.arctan2(Y, X)
    rim = r + 13 * s.broad + 9 * np.sin(3 * a + 0.8) + 5 * s.crag
    s.ground = (88 * smooth(226, 60, rim) ** 1.35 + 3.4 * s.crag * smooth(228, 170, rim) * smooth(52, 84, r)).astype(np.float32)
    # The flat top of the hill.
    top = float(np.median(s.ground[r < 40]))
    s.ground += ((top - s.ground) * smooth(82, 60, r + 2 * s.tuft)).astype(np.float32)
    meadow(s, smooth(240, 206, rim), (0.34, 0.36, 0.19))
    dy, dx = np.gradient(gaussian_filter(s.ground, 5), 1 / s.scale)
    rock(s, smooth(0.62, 0.95, np.hypot(dx, dy) + 0.16 * s.tuft + 0.1 * s.broad) * smooth(236, 200, rim) * 0.85, (0.45, 0.42, 0.37))
    # A path winds up from the west side.
    turnings = np.linspace(0, 1, 90)
    path = np.array([polar(222 - 150 * t, math.pi + 4.3 * t) for t in turnings])
    s.road([path], 6, (0.52, 0.46, 0.34))
    s.paint(smooth(66, 58, r + 3 * s.tuft) * (0.55 if ruined else 0.9), (0.47, 0.44, 0.37), 0.14)
    if ruined:
        moss = smooth(0.1, 1.2, s.broad + 0.6 * s.tuft) * smooth(74, 60, r)
        for k, tone in enumerate((0.29, 0.33, 0.17)):
            s.color[..., k] += (tone - s.color[..., k]) * 0.85 * moss
    s.start()
    pale = (0.58, 0.55, 0.48)
    if ruined:
        # A tumbled ring of ancient stonework crowns the summit.
        s.wall(ring(54), 8, 9, pale, top, broken=0.75)
        s.wall(ring(30, start=0.5, end=5.2), 6, 7, pale, top, broken=0.85)
        for _ in range(330):
            x, y = polar(s.rng.normal(50, 17), s.rng.uniform(0, 6.3))
            w = s.rng.uniform(1.4, 5)
            s.box(x, y, s.rng.uniform(0, 3), w, w * s.rng.uniform(0.5, 0.9), s.rng.uniform(1, 3.4), np.asarray(pale) * s.rng.uniform(0.7, 1.1))
        # The cairn in the middle, where the stones were blackened by fire.
        s.color[np.hypot(X, Y - 2) < 10] *= 0.42
        for _ in range(34):
            x, y = polar(6 * math.sqrt(s.rng.random()), s.rng.uniform(0, 6.3))
            s.tower(x, y, s.rng.uniform(1, 2), 3.4, (0.36, 0.34, 0.31), (0.36, 0.34, 0.31), top)
    else:
        # The tall watchtower of Amon Sûl inside its ring wall.
        s.wall(ring(54), 7, 17, pale, top, 1.5)
        for k in range(8):
            s.tower(*polar(54, k * math.pi / 4 + 0.39), 7.5, 23, pale, SLATE, top, 8)
        s.tower(0, 0, 29, 24, pale, base=top, sides=8)
        s.tower(0, 0, 20, 62, (0.64, 0.61, 0.54), base=top)
        s.tower(0, 0, 13, 76, (0.66, 0.63, 0.56), (0.34, 0.41, 0.45), top, 8)
        for k in range(6):
            s.house(*polar(41, k * math.pi / 3 + 0.2), k * math.pi / 3 + 0.2 + math.pi / 2, 16, 9, 6, 5, SLATE, top)
        s.box(-54, 0, 0, 14, 13, 20, pale)
    for _ in range(300):
        x, y = polar(s.rng.uniform(92, 224), s.rng.uniform(0, 6.3))
        i, j = min(1199, int((y + 250) * s.scale)), int((x + 250) * s.scale)
        gap = np.min(np.hypot(path[:, 0] - x, path[:, 1] - y))
        if gap > 9 and s.broad[i, j] + 0.5 * s.tuft[i, j] > 0.45:
            s.tree(x, y, s.rng.uniform(2.2, 4.2), (0.16, 0.20, 0.09))
    return s


def dol_guldur():
    s = Scene(1050)
    X, Y = s.grid()
    r = np.hypot(X, Y)
    iron = (0.205, 0.20, 0.19)
    rim = r + 15 * s.broad + 5 * s.crag
    s.ground = (62 * smooth(205, 40, rim) + 7 * s.crag * smooth(214, 168, rim) * smooth(40, 90, r)).astype(np.float32)
    s.paint(smooth(238, 200, rim), (0.215, 0.205, 0.15), 0.2)
    dy, dx = np.gradient(gaussian_filter(s.ground, 5), 1 / s.scale)
    rock(s, smooth(0.42, 0.85, np.hypot(dx, dy) + 0.12 * s.tuft) * smooth(232, 196, rim), (0.27, 0.255, 0.235))
    road = np.array([polar(226 - 172 * t, 2.2 + 3.6 * t) for t in np.linspace(0, 1, 90)])
    s.road([road], 8, (0.29, 0.26, 0.22))
    s.start()
    # Walls climb the bald hill in three broken rings of dark stone.
    rings = ((150, 13, 15), (104, 17, 12), (64, 22, 9))
    for n, (radius, height, count) in enumerate(rings):
        corner = [np.array(polar(radius * (1 + 0.09 * math.sin(2.7 * k + n)), k * 2 * math.pi / count + 0.3 * n)) for k in range(count)]
        s.wall([np.array(corner + corner[:1])], 8, height, iron, merlons=2.2, broken=0.12)
        for x, y in corner:
            s.tower(x, y, 9.5 - n, height + 10, np.asarray(iron) * 0.9, (0.14, 0.14, 0.145), sides=6)
        for _ in range(int(radius * 0.34)):
            a = s.rng.uniform(0, 6.3)
            x, y = polar(radius - s.rng.uniform(16, 27), a)
            if np.min(np.hypot(road[:, 0] - x, road[:, 1] - y)) > 10:
                s.house(x, y, a + math.pi / 2, s.rng.uniform(10, 17), s.rng.uniform(7, 9), 6, 4, (0.155, 0.15, 0.15))
                if s.rng.random() < 0.25:
                    s.lit(x, y, 1.7, (0.24, 0.34, 0.13))
    # The keep of the Necromancer.
    s.tower(0, 0, 37, 22, iron, sides=8)
    for k in range(6):
        x, y = polar(30, k * math.pi / 3)
        s.tower(x, y, 8, 46, (0.17, 0.165, 0.16), (0.12, 0.12, 0.125), sides=6)
    s.tower(0, 0, 20, 74, (0.18, 0.175, 0.17), sides=8)
    s.tower(0, 0, 11, 96, (0.15, 0.147, 0.145), (0.10, 0.10, 0.105), sides=6)
    s.lit(0, 0, 9, (0.10, 0.17, 0.05))
    # Dead trunks on the slope, then the black firs of the forest.
    for _ in range(170):
        x, y = polar(s.rng.uniform(162, 204), s.rng.uniform(0, 6.3))
        if np.min(np.hypot(road[:, 0] - x, road[:, 1] - y)) > 9:
            s.tower(x, y, s.rng.uniform(0.8, 1.4), s.rng.uniform(5, 10), (0.25, 0.22, 0.18), (0.25, 0.22, 0.18))
            for k in range(3):
                s.box(*polar(2.2, k * 2.1 + x, x, y), k * 2.1 + x, 4.2, 0.7, s.rng.uniform(4, 6), (0.24, 0.21, 0.17))
    for _ in range(640):
        x, y = polar(s.rng.uniform(196, 238), s.rng.uniform(0, 6.3))
        if np.min(np.hypot(road[:, 0] - x, road[:, 1] - y)) > 9:
            s.tree(x, y, s.rng.uniform(4, 7.5), (0.055, 0.10, 0.06), s.rng.random() < 0.6)
    return s


def fornost(ruined=False):
    s = Scene(1974)
    X, Y = s.grid()
    outline = trace("M-168-104L-96-176 22-190 132-150 186-46 170 78 96 160-30 186-142 134-190 18Z")[0]
    ringed = np.vstack([outline, outline[:1]])
    gap, _ = s.distance([ringed], 60)
    inner = s.inside(outline)
    signed = np.where(inner, gap, -gap)
    keep = (-14, -62)
    height = np.hypot((X - keep[0]) / 1.2, Y - keep[1])
    s.ground = ((9 + 26 * smooth(130, 40, height + 7 * s.broad)) * smooth(-4, 6, signed) + 1.4 * s.broad * smooth(-50, -20, signed)).astype(np.float32)
    # A dyke outside the wall, the later Deadmen's Dike.
    s.ground -= (7 * np.exp(-(((signed + 17) / 6) ** 2))).astype(np.float32)
    meadow(s, smooth(-56, -26, signed + 4 * s.tuft + 6 * s.broad), (0.33, 0.36, 0.19))
    s.paint(smooth(0, 5, signed) * smooth(1.1, -0.2, s.broad + 0.3 * s.tuft) * 0.85, (0.50, 0.47, 0.40), 0.12)
    streets = "M20 224Q10 120 4 60T-14-24", "M-184 26Q-90 30 2 48T176 30", "M-132-108Q-120 0-96 104", "M118-134Q104-20 100 126", "M-108 96Q0 128 104 92", "M-120-60Q-96-140-14-150T108-84"
    stone = (0.57, 0.54, 0.46)
    for d in streets:
        s.road(d, 7.5, (0.50, 0.46, 0.36) if ruined else stone)
    if ruined:
        moss = smooth(-0.5, 0.7, s.broad + 0.6 * s.tuft) * smooth(-2, 6, signed)
        for k, tone in enumerate((0.31, 0.35, 0.18)):
            s.color[..., k] += (tone - s.color[..., k]) * 0.9 * moss
    s.start()
    paths, _ = s.distance([line for d in streets for line in trace(d)], 60)
    pale = (0.60, 0.57, 0.50)
    roofs = [SLATE, (0.36, 0.36, 0.35), (0.42, 0.33, 0.26), (0.30, 0.36, 0.41)]
    placed = [(*keep, 50)]
    for _ in range(9000):
        x, y = s.rng.uniform(-190, 190, 2)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if signed[i, j] < 14 or not 10 < paths[i, j] < 34:
            continue
        size = s.rng.uniform(11, 17)
        if any(math.hypot(x - u, y - v) < 0.55 * size + w for u, v, w in placed):
            continue
        placed.append((x, y, 0.55 * size))
        gy, gx = paths[i + 3, j] - paths[i - 3, j], paths[i, j + 3] - paths[i, j - 3]
        a = math.atan2(gy, gx) + math.pi / 2
        if not ruined:
            s.house(x, y, a, size, size * 0.64, s.rng.uniform(6, 9), roof=roofs[s.rng.integers(4)], hip=0.6)
            continue
        c, d = polar(size / 2, a), polar(size * 0.32, a + math.pi / 2)
        corner = [np.array((x + p * c[0] + q * d[0], y + p * c[1] + q * d[1])) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for n in range(4):
            if s.rng.random() < 0.62:
                p, q = corner[n], corner[(n + 1) % 4]
                q = p + (q - p) * s.rng.uniform(0.4, 1)
                s.box(*((p + q) / 2), math.atan2(*(q - p)[::-1]), np.hypot(*(q - p)), 1.6, s.rng.uniform(1.4, 5), (0.51, 0.48, 0.41))
        if s.rng.random() < 0.3:
            s.tree(x, y, s.rng.uniform(2.2, 4))
    s.wall([ringed], 8, 16, pale, 7, 1.6, broken=0.7 if ruined else 0)
    for n, (x, y) in enumerate(outline):
        s.tower(x, y, 10.5, s.rng.uniform(4, 12) if ruined else 25, pale, None if ruined else SLATE, 7, 8)
    if not ruined:
        for x, y in ((8, 186), (30, 184), (-190, 14), (-188, 36)):
            s.tower(x, y, 8, 27, pale, SLATE, 6, 8)
        s.box(19, 185, 0, 14, 10, 19, pale, True)
    # The king's hall and its court on the height.
    if ruined:
        s.wall(ring(38, *keep, 0.3, 5.7), 7, 11, pale, broken=0.7)
        s.tower(*keep, 13, 13, pale, sides=8)
        for _ in range(150):
            x, y = polar(s.rng.uniform(8, 46), s.rng.uniform(0, 6.3), *keep)
            w = s.rng.uniform(1.6, 5)
            s.box(x, y, s.rng.uniform(0, 3), w, w * 0.7, s.rng.uniform(1, 3), (0.50, 0.47, 0.40))
    else:
        s.wall(ring(40, *keep), 6, 14, pale, 32)
        s.house(*keep, 0.1, 52, 20, 15, 10, (0.31, 0.38, 0.43), hip=0.6)
        s.house(*keep, 0.1 + math.pi / 2, 38, 15, 13, 8, (0.31, 0.38, 0.43), hip=0.6)
        for k in range(4):
            s.tower(*polar(34, 0.1 + math.pi / 4 + k * math.pi / 2, *keep), 8, 34, pale, (0.31, 0.38, 0.43), sides=8)
        s.tower(*keep, 7, 50, WHITE, (0.33, 0.41, 0.46), sides=8)
    for _ in range(520):
        x, y = s.rng.uniform(-226, 226, 2)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        outside = -46 < signed[i, j] < -26 and s.broad[i, j] > 0.2
        inside = signed[i, j] > 12 and paths[i, j] > 11 and s.top[i, j] - s.ground[i, j] < 1 and s.rng.random() < (0.5 if ruined else 0.3)
        if outside or inside:
            s.tree(x, y, s.rng.uniform(2.4, 4.8))
    return s


def pelargir():
    """The haven on the east bank of Anduin. The river lies along the west side of the plan."""
    s = Scene(2350)
    X, Y = s.grid()
    outline = trace("M-168-150L-60-196 80-186 176-104 200 12 158 128 44 192-86 184-176 138Z")[0]
    gap, _ = s.distance([np.vstack([outline, outline[:1]])], 60)
    town = s.inside(outline)
    signed = np.where(town, gap, -gap)
    # Three docks cut into the city from the river, joined by a round inner harbour.
    canals = "M-250-84L-30-84", "M-250 0L10 0", "M-250 88L-34 88", "M-30-84Q22-60 10 0T-34 88"
    water_gap, _ = s.distance([line for d in canals for line in trace(d)], 70)
    pool = np.hypot(X - 12, Y)
    wet = np.minimum(water_gap - 13, pool - 36)
    wet = np.minimum(wet, X + 176 + 5 * s.broad)
    s.ground = (6 * smooth(-3, 5, signed) + 5 * smooth(40, 190, X)).astype(np.float32)
    meadow(s, smooth(-46, -18, signed + 4 * s.tuft + 5 * s.broad) * smooth(-196, -168, X), (0.33, 0.38, 0.18))
    s.paint(smooth(-1, 3, signed), (0.57, 0.54, 0.46), 0.1)
    inside = smooth(1.5, -1.5, wet) * smooth(-248, -206, X + 8 * s.broad) * (np.abs(Y) < 168) * smooth(172, 140, np.abs(Y) + 8 * s.broad)
    s.ground = (s.ground * (1 - inside)).astype(np.float32)
    s.paint(inside, (0.12, 0.27, 0.30), 0.1, 1)
    streets = "M66 0Q120-4 214 14", "M60-170Q92-90 66 0T54 176", "M-60-186Q-44-140 20-122T150-112", "M-70 178Q-30 134 30 128T160 116", "M130-140Q152 0 122 148"
    for d in streets:
        s.road(d, 7.5, (0.66, 0.62, 0.53))
    s.start()
    pale = (0.70, 0.67, 0.59)
    edge = (wet > 0) & (wet < 5.5) & (signed > -2) & (X > -170)
    s.put((slice(None), slice(None)), edge, np.where(edge, 8.0, 0).astype(np.float32), s.shade((slice(None), slice(None)), pale, 0.07))
    paths, _ = s.distance([line for d in streets for line in trace(d)], 90)
    roofs = [TILE, (0.52, 0.31, 0.20), SLATE, (0.47, 0.42, 0.35), (0.36, 0.42, 0.46)]
    placed = [(112, 0, 40), (-94, -42, 22), (-94, 44, 22)]
    for _ in range(14000):
        x, y = s.rng.uniform(-170, 196), s.rng.uniform(-190, 188)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if signed[i, j] < 14 or wet[i, j] < 13 or paths[i, j] < 9.5:
            continue
        size = s.rng.uniform(9.5, 14.5)
        if any(math.hypot(x - u, y - v) < 0.52 * size + w for u, v, w in placed):
            continue
        placed.append((x, y, 0.52 * size))
        source = paths if paths[i, j] < wet[i, j] else wet
        gy, gx = source[i + 3, j] - source[i - 3, j], source[i, j + 3] - source[i, j - 3]
        s.house(x, y, math.atan2(gy, gx) + math.pi / 2, size, size * 0.66, s.rng.uniform(6, 10), roof=roofs[s.rng.integers(5)], hip=0.7)
    # City wall on the land side, a pair of towers at the mouth of every dock.
    land = [line for line in trace("M-168-150L-60-196 80-186 176-104 200 12 158 128 44 192-86 184-176 138")]
    s.wall(land, 7, 17, pale, 4, 1.6)
    for x, y in land[0]:
        s.tower(x, y, 9.5, 24, pale, (0.36, 0.42, 0.46), 4, 8)
    for y in (-84, 0, 88):
        for side in (-19, 19):
            s.tower(-170, y + side, 8, 27, pale, (0.36, 0.42, 0.46), 0, 8)
    # Arsenals of the fleet, the house of the lord and a beacon tower.
    for y in (-42, 44):
        for k in range(3):
            s.house(-124 + 27 * k, y, math.pi / 2, 42, 20, 9, 8, (0.45, 0.36, 0.27))
    s.tower(112, 0, 38, 4, pale, sides=8)
    s.house(112, 0, 0.06, 50, 19, 15, 10, (0.34, 0.43, 0.46), hip=0.6)
    s.house(112, 0, 0.06 + math.pi / 2, 38, 15, 13, 8, (0.34, 0.43, 0.46), hip=0.6)
    s.tower(112, 0, 8, 44, WHITE, (0.70, 0.60, 0.32), sides=8)
    s.tower(12, 0, 9, 9, pale, base=0, sides=8)
    s.tower(12, 0, 5, 34, WHITE, (0.62, 0.55, 0.36), 0, 8)
    s.lit(12, 0, 4, (0.30, 0.22, 0.08))
    for x, y, a, size, sail in (
        (-206, -84, 0.05, 40, True), (-120, -84, 0.0, 36, False), (-66, -84, 3.14, 34, False), (-196, 2, 3.1, 44, True),
        (-110, 0, 0.0, 36, False), (-52, 1, 0.0, 34, False), (-206, 88, -0.05, 38, True), (-120, 88, 3.14, 36, False), (-70, 88, 0.0, 32, False),
    ):
        ship(s, x, y, a, size, sail)
    for _ in range(420):
        x, y = s.rng.uniform(-170, 226), s.rng.uniform(-226, 226)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if (-38 < signed[i, j] < -10 and s.broad[i, j] > 0) or (signed[i, j] > 10 and wet[i, j] > 10 and paths[i, j] > 8 and s.top[i, j] - s.ground[i, j] < 1 and s.rng.random() < 0.4):
            s.tree(x, y, s.rng.uniform(2.4, 4.4))
    return s


def umbar():
    """The haven of Umbar. The firth lies to the north of the plan."""
    s = Scene(2280)
    X, Y = s.grid()
    outline = trace("M-196-66L-190 44-120 138 6 176 130 142 192 44 188-70")[0]
    closed = np.vstack([outline, outline[:1]])
    gap, _ = s.distance([outline], 60)
    town = s.inside(closed)
    signed = np.where(town, gap, -gap)
    basin = np.hypot(X / 1.45, Y + 92)
    wet = np.minimum(basin - 74, np.where(np.abs(X) < 226, Y + 118 + 7 * s.broad, 60))
    sand = (0.62, 0.52, 0.36)
    s.ground = ((7 + 24 * smooth(20, 170, Y + 7 * s.broad)) * smooth(-4, 6, np.where(Y < -60, 20, signed)) * (np.abs(X) < 206) * smooth(-1, 6, wet)).astype(np.float32)
    s.paint(smooth(-46, -16, np.where(Y < -60, 206 - np.abs(X), signed) + 5 * s.tuft + 7 * s.broad) * smooth(-150, -108, Y), sand, 0.16)
    s.paint(smooth(0, 4, signed) * (Y > -70), (0.64, 0.56, 0.43), 0.1)
    water = smooth(1.5, -1.5, wet) * smooth(-206, -160, Y + 9 * s.broad) * smooth(232, 196, np.abs(X) + 9 * s.broad)
    s.paint(water, (0.10, 0.28, 0.32), 0.1, 1)
    streets = "M0 8Q-6 90 4 210", "M-176 10Q-90 62 0 70T176 12", "M-140 96Q-50 128 4 126T140 94", "M-104 6L-70 136", "M104 6L74 136"
    for d in streets:
        s.road(d, 7, (0.70, 0.62, 0.47))
    s.start()
    pale = (0.68, 0.59, 0.45)
    edge = (wet > 0) & (wet < 7) & (Y > -116) & (np.abs(X) < 190)
    s.put((slice(None), slice(None)), edge, np.where(edge, 8.0, 0).astype(np.float32), s.shade((slice(None), slice(None)), pale, 0.07))
    paths, _ = s.distance([line for d in streets for line in trace(d)], 90)
    walls = [(0.74, 0.66, 0.52), (0.66, 0.55, 0.40), (0.78, 0.72, 0.60), (0.60, 0.46, 0.33)]
    placed = [(0, 40, 34)]
    for _ in range(14000):
        x, y = s.rng.uniform(-188, 188), s.rng.uniform(-104, 168)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if signed[i, j] < 13 or wet[i, j] < 14 or paths[i, j] < 9:
            continue
        size = s.rng.uniform(9, 16)
        if any(math.hypot(x - u, y - v) < 0.5 * size + w for u, v, w in placed):
            continue
        placed.append((x, y, 0.52 * size))
        source = paths if paths[i, j] < wet[i, j] else wet
        gy, gx = source[i + 3, j] - source[i - 3, j], source[i, j + 3] - source[i, j - 3]
        a = math.atan2(gy, gx) + math.pi / 2
        # Flat roofs with parapets, some with a dome or an awning.
        tone, tall = walls[s.rng.integers(4)], s.rng.uniform(6, 12)
        width = size * s.rng.uniform(0.66, 0.9)
        base = s.level(x, y)
        s.box(x, y, a, size, width, base + tall, tone, True)
        s.box(x, y, a, size - 2.2, width - 2.2, base + tall - 1.1, np.asarray(tone) * 0.86, True)
        kind = s.rng.random()
        if kind < 0.13:
            area, U, V = s.window(x, y, width / 2)
            dome = np.hypot(U, V) / (width * 0.36)
            s.put(area, dome < 1, base + tall + 5 * np.sqrt(np.clip(1 - dome**2, 0, 1)), s.shade(area, (0.36, 0.44, 0.42), 0.06))
        elif kind < 0.33:
            s.box(*polar(size * 0.2, a, x, y), a, size * 0.42, width * 0.6, base + tall + 0.8, ((0.55, 0.20, 0.13), (0.24, 0.24, 0.27), (0.62, 0.48, 0.22))[s.rng.integers(3)], True)
    s.wall([outline], 8, 20, pale, None, 1.8)
    for x, y in outline:
        s.tower(x, y, 11, 30, pale, sides=8)
    for x in (-12, 14):
        s.tower(x, 174, 9, 34, pale)
    # Moles close the harbour between two sea towers.
    for side in (-1, 1):
        s.wall([np.array([(side * 190, -70), (side * 170, -118), (side * 104, -152), (side * 34, -160)])], 11, 9, pale, 0, 0)
        s.tower(side * 32, -160, 11, 32, pale, base=0, sides=8)
        s.lit(side * 32, -160, 4, (0.32, 0.17, 0.05))
    # The citadel over the harbour.
    s.tower(0, 40, 33, 20, pale, sides=8)
    for k in range(4):
        s.tower(*polar(27, k * math.pi / 2 + math.pi / 4, 0, 40), 8, 34, pale, sides=8)
    s.tower(0, 40, 15, 40, (0.72, 0.64, 0.50), sides=8)
    s.tower(0, 40, 8, 54, (0.22, 0.21, 0.22), (0.16, 0.155, 0.165), sides=8)
    # Black-sailed galleys lie along timber piers.
    for x, a in ((-78, 1.75), (-40, 1.62), (0, 1.57), (40, 1.52), (78, 1.4)):
        y0 = -92 + 74 * math.sqrt(1 - (x / 107) ** 2)
        s.box(*polar(-24, a, x, y0), a, 46, 6, 6, (0.42, 0.33, 0.23), True)
    for x, y, a, size in ((-59, -62, 1.7, 44), (-20, -56, 1.6, 46), (20, -56, 1.54, 46), (59, -62, 1.45, 44), (6, -118, 0.1, 46)):
        ship(s, x, y, a, size, False)
        area, U, V = s.window(x, y, size * 0.4)
        u, v = U * math.cos(a) + V * math.sin(a), V * math.cos(a) - U * math.sin(a)
        for shift in (-0.2, 0.18):
            bow = u / size - shift - 0.05 * (1 - (v / (size * 0.24)) ** 2)
            s.put(area, (np.abs(bow) < 0.035) & (np.abs(v) < size * 0.24), 10 + 2 * np.cos(v * 0.2), s.shade(area, (0.10, 0.095, 0.10), 0.06))
    # Palms and thorn trees.
    for _ in range(260):
        x, y = s.rng.uniform(-216, 216), s.rng.uniform(-70, 210)
        i, j = int((y + 250) * s.scale), int((x + 250) * s.scale)
        if (-34 < signed[i, j] < -12 and s.rng.random() < 0.4) or (signed[i, j] > 10 and wet[i, j] > 12 and paths[i, j] > 8 and s.top[i, j] - s.ground[i, j] < 1):
            s.tree(x, y, s.rng.uniform(2, 3.6), (0.22, 0.27, 0.11))
    return s


PLACES = {
    "shire": hobbiton,
    "weathertop": weathertop,
    "weathertop-ruins": lambda: weathertop(True),
    "dol-guldur": dol_guldur,
    "fornost": fornost,
    "fornost-ruins": lambda: fornost(True),
    "pelargir": pelargir,
    "umbar": umbar,
    "minas-tirith": minas_tirith,
    "edoras": edoras,
    "isengard": isengard,
    "bree": bree,
    "rivendell": rivendell,
    "grey-havens": grey_havens,
    "moria": moria,
    "erebor": erebor,
    "helms-deep": helms_deep,
    "minas-morgul": morgul_vale,
    "minas-ithil": lambda: morgul_vale(False),
    "lorien": caras_galadhon,
    "esgaroth": esgaroth,
    "dale": dale,
}
# Shown without a separate symbol. Ruins replace the plan by date.
SITES = {
    "rohan": rohan,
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
