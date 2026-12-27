"""Shared parts of the city models: ground, masonry, roofs, trees and water.

Lengths are metres. X points east, Y north, Z up. Every face carries a flat colour,
a surface kind that the site's shader fills with fine detail, and a UV in metres.
"""

import contextlib
import math
import re

import numpy as np

TAU = 2 * math.pi

# Surface kinds. Keep in step with src/widgets/model-viewer/lib/city-material.ts.
PLASTER, ASHLAR, TILES, THATCH, TIMBER, ROCK, GRASS, PAVING = range(8)
LEAVES, WATER, WINDOW, METAL, GLOW, BASALT, SOIL, FALLS = range(8, 16)
# The last mark of small loose faces, such as leaves, that lighten.mjs would throw away.
WHOLE = 64
# Marks in the same byte: ground that lighten.mjs may coarsen, and parts that it leaves out for phones.
LOOSE, SPARE = 32, 128
# A spray of leaves keeps half its width in the first mark, in these steps of a metre.
SPRAY_STEP = 0.05
# What a spray shows. Keep in step with src/widgets/model-viewer/lib/foliage.ts.
BROAD, NEEDLES, BLADES, FLAME, SMOKE = range(5)

WHITE = (0.70, 0.67, 0.60)
PALE = (0.78, 0.76, 0.70)
STONE = (0.47, 0.44, 0.38)
GREY = (0.30, 0.29, 0.28)
SLATE = (0.13, 0.16, 0.19)
LEAD = (0.24, 0.28, 0.30)
RED = (0.30, 0.11, 0.06)
STRAW = (0.42, 0.30, 0.13)
OAK = (0.16, 0.095, 0.05)
DARK = (0.03, 0.03, 0.035)
TURF = (0.13, 0.17, 0.05)
CLIFF = (0.27, 0.25, 0.22)
LEAF = (0.075, 0.125, 0.03)
PINE = (0.03, 0.065, 0.032)
BLACK = (0.022, 0.022, 0.026)
GOLD = (0.72, 0.46, 0.13)
GLASS = (0.03, 0.04, 0.05)


def smooth(low, high, value):
    t = np.clip((np.asarray(value, float) - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def polar(r, a, x=0.0, y=0.0):
    return x + r * math.cos(a), y + r * math.sin(a)


def away(a, b):
    return abs((a - b + math.pi) % TAU - math.pi)


def arc(r, start=0.0, end=TAU, step=6.0, x=0.0, y=0.0):
    n = max(3, math.ceil(abs(end - start) * r / step))
    return [polar(r, start + (end - start) * k / n, x, y) for k in range(n + 1)]


def spline(points, step=5.0, closed=False):
    """A smooth curve through the points, of any dimension."""
    p = np.asarray(points, float)
    p = np.vstack([p[-1], p, p[0], p[1]]) if closed else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        n = max(1, math.ceil(np.linalg.norm(c - b) / step))
        t = (np.arange(n) / n)[:, None]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.vstack([*out, p[-2:-1]])


def svg(d, scale=1.0, step=6.0):
    """Lines of an SVG path (absolute M, L, Q, T, Z) with Y turned north, as the atlas plans draw them."""
    lines, line, control = [], [], None
    def bend(a, b, c):
        n = max(2, math.ceil((np.linalg.norm(b - a) + np.linalg.norm(c - b)) * scale / step))
        t = (np.arange(1, n + 1) / n)[:, None]
        line.extend((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c)
    for command, body in re.findall(r"([MLQTZ])([^MLQTZ]*)", d):
        n = [float(v) for v in re.findall(r"-?[\d.]+", body)]
        p = [np.array(n[i : i + 2]) for i in range(0, len(n), 2)]
        if command == "M":
            line = [p[0]]
            lines.append(line)
            p = p[1:]
        if command in "ML":
            line.extend(p)
        elif command == "Z":
            line.append(line[0])
        elif command == "Q":
            for i in range(0, len(p), 2):
                control = p[i]
                bend(line[-1], control, p[i + 1])
        else:
            for end in p:
                control = 2 * line[-1] - control
                bend(line[-1], control, end)
    return [np.array(one) * (scale, -scale) for one in lines]


def dense(line, step=6.0):
    """The same line with points at least every `step` metres."""
    out = [np.asarray(line[0], float)[None]]
    for a, b in zip(line, line[1:]):
        n = max(1, math.ceil(math.dist(a, b) / step))
        out.append(np.asarray(a) + (np.asarray(b) - a) * (np.arange(1, n + 1) / n)[:, None])
    return np.vstack(out)


def turns_right(line, centre):
    """Whether a closed line runs clockwise as seen from its centre."""
    (ax, ay), (bx, by) = line[1] - line[0], np.asarray(centre) - line[0]
    return ax * by - ay * bx < 0


def gap(x, y, line):
    """Distance from points to a polyline, and the share of the way along it."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    line = np.asarray(line, float)[:, :2]
    best = np.full(np.broadcast(x, y).shape, 1e9)
    along = np.zeros_like(best)
    lengths = np.hypot(*np.diff(line, axis=0).T)
    total, start = lengths.sum(), 0.0
    for a, b, length in zip(line, line[1:], lengths):
        if length < 1e-9:
            continue
        d = (b - a) / length
        t = np.clip((x - a[0]) * d[0] + (y - a[1]) * d[1], 0, length)
        away_ = np.hypot(x - a[0] - t * d[0], y - a[1] - t * d[1])
        near = away_ < best
        best = np.where(near, away_, best)
        along = np.where(near, (start + t) / total, along)
        start += length
    return best, along


def nearest(lines):
    """A function that gives the distance from one point to the closest of many polylines."""
    lines = [np.asarray(line, float)[:, :2] for line in lines]
    a = np.concatenate([line[:-1] for line in lines])
    d = np.concatenate([np.diff(line, axis=0) for line in lines])
    square = np.maximum((d**2).sum(1), 1e-18)
    def distance(x, y):
        off = np.array([x, y]) - a
        t = np.clip((off * d).sum(1) / square, 0, 1)
        return float(np.hypot(*(off - d * t[:, None]).T).min())
    return distance


def inside(x, y, line):
    x, y = np.asarray(x, float), np.asarray(y, float)
    result = np.zeros(np.broadcast(x, y).shape, bool)
    for (x0, y0), (x1, y1) in zip(line, np.roll(np.asarray(line, float), -1, axis=0)):
        if y0 != y1:
            result ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return result


def carve(z, distance, level, half, bank):
    """Cuts a bed down (or raises a bank up) to a level within `half` metres of a line."""
    return z + (level - z) * smooth(half + bank, half, distance)


def own_numbers(x, y):
    """Random numbers that belong to a place, so that what grows there takes none from the city's."""
    return np.random.default_rng([int(abs(x) * 100), int(abs(y) * 100), int(x < 0) + 2 * int(y < 0)])


class Noise:
    """Smooth value noise with a fixed seed, about -1 to 1."""

    def __init__(self, seed):
        self.table = np.random.default_rng(seed).uniform(-1, 1, (256, 256))

    def __call__(self, x, y, size):
        x, y = np.asarray(x, float) / size + 91.7, np.asarray(y, float) / size + 37.3
        i, j = np.floor(x).astype(int), np.floor(y).astype(int)
        u, v = x - i, y - j
        u, v = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10)
        at = lambda a, b: self.table[(i + a) & 255, (j + b) & 255]
        return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v

    def broken(self, x, y, size, octaves=4):
        """Sharp crests between gullies, about 0 to 1."""
        total, weight, value = 0.0, 1.0, 0.0
        for k in range(octaves):
            ridge = 1 - np.abs(self(np.asarray(x) + 17 * k, np.asarray(y) - 11 * k, size / 2.1**k)) * 1.6
            value = value + weight * ridge
            total += weight
            weight *= 0.5
        return value / total

    def soft(self, x, y, size, octaves=3):
        return sum(self(np.asarray(x) + 31 * k, y, size / 2**k) / 2**k for k in range(octaves))


def depth_mark(depth):
    """Depth of water in steps of 8 cm; zero stands for a basin without a shore."""
    code = 1 + np.clip(np.asarray(depth) / 0.08, 0, 254)
    return np.stack([code, 0 * code, 0 * code], -1).astype(np.uint8)


def foam_mark(share, drops=0):
    """How thick white water is, from its ragged edge to the middle."""
    code = 1 + 254 * np.clip(np.asarray(share, float), 0, 1)
    return np.stack([code, 0 * code + drops, 0 * code], -1).astype(np.uint8)


class City:
    def __init__(self, seed):
        self.airy = []  # spheres (x, y, z, r) that the baked shade darkens only a little
        self.rng = np.random.default_rng(seed)
        self.noise = Noise(seed)
        # Triangle soups: positions, normals, uv, colour, kind.
        self.parts = []
        # How far an opening stands out from its wall.
        self.proud = 0.07
        self.bits = 0
        # Where a point that is being built will stand once the parts round it are enlarged.
        self.world = lambda x, y, z: (x, y, z)
        self.height = lambda x, y: np.zeros(np.broadcast(x, y).shape)

    # Raw faces

    @contextlib.contextmanager
    def marked(self, bits):
        """Everything built inside carries these bits for lighten.mjs: WHOLE or SPARE."""
        before, self.bits = self.bits, self.bits | bits
        yield
        self.bits = before

    def spare(self, when=True):
        """Small details that the copy for phones leaves out."""
        return self.marked(SPARE if when else 0)

    @contextlib.contextmanager
    def grown(self, x, y, z, times):
        """Everything built inside is enlarged about one point; courses of stone keep their size."""
        first, own_height, own_at = len(self.parts), self.height, self.__dict__.get("at")
        self.height = lambda u, v: z + (own_height(x + (np.asarray(u) - x) * times, y + (np.asarray(v) - y) * times) - z) / times
        if own_at:
            # Without an override `at` reads `height`, which is already remapped.
            self.at = lambda u, v: z + (own_at(x + (u - x) * times, y + (v - y) * times) - z) / times
        own_world = self.world
        self.world = lambda u, v, w: own_world(x + (u - x) * times, y + (v - y) * times, z + (w - z) * times)
        yield
        self.height, self.world = own_height, own_world
        if own_at:
            self.at = own_at
        middle = np.array([x, y, z], float)
        for k in range(first, len(self.parts)):
            p, n, uv, color, marks = self.parts[k]
            sort = marks.flat[2] % 8 if marks.flat[0] == LEAVES and marks.flat[1] else None
            if sort in (FLAME, SMOKE):
                # Fire and smoke grow with what burns.
                marks = marks.copy()
                size = np.clip(np.round(marks[..., 1:2] * (times**0.5 if sort == SMOKE else times)), 1, 255)
                uv = np.sign(uv) * (0.01 * size**2 if sort == SMOKE else size * SPRAY_STEP)
                marks[..., 1:2] = size
                self.parts[k] = (middle + (p - middle) * times, n, uv, color, marks)
                continue
            # Leaves keep the size of their squares in the UV and the marks, windows the shape of their arch.
            self.parts[k] = (middle + (p - middle) * times, n, uv if marks.flat[0] in (LEAVES, WINDOW) else uv * times, color, marks)

    @contextlib.contextmanager
    def turned(self, x, y, when=True):
        """Everything built inside is turned half round about one point."""
        if not when:
            yield
            return
        first, own_height, own_at = len(self.parts), self.height, self.__dict__.get("at")
        self.height = lambda u, v: own_height(2 * x - np.asarray(u), 2 * y - np.asarray(v))
        if own_at:
            # Without an override `at` reads `height`, which is already remapped.
            self.at = lambda u, v: own_at(2 * x - u, 2 * y - v)
        yield
        self.height = own_height
        if own_at:
            self.at = own_at
        for k in range(first, len(self.parts)):
            p, n, uv, color, marks = self.parts[k]
            self.parts[k] = (np.array([2 * x, 2 * y, 0]) + p * (-1, -1, 1), n * (-1, -1, 1), uv, color, marks)

    def tint(self, color, vary=0.1):
        return tuple(np.asarray(color) * self.rng.uniform(1 - vary, 1 + vary) * self.rng.uniform(1 - vary / 4, 1 + vary / 4, 3))

    def quads(self, corners, color, kind, normals=None, uv=None, mark=(0, 0, 0)):
        """Many quads at once: corners (n, 4, 3), counter-clockwise seen from outside."""
        p = np.asarray(corners, float)
        if p.ndim == 2:
            p = p[None]
        if not len(p):
            return
        cross = np.cross(p[:, 2] - p[:, 0], p[:, 3] - p[:, 1])
        size = np.linalg.norm(cross, axis=1, keepdims=True)
        flat = cross / np.maximum(size, 1e-9)
        n = np.repeat(flat[:, None], 4, axis=1) if normals is None else np.asarray(normals, float).reshape(p.shape)
        if uv is None:
            level = np.abs(flat[:, 2]) > 0.97
            t = np.stack([-flat[:, 1], flat[:, 0], np.zeros(len(p))], axis=1)
            t[level] = (1, 0, 0)
            t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
            b = np.cross(flat, t)
            uv = np.stack([np.einsum("ijk,ik->ij", p, t), np.einsum("ijk,ik->ij", p, b)], axis=2)
        c = np.broadcast_to(np.asarray(color, float).reshape((-1, 1, 3) if np.ndim(color) < 3 else np.shape(color)), p.shape)
        order = [0, 1, 2, 0, 2, 3]
        keep = np.stack([np.linalg.norm(np.cross(p[:, b_] - p[:, a_], p[:, c_] - p[:, a_]), axis=1) > 1e-5 for a_, b_, c_ in ((0, 1, 2), (0, 2, 3))], 1).reshape(-1)
        pick = lambda v: v[:, order].reshape(-1, 3, v.shape[-1])[keep]
        marks = np.zeros((*p.shape[:2], 4), np.uint8)
        marks[..., 0] = kind
        marks[..., 1:] = mark
        marks[..., 3] |= self.bits
        self.parts.append((pick(p), pick(n), pick(np.asarray(uv, float)), pick(c), pick(marks)))

    def face(self, points, color, kind):
        """One flat convex polygon."""
        p = [tuple(q) for q in points]
        for k in range(1, len(p) - 1, 2):
            self.quads([p[0], p[k], p[k + 1], p[min(k + 2, len(p) - 1)]], color, kind)

    def surface(self, grid, color, kind, closed=False, uv=None, flat=False, mark=None):
        """A sheet through a (rows, columns, 3) grid, with smooth normals. `mark` is a grid of three bytes."""
        g = np.asarray(grid, float)
        # Both windings share this code, so the caller orders rows upward and columns counter-clockwise.
        near = np.concatenate([g[:, -2:-1], g, g[:, 1:2]], 1) if closed else np.concatenate([2 * g[:, :1] - g[:, 1:2], g, 2 * g[:, -1:] - g[:, -2:-1]], 1)
        du = near[:, 2:] - near[:, :-2]
        near = np.concatenate([2 * g[:1] - g[1:2], g, 2 * g[-1:] - g[-2:-1]], 0)
        dv = near[2:] - near[:-2]
        n = np.cross(du, dv)
        size = np.linalg.norm(n, axis=2, keepdims=True)
        n = np.where(size > 1e-9, n / np.maximum(size, 1e-9), (0, 0, 1))
        if uv is None:
            across = np.linalg.norm(np.diff(g, axis=1), axis=2)
            u = np.concatenate([np.zeros((len(g), 1)), np.cumsum(across, 1)], 1)
            u = np.broadcast_to(u.max(0, keepdims=True), u.shape)
            up = np.linalg.norm(np.diff(g, axis=0), axis=2).max(1)
            v = np.concatenate([[0], np.cumsum(up)])[:, None] + g[0, 0, 2]
            uv = np.stack([u, np.broadcast_to(v, u.shape)], 2)
        cell = lambda v: np.stack([v[:-1, :-1], v[:-1, 1:], v[1:, 1:], v[1:, :-1]], 2).reshape(-1, 4, v.shape[-1])
        c = np.asarray(color, float)
        c = cell(np.broadcast_to(c, g.shape)) if c.ndim == 3 else c
        kinds = np.asarray(kind)
        if kinds.ndim == 0:
            self.quads(cell(g), c, int(kinds), None if flat else cell(n), cell(uv), (0, 0, 0) if mark is None else cell(np.asarray(mark)))
            return
        k = kinds[:-1, :-1].reshape(-1)
        c = np.broadcast_to(c if c.ndim == 3 else c.reshape(1, 1, 3), (len(k), 4, 3))
        for one in np.unique(k):
            m = k == one
            self.quads(cell(g)[m], c[m], int(one), None if flat else cell(n)[m], cell(uv)[m], (0, 0, 0) if mark is None else cell(np.asarray(mark))[m])

    # Ground

    def ground(self, xs, ys, height, paint, skip=None, loose=None):
        """Terrain on a grid. `paint(x, y, z, steep)` returns colours and kinds, `loose(x, y)` tells where nothing lies on it."""
        x, y = np.meshgrid(xs, ys)
        z = height(x, y)
        gy, gx = np.gradient(z, ys, xs)
        color, kind = paint(x, y, z, np.hypot(gx, gy))
        g = np.stack([x, y, z], 2)
        before = len(self.parts)
        mark = None
        if loose is not None:
            free = np.asarray(loose(x, y), bool)
            mark = np.zeros((*x.shape, 3), np.uint8)
            mark[..., 2] = LOOSE * free
        self.surface(g, color, kind, uv=np.stack([x, y], 2), mark=mark)
        if skip is not None:
            for k in range(before, len(self.parts)):
                part = self.parts[k]
                middle = part[0].mean(1)
                keep = ~skip(middle[:, 0], middle[:, 1])
                self.parts[k] = tuple(v[keep] for v in part)
        self.height = height
        self.bed = (np.asarray(xs, float), np.asarray(ys, float), z)

    def sounding(self, x, y, level):
        """Marks for water at `level`: its depth in steps of 8 cm over the ground as it is meshed."""
        xs, ys, z = self.bed
        x, y = np.broadcast_arrays(np.clip(x, xs[0], xs[-1]), np.clip(y, ys[0], ys[-1]))
        i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
        j = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2)
        u, v = (x - xs[i]) / (xs[i + 1] - xs[i]), (y - ys[j]) / (ys[j + 1] - ys[j])
        floor = (z[j, i] * (1 - u) + z[j, i + 1] * u) * (1 - v) + (z[j + 1, i] * (1 - u) + z[j + 1, i + 1] * u) * v
        return level - floor

    def sea(self, xs, ys, level, color, step=9.0):
        """Open water on a grid, finer along the shores; the ground must be there already."""
        fine = lambda line: [np.linspace(a, b, max(1, round((b - a) / step)) + 1) for a, b in zip(line, line[1:])]
        cells = []
        for y in fine(ys):
            for x in fine(xs):
                depth = self.sounding(*self.world(*np.meshgrid(x, y), level))
                if depth.max() < -0.5:
                    continue
                if depth.min() > 5:
                    x, y_, depth = x[[0, -1]], y[[0, -1]], depth[[0, -1]][:, [0, -1]]
                else:
                    y_ = y
                g = np.stack([*np.meshgrid(x, y_), depth], 2)
                quad = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], 2).reshape(-1, 4, 3)
                cells.append(quad[quad[..., 2].max(1) > -0.5])
        g = np.concatenate(cells)
        corners = np.concatenate([g[..., :2], np.full((*g.shape[:2], 1), float(level))], 2)
        self.quads(corners, color, WATER, uv=g[..., :2], mark=depth_mark(g[..., 2]))

    def at(self, x, y):
        return float(self.height(np.float64(x), np.float64(y)))

    def land(self, turf=TURF, cliff=CLIFF, snow=None, steep=(0.45, 0.8), extra=None, soil=None):
        """Usual colours of open country: turf on level ground, rock on slopes, snow above a line."""
        def paint(x, y, z, slope):
            wild = self.noise
            green = np.asarray(turf) * (1 + 0.22 * wild(x, y, 60) + 0.12 * wild(x, y, 17))[..., None]
            stone = np.asarray(cliff) * (1.05 + 0.25 * wild(x, y, 45))[..., None]
            bare = smooth(*steep, slope + 0.12 * wild(x, y, 30))
            color = green + (stone - green) * bare[..., None]
            kind = np.where(bare > 0.5, ROCK, GRASS)
            if soil is not None:
                share = soil(x, y)
                kind = np.where((share > 0.5) & (bare < 0.5), SOIL, kind)
            if snow is not None:
                white = smooth(snow - 50, snow + 60, z + 60 * wild(x, y, 70)) * smooth(1.9, 1.1, slope)
                color = color + (np.array((0.72, 0.75, 0.80)) - color) * white[..., None]
                kind = np.where(white > 0.5, PLASTER, kind)
            if extra is not None:
                for mask, tone, sort in extra(x, y, z, slope):
                    color = color + (np.asarray(tone) - color) * np.asarray(mask)[..., None]
                    kind = np.where(np.asarray(mask) > 0.5, sort, kind)
            return color, kind
        return paint

    def settle(self, streets, ok, make, size=(9, 15), aspect=(0.55, 0.75), setback=3.0, spacing=(0.3, 3.0), skip=0.08, placed=None):
        """Lines streets with houses. `ok(x, y, half)` allows a site and `make(x, y, a, l, w)` builds."""
        placed = [] if placed is None else placed
        streets = [dense(s, 1.0) for s in streets]
        distance = nearest([s[::4] for s in streets])
        for street in streets:
            length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(street, axis=0), axis=1))])
            for side in (-1, 1):
                s = self.rng.uniform(0, 5)
                while s < length[-1]:
                    l = self.rng.uniform(*size)
                    w = l * self.rng.uniform(*aspect)
                    s += l / 2
                    k = min(len(street) - 2, max(1, int(np.searchsorted(length, s))))
                    d = street[k + 1] - street[k - 1]
                    a = math.atan2(d[1], d[0])
                    off = side * (w / 2 + setback + self.rng.uniform(0, 1.2))
                    x, y = street[k][0] - off * math.sin(a), street[k][1] + off * math.cos(a)
                    s += l / 2 + self.rng.uniform(*spacing)
                    if self.rng.random() < skip or not ok(x, y, w / 2):
                        continue
                    if any(math.hypot(x - u, y - v) < m + 0.48 * l for u, v, m in placed):
                        continue
                    if distance(x, y) < w / 2 + 1.6:
                        continue
                    placed.append((x, y, l * 0.48))
                    make(x, y, a, l, w)
        return placed

    def ship(self, x, y, z, a, l, color=(0.62, 0.60, 0.55), sail=(0.72, 0.71, 0.67), swan=False, furled=False):
        """A sea-going ship with a deck, one tall mast and a square sail."""
        self.boat(x, y, z, a, l, color, None, 0.24)
        at = lambda u, v=0.0: polar(v, a + math.pi / 2, *polar(u * l, a, x, y))
        t = np.linspace(-0.78, 0.78, 7)
        half = 0.155 * l * np.sqrt(1 - np.abs(t) ** 2.4)
        deck = np.stack([[(*at(u / 2, side * h), z + l * 0.075) for u, h in zip(t, half)] for side in (-1, 1)])
        self.surface(deck, (0.30, 0.22, 0.13), TIMBER, uv=deck[..., :2])
        self.lathe(x, y, [(0.014 * l, z), (0.007 * l, z + l * 1.0)], OAK, TIMBER, 6)
        c, s = math.cos(a), math.sin(a)
        for h, wide in ((0.92, 0.26), (0.34, 0.30)) if not furled else ((0.92, 0.26),):
            self.box(*at(0.012), a + math.pi / 2, wide * 2 * l, 0.012 * l, z + h * l, z + (h + 0.014) * l, OAK, TIMBER)
        if furled:
            self.box(*at(0.02), a + math.pi / 2, 0.48 * l, 0.03 * l, z + 0.885 * l, z + 0.92 * l, sail, PLASTER)
        else:
            v = np.linspace(-1, 1, 7)
            rows = []
            for h in np.linspace(0.35, 0.92, 6):
                belly = 0.13 * l * (1 - 0.6 * v**2) * math.sin(math.pi * np.clip((h - 0.25) / 0.72, 0, 1))
                wide = (0.30 - 0.04 * (h - 0.35) / 0.57) * l
                rows.append(np.column_stack([x + belly * c - v * wide * s, y + belly * s + v * wide * c, np.full(7, z + h * l)]))
            g = np.stack(rows)
            self.surface(g, sail, PLASTER)
            self.surface(g[:, ::-1] - np.array([c, s, 0]) * 0.02, sail, PLASTER)
        if swan:
            # The prow curves up into a swan's neck.
            curve = [(0.47, 0.20, 0.030), (0.53, 0.30, 0.026), (0.55, 0.40, 0.022), (0.515, 0.47, 0.020), (0.545, 0.485, 0.024), (0.60, 0.465, 0.006)]
            rows = []
            for u, h, r in curve:
                q = np.linspace(0, TAU, 7)
                rows.append([(*at(u + r * math.cos(k) * 0.9, r * l * math.sin(k)), z + h * l + r * l * math.cos(k) * 0.4) for k in q])
            self.surface(np.array(rows), color, PLASTER, True)

    def ruin(self, x, y, a, l, w, z, h, color=STONE, rubble=6, moss=0.0):
        """Broken walls of a house with stones heaped inside."""
        p = self.corners(x, y, a, l, w)
        for k in range(4):
            q, r = p[k], p[(k + 1) % 4]
            n = max(2, round(math.dist(q, r) / 2.6))
            level = h * self.rng.uniform(0.25, 1.0)
            for i in range(n):
                level = np.clip(level + self.rng.normal(0, 0.3 * h), 0.12 * h, h)
                if self.rng.random() < 0.12:
                    continue
                m = q + (r - q) * (i + 0.5) / n
                d = math.atan2(*(r - q)[::-1])
                self.box(*m, d, math.dist(q, r) / n + 0.05, 0.8, z - 1.5, z + level, self.tint(color, 0.12), ASHLAR)
                if level > 0.62 * h and self.rng.random() < 0.5:
                    self.window(*polar(0.4, d - math.pi / 2, *m), z + 0.3 * h, d - math.pi / 2, 1.0, 1.8)
        for _ in range(rubble):
            u, v = self.rng.uniform(-l / 2, l / 2), self.rng.uniform(-w / 2, w / 2)
            s = self.rng.uniform(0.5, 1.6)
            self.box(*polar(v, a + math.pi / 2, *polar(u, a, x, y)), self.rng.uniform(0, 3), s * 1.5, s, z - 0.4, z + s * 0.7, self.tint(color, 0.15), ASHLAR)

    def spread(self, count, box, clear, size=(2.5, 5), pines=0.5, color=LEAF, detail=0, steep=0.9, **more):
        """Scatters trees over a box (x0, x1, y0, y1) wherever `clear(x, y)` allows."""
        x0, x1, y0, y1 = box
        for _ in range(count):
            x, y = self.rng.uniform(x0, x1), self.rng.uniform(y0, y1)
            if not clear(x, y):
                continue
            z = self.at(x, y)
            if abs(self.at(x + 4, y) - z) + abs(self.at(x, y + 4) - z) > 4 * steep:
                continue
            pine = self.rng.random() < pines
            self.tree(x, y, self.rng.uniform(*size) * (0.75 if pine else 1), z - 0.3, color=PINE if pine else color, conifer=pine, detail=detail, **more)

    def river(self, path, width, level=None, color=(0.05, 0.10, 0.10), kind=WATER, lift=0.0):
        """A sheet of water along a path; the ground must already be cut."""
        p = np.asarray(path, float)
        d = np.gradient(p[:, :2], axis=0)
        d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
        side = np.stack([d[:, 1], -d[:, 0]], 1)
        z = (p[:, 2] if p.shape[1] > 2 else np.array([self.at(*q) for q in p[:, :2]])) if level is None else np.full(len(p), float(level))
        w = np.broadcast_to(np.asarray(width, float), len(p))[:, None]
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1))])
        across = np.linspace(0.5, -0.5, 9 if kind == WATER else 5)
        g = np.stack([np.column_stack([p[:, :2] + side * w * e, z + lift]) for e in across])
        uv = np.stack([np.column_stack([np.full(len(p), e * w.mean()), run]) for e in across])
        mark = depth_mark(self.sounding(*self.world(g[..., 0], g[..., 1], g[..., 2]))) if kind == WATER else foam_mark(np.broadcast_to(1 - np.abs(2 * across)[:, None], g.shape[:2]))
        self.surface(g, color, kind, uv=uv, mark=mark)

    # Blocks

    def prism(self, outline, z0, z1, color, kind=ASHLAR, top=True, top_color=None, top_kind=None, taper=1.0):
        """An upright prism over a counter-clockwise outline."""
        p = np.asarray(outline, float)
        c = p.mean(0)
        q = c + (p - c) * taper
        low = np.column_stack([p, np.full(len(p), z0)])
        high = np.column_stack([q, np.full(len(p), z1)])
        self.quads(np.stack([low, np.roll(low, -1, 0), np.roll(high, -1, 0), high], 1), color, kind)
        if top:
            self.face(high, color if top_color is None else top_color, kind if top_kind is None else top_kind)

    def corners(self, x, y, a, l, w):
        c, s = math.cos(a), math.sin(a)
        return np.array([(x + u * c - v * s, y + u * s + v * c) for u, v in ((-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2))])

    def box(self, x, y, a, l, w, z0, z1, color, kind=ASHLAR, **more):
        self.prism(self.corners(x, y, a, l, w), z0, z1, color, kind, **more)

    def boxes(self, x, y, a, l, w, z0, z1, color, kind=ASHLAR):
        """Many equal boxes without bottoms, such as merlons."""
        x, y, a, z0, z1 = np.broadcast_arrays(*(np.atleast_1d(np.asarray(v, float)) for v in (x, y, a, z0, z1)))
        if not len(x):
            return
        c, s = np.cos(a), np.sin(a)
        p = np.stack([np.stack([x + u * c - v * s, y + u * s + v * c], 1) for u, v in ((-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2))], 1)
        low, high = (np.concatenate([p, np.broadcast_to(z[:, None, None], (*p.shape[:2], 1))], 2) for z in (z0, z1))
        for i in range(4):
            j = (i + 1) % 4
            self.quads(np.stack([low[:, i], low[:, j], high[:, j], high[:, i]], 1), color, kind)
        self.quads(high, color, kind)

    # Round things

    def lathe(self, x, y, profile, color, kind=ASHLAR, sides=16, flat=False, turn=0.0, squash=1.0):
        """Turns a profile of (radius, height) pairs, listed from bottom to top."""
        a = np.linspace(0, TAU, sides + 1) + turn
        r, z = (np.asarray(v, float)[:, None] for v in zip(*profile))
        r = np.maximum(r, 1e-3)
        g = np.stack(np.broadcast_arrays(x + r * np.cos(a), y + r * np.sin(a) * squash, z), 2)
        # Sharp steps of the profile keep their edge.
        for k in range(len(profile) - 1):
            wide = max(profile[k][0], profile[k + 1][0])
            run = math.hypot(profile[k + 1][0] - profile[k][0], profile[k + 1][1] - profile[k][1])
            uv = np.stack(np.broadcast_arrays((a - turn) * wide, np.array([[profile[k][1]], [profile[k][1] + run]])), 2)
            self.surface(g[k : k + 2], color, kind, True, uv, flat)

    def dome(self, x, y, z, r, color, kind=TILES, rise=1.0, sides=18, rings=5, tip=True):
        t = np.linspace(0, math.pi / 2, rings + 1)
        a = np.linspace(0, TAU, sides + 1)
        g = np.stack(np.broadcast_arrays(x + r * np.cos(t)[:, None] * np.cos(a), y + r * np.cos(t)[:, None] * np.sin(a), (z + rise * r * np.sin(t))[:, None]), 2)
        self.surface(g, color, kind, True)
        if tip:
            self.lathe(x, y, [(r * 0.09, z + rise * r * 0.99), (r * 0.05, z + rise * r + r * 0.25), (0, z + rise * r + r * 0.55)], color, METAL, 6)

    def tower(self, x, y, z, r, h, color=WHITE, kind=ASHLAR, top="crown", roof=SLATE, sides=16, windows=2, batter=1.08, steep=1.9):
        """A round tower with a string course and a crown of merlons, a spire or a dome."""
        self.lathe(x, y, [(r * batter, z), (r, z + h * 0.3), (r * 0.97, z + h)], color, kind, sides)
        up = z + h
        self.lathe(x, y, [(r * 0.97, up - r * 0.55), (r * 1.16, up - r * 0.12), (r * 1.16, up + r * 0.18)], color, kind, sides)
        if top == "crown":
            self.lathe(x, y, [(r * 1.16, up + r * 0.18), (r * 0.9, up + r * 0.18), (r * 0.9, up - r * 0.05), (0, up - r * 0.05)], color, PAVING, sides)
            n = max(6, round(r * 2.4))
            a = np.arange(n) * TAU / n
            self.boxes(x + r * 1.03 * np.cos(a), y + r * 1.03 * np.sin(a), a, r * 0.24, TAU * r / n * 0.56, up + r * 0.18, up + r * 0.18 + max(0.9, r * 0.22), color, kind)
        elif top == "dome":
            self.dome(x, y, up + r * 0.18, r * 1.08, roof, rise=0.95, sides=sides)
        else:
            self.lathe(x, y, [(r * 1.28, up + r * 0.1), (r * 0.62, up + r * steep * 0.55), (0, up + r * steep * 1.2)], roof, TILES, sides)
            self.lathe(x, y, [(r * 0.05, up + r * steep * 1.17), (0, up + r * steep * 1.2 + r * 0.5)], roof, METAL, 5)
        for level in range(windows):
            for k in range(3):
                a = k * TAU / 3 + level * 1.1 + 0.4
                self.window(*polar(r * 1.005 + (batter - 1) * r * 0.25, a, x, y), z + h * (0.42 + 0.3 * level), a, r * 0.16 + 0.35, r * 0.3 + 1.1)

    def window(self, x, y, z, a, w, h, arched=True, out=None, color=None, frame=0.16, glow=False, round=False, pointed=False):
        """An opening on a wall whose outward side faces the angle `a`.

        One quad carries the stone frame too. The shader cuts the arch out of it. With a
        colour the opening is a closed door, without one it is dark glass.
        """
        out = self.proud if out is None else out
        c, s = math.cos(a), math.sin(a)
        x, y = x + out * c, y + out * s
        k = w / 2 + frame
        top = frame * (2 if pointed else 1)
        spots = [(-k, -frame * 0.6), (k, -frame * 0.6), (k, h + top), (-k, h + top)]
        mark = (min(255, int(w / 2 / 0.04 + 0.5)), min(255, int(h / 0.1 + 0.5)), (16 if round else 1 if arched else 0) + (0 if color is None else 2) + (0 if frame else 4) + (8 if glow else 0) + (32 if pointed else 0))
        self.quads([(x - u * s, y + u * c, z + v) for u, v in spots], GLASS if color is None else color, WINDOW, uv=np.array([spots]), mark=mark)

    # Buildings

    def house(self, x, y, a, l, w, z, wall, rise=None, roof=SLATE, color=WHITE, kind=PLASTER, roof_kind=TILES, hip=0.0, eaves=0.45,
              storeys=None, windows=True, door=True, chimney=0.4, sunk=3.0, arched=True, frame=None, gable=None, sides=(0, 1, 2, 3)):
        """A gabled or hipped house, its ridge along `a`."""
        rise = w * 0.42 if rise is None else rise
        c, s = math.cos(a), math.sin(a)
        at = lambda u, v, h: (x + u * c - v * s, y + u * s + v * c, z + h)
        color, roof = self.tint(color, 0.09), self.tint(roof, 0.2)
        self.prism(self.corners(x, y, a, l, w), z - sunk, z + wall, color, kind, top=False)
        L, W = l / 2, w / 2
        slope = rise / W
        ridge = max(0.0, L - hip * W)
        e = eaves
        drop = wall - e * slope
        if hip:
            tail = L + e
        else:
            tail = L + e * 0.7
            for side in (-1, 1):
                p = [at(side * L, -side * W, wall), at(side * L, side * W, wall), at(side * L, 0, wall + rise)]
                self.quads([p[0], p[1], p[2], p[2]], color if gable is None else gable, kind if gable is None else TIMBER)
        r = ridge if hip else tail
        thick = 0.22 if roof_kind != THATCH else 0.55
        for side in (-1, 1):
            f = lambda u, v, h: at(u * side, v * side, h + thick)
            self.quads([f(-tail, -W - e, drop), f(tail, -W - e, drop), f(r, 0, wall + rise), f(-r, 0, wall + rise)], roof, roof_kind)
            if hip:
                self.quads([f(tail, -W - e, drop), f(tail, W + e, drop), f(r, 0, wall + rise), f(r, 0, wall + rise)], roof, roof_kind)
            else:
                g = lambda u, v, h: at(u * side, v * side, h)
                for d in (-1, 1):
                    q = [g(tail, d * (W + e), drop), f(tail, d * (W + e), drop), f(tail, 0, wall + rise), g(tail, 0, wall + rise)]
                    self.quads(q if d < 0 else q[::-1], np.asarray(OAK) if roof_kind != TILES else np.asarray(roof) * 0.7, TIMBER)
            g = lambda u, v, h: at(u * side, v * side, h)
            self.quads([g(-tail, -W - e, drop), g(tail, -W - e, drop), f(tail, -W - e, drop), f(-tail, -W - e, drop)], np.asarray(roof) * 0.6, TIMBER)
        if storeys is None:
            storeys = max(1, round(wall / 3.1))
        if windows:
            floor = wall / storeys
            size = min(1.5, floor * 0.48)
            for n, (ox, oy, turn, run) in enumerate(((0, -W, -math.pi / 2, l), (L, 0, 0, w), (0, W, math.pi / 2, l), (-L, 0, math.pi, w))):
                if n not in sides:
                    continue
                count = max(1, int(run / 3.1))
                for level in range(storeys):
                    for k in range(count):
                        u = (k + 0.5) * run / count - run / 2
                        px, py = (ox + u, oy) if n % 2 == 0 else (ox, oy + u)
                        X, Y, _ = at(px, py, 0)
                        if door and level == 0 and n in (0, 2) and k == count // 2:
                            self.window(X, Y, z, a + turn, 1.15, 2.1, arched, color=(0.09, 0.05, 0.028))
                        elif self.rng.random() < 0.88:
                            self.window(X, Y, z + level * floor + floor * 0.34, a + turn, size * 0.62, size, arched)
        if chimney and self.rng.random() < chimney:
            u = self.rng.choice([-1, 1]) * ridge * 0.7
            X, Y, _ = at(u, W * 0.3, 0)
            self.box(X, Y, a, 0.8, 0.8, z + wall, z + wall + rise + 1.0, np.asarray(color) * 0.75, kind)

    def swept(self, x, y, a, l, w, z, rise, color=LEAD, eaves=1.0, hip=0.75, curl=1.7, kind=TILES, finials=True, steps=5):
        """A hipped roof whose slopes sweep out at the eaves."""
        c, s = math.cos(a), math.sin(a)
        L, W = l / 2 + eaves, w / 2 + eaves
        color = self.tint(color, 0.12)
        rows = []
        for t in np.linspace(0, 1, steps + 1):
            p, q = L - hip * W * t, W * (1 - t)
            h = z + rise * t**curl if curl > 1 else z + rise * t
            rows.append([(x + u * c - v * s, y + u * s + v * c, h) for u, v in ((-p, -q), (p, -q), (p, q), (-p, q), (-p, -q))])
        g = np.array(rows)
        for k in range(4):
            self.surface(g[:, k : k + 2], color, kind)
        under = [(px, py, z - 0.02) for px, py, _ in rows[0][:4]][::-1]
        self.face(under, np.asarray(OAK) * 1.4, TIMBER)
        if finials:
            for end in (-1, 1):
                p = end * (L - hip * W)
                self.lathe(x + p * c, y + p * s, [(0.32, z + rise - 0.3), (0.16, z + rise + 0.8), (0.3, z + rise + 1.1), (0, z + rise + 2.6)], color, METAL, 6)

    def balustrade(self, path, z, color=PALE, h=1.0):
        """A low parapet with posts along a path."""
        p = np.asarray(path, float)[:, :2]
        z = np.broadcast_to(np.asarray(z, float), len(p))
        for a, b, u, v in zip(p, p[1:], z, z[1:]):
            d = b - a
            t = math.atan2(d[1], d[0])
            m = (a + b) / 2
            self.box(*m, t, np.hypot(*d) + 0.2, 0.35, min(u, v) - 0.8, max(u, v) + h, color, ASHLAR)
            self.box(*a, t, 0.7, 0.7, u - 0.8, u + h + 0.45, color, ASHLAR)

    def fall(self, points, width, color=(0.55, 0.62, 0.64), lift=0.9, spray=True):
        """White water down a slope, through (x, y) points or (x, y, z) points."""
        p = np.asarray(points, float)
        if p.shape[1] == 2:
            p = spline(p, 3)
            z = np.minimum.accumulate([self.at(*q) for q in p])
            p = np.column_stack([p, z])
        d = np.gradient(p[:, :2], axis=0)
        d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
        side = np.stack([d[:, 1], -d[:, 0]], 1)
        w = np.broadcast_to(np.asarray(width, float), len(p))[:, None]
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        rows, uv = [], []
        across = ((0.5, 0.0), (0.2, 0.5), (-0.2, 0.5), (-0.5, 0.0))
        for t, up in across:
            rows.append(np.column_stack([p[:, :2] + side * w * t, p[:, 2] + lift + up]))
            uv.append(np.column_stack([np.full(len(p), t * float(w.mean())), run]))
        inner = np.array([1 - abs(2 * t) for t, _ in across])[:, None]
        self.surface(np.stack(rows), color, FALLS, uv=np.stack(uv), mark=foam_mark(np.broadcast_to(inner, (4, len(p)))))
        if spray and w.mean() > 2 and p[0, 2] - p[-1, 2] > 5:
            self.spray(*p[-1, :2], p[-1, 2] + lift, float(w[-1, 0]), min(16.0, 0.22 * (p[0, 2] - p[-1, 2])))

    def spray(self, x, y, z, width, high):
        """White water and a cloud of drops at the foot of a fall."""
        rng = np.random.default_rng([int(abs(x) * 100), int(abs(y) * 100)])
        a = np.linspace(0, TAU, 17)
        reach = np.linspace(0, 1, 4)[::-1, None]
        r = width * 1.15 * reach * (1 + 0.22 * np.sin(3 * a + 1) + 0.13 * np.sin(5 * a))
        g = np.stack([x + r * np.cos(a), y + r * np.sin(a), np.broadcast_to(z - 0.25 + 0.3 * (1 - reach), r.shape)], 2)
        self.surface(g, (0.55, 0.62, 0.64), FALLS, True, uv=g[..., :2], mark=foam_mark(np.broadcast_to(1 - reach, r.shape)))
        t = np.linspace(-0.2 * math.pi, math.pi / 2, 6)[:, None]
        for _ in range(4):
            u, v = rng.normal(0, 0.32 * width, 2)
            size, tall = width * rng.uniform(0.55, 0.9), high * rng.uniform(0.6, 1.1)
            g = np.stack(np.broadcast_arrays(x + u + size * np.cos(t) * np.cos(a), y + v + size * np.cos(t) * np.sin(a), z + tall * np.sin(t)), 2)
            self.surface(g, (0.66, 0.72, 0.74), FALLS, True, mark=foam_mark(1 - 0.75 * np.clip((g[..., 2] - z) / tall, 0, 1), 1))

    def wall(self, path, z0, z1, thick, color=WHITE, kind=ASHLAR, batter=0.05, merlons=2.6, tall=1.1, closed=False, outer=True, walk=None, both=False, course=True):
        """A curtain wall. The outer face is to the right of the path's direction."""
        p = np.asarray(path, float)[:, :2]
        z0 = np.broadcast_to(np.asarray(z0, float), len(p))
        z1 = np.broadcast_to(np.asarray(z1, float), len(p))
        d = np.gradient(p, axis=0)
        if closed:
            d[0] = d[-1] = p[1] - p[-2]
        d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
        out = np.stack([d[:, 1], -d[:, 0]], 1)
        lean = ((z1 - z0) * batter)[:, None]
        line = lambda off, z: np.column_stack([p + out * off, z])
        foot, brow = line(thick / 2 + lean, z0), line(np.full((len(p), 1), thick / 2), z1)
        length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        def strip(low, high, tone=color, sort=kind):
            uv = np.stack([np.stack([length, low[:, 2]], 1), np.stack([length, low[:, 2] + np.linalg.norm(high - low, axis=1)], 1)])
            self.surface(np.stack([low, high]), tone, sort, uv=uv)
        strip(foot, brow)
        edge = 0.55
        lip = 0.35 if course else 0.0
        if course:
            strip(brow, line(np.full((len(p), 1), thick / 2 + lip), z1 + 0.35))
        base = z1 + (0.35 if course else 0)
        face = line(np.full((len(p), 1), thick / 2 + lip), base)
        rim = line(np.full((len(p), 1), thick / 2 + lip), base + 0.75)
        strip(face, rim)
        back = line(np.full((len(p), 1), thick / 2 + lip - edge), base + 0.75)
        strip(rim, back)
        strip(back, line(np.full((len(p), 1), thick / 2 + lip - edge), base))
        inner = line(np.full((len(p), 1), -thick / 2), base)
        strip(line(np.full((len(p), 1), thick / 2 + lip - edge), base), inner, np.asarray(color) * 0.85, PAVING)
        strip(inner, line(np.full((len(p), 1), -thick / 2), z0))
        if merlons:
            n = max(1, int(length[-1] / merlons))
            at = (np.arange(n) + 0.5) * length[-1] / n
            for side in ((1, -1) if both else (1,)):
                off = thick / 2 + lip - edge / 2 if side > 0 else -thick / 2 + edge / 2
                q = p + out * off
                x, y, h = (np.interp(at, length, v) for v in (q[:, 0], q[:, 1], base))
                dx, dy = np.interp(at, length, d[:, 0]), np.interp(at, length, d[:, 1])
                self.boxes(x, y, np.arctan2(dy, dx), merlons * 0.55, edge, h + (0.75 if side > 0 else 0), h + 0.75 + tall, color, kind)

    def road(self, path, width, color, kind=PAVING, lift=0.12, z=None):
        """A ribbon draped over the ground."""
        p = np.asarray(path, float)
        d = np.gradient(p[:, :2], axis=0)
        d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
        side = np.stack([-d[:, 1], d[:, 0]], 1)
        rows = []
        for off in np.linspace(-0.5, 0.5, 3)[::-1] * width:
            q = p[:, :2] + side * off
            h = self.height(q[:, 0], q[:, 1]) + lift if z is None else np.broadcast_to(z, len(q))
            rows.append(np.column_stack([q, h]))
        g = np.stack(rows)
        self.surface(g[::-1], color, kind, uv=g[::-1][..., :2])

    def stairs(self, x, y, a, width, z0, z1, run, color=STONE, steps=None):
        """Steps climbing along `a` from (x, y, z0)."""
        n = steps or max(2, round((z1 - z0) / 0.4))
        for k in range(n):
            u = (k + 0.5) * run / n
            self.box(*polar(u, a, x, y), a, run / n, width, z0 - 1.0, z0 + (k + 1) * (z1 - z0) / n, color, PAVING)

    def arch(self, x, y, a, width, height, depth, wall_w, wall_h, z, color=WHITE, kind=ASHLAR, door=None, sides=10):
        """A block of wall facing `a` with a round-headed gateway through it."""
        c, s = math.cos(a), math.sin(a)
        at = lambda u, v, h: (x + v * c - u * s, y + v * s + u * c, z + h)
        r = width / 2
        t = np.linspace(0, math.pi, sides + 1)
        inner = [(r, 0)] + [(r * math.cos(q), height - r + r * math.sin(q)) for q in t] + [(-r, 0)]
        W, H = wall_w / 2, wall_h
        outer = [(W, 0)] + [(np.clip(W * 1.45 * math.cos(q), -W, W), min(H, height - r + (H - height + r) * 1.45 * math.sin(q))) for q in t] + [(-W, 0)]
        for front in (1, -1):
            v = front * depth / 2
            for i in range(len(inner) - 1):
                q = [at(*[inner[i][0], v, inner[i][1]]), at(outer[i][0], v, outer[i][1]), at(outer[i + 1][0], v, outer[i + 1][1]), at(inner[i + 1][0], v, inner[i + 1][1])]
                self.quads(q if front > 0 else q[::-1], color, kind)
        for i in range(len(inner) - 1):
            p, q = inner[i], inner[i + 1]
            self.quads([at(p[0], -depth / 2, p[1]), at(p[0], depth / 2, p[1]), at(q[0], depth / 2, q[1]), at(q[0], -depth / 2, q[1])], np.asarray(color) * 0.8, kind)
        self.quads([at(-W, -depth / 2, H), at(-W, depth / 2, H), at(W, depth / 2, H), at(W, -depth / 2, H)], color, PAVING)
        for side in (-1, 1):
            q = [at(side * W, -depth / 2, 0), at(side * W, depth / 2, 0), at(side * W, depth / 2, H), at(side * W, -depth / 2, H)]
            self.quads(q if side < 0 else q[::-1], color, kind)
        if door is not None:
            self.window(*at(0, 0, 0)[:2], z, a, width, height, color=door, frame=0.0)

    def arcade(self, path, z, spacing, height, radius, color=PALE, beam=0.7, depth=0.9, kind=PLASTER, sides=8):
        """Columns under a beam along a path."""
        p = np.asarray(path, float)[:, :2]
        length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        n = max(1, round(length[-1] / spacing))
        for t in np.linspace(0, length[-1], n + 1):
            x, y = np.interp(t, length, p[:, 0]), np.interp(t, length, p[:, 1])
            self.lathe(x, y, [(radius * 1.5, z), (radius * 1.5, z + radius), (radius, z + radius * 1.3), (radius * 0.85, z + height - radius * 2), (radius * 1.5, z + height)], color, kind, sides)
        for a, b in zip(p, p[1:]):
            m, d = (a + b) / 2, b - a
            self.box(*m, math.atan2(d[1], d[0]), np.hypot(*d) + depth * 0.5, depth, z + height, z + height + beam, color, kind)

    def tube(self, points, r, color=STONE, kind=ASHLAR, sides=5, r1=None, flat=False):
        """A bar swept along (x, y, z) points, thinning from `r` to `r1`."""
        p = np.asarray(points, float)
        d = np.gradient(p, axis=0)
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        up = np.where(np.abs(d[:, 2:]) > 0.95, [[1.0, 0, 0]], [[0, 0, 1.0]])
        u = np.cross(d, up)
        u /= np.linalg.norm(u, axis=1, keepdims=True)
        v = np.cross(u, d)
        a = -np.linspace(0, TAU, sides + 1)[None, :, None]
        size = np.linspace(r, r if r1 is None else r1, len(p))[:, None, None]
        self.surface(p[:, None] + size * (np.cos(a) * u[:, None] + np.sin(a) * v[:, None]), color, kind, True, flat=flat)

    def rib(self, a, b, z, rise, r=0.5, color=STONE, kind=ASHLAR, n=9):
        """A round arch of stone between two (x, y) points at height `z`."""
        t = np.linspace(0, math.pi, n)
        k = (1 - np.cos(t))[:, None] / 2
        flat = np.asarray(a, float) + (np.asarray(b, float) - a) * k
        self.tube(np.column_stack([flat, z + rise * np.sin(t)]), r, color, kind, 4, flat=True)

    def room(self, x, y, l, w, z, h, wall=GREY, floor=GREY, kind=ASHLAR):
        """A hall without its roof. Walls face inward, so the near ones never hide it."""
        p = [(x - l / 2, y - w / 2), (x + l / 2, y - w / 2), (x + l / 2, y + w / 2), (x - l / 2, y + w / 2)]
        self.face([(*q, z) for q in p], floor, PAVING)
        for a, b in zip(p, p[1:] + p[:1]):
            n = max(1, round(math.dist(a, b) / 14))
            q = np.array(a) + (np.array(b) - a) * np.linspace(0, 1, n + 1)[:, None]
            for u, v in zip(q, q[1:]):
                self.quads([(*v, z), (*u, z), (*u, z + h), (*v, z + h)], wall, kind)

    def bridge(self, a, b, width, thick, color=STONE, arches=1, rise=0.0, parapet=0.9, foot=-4.0, pier=2.0, kind=ASHLAR):
        """A stone bridge between two (x, y, z) ends with round arches below."""
        a, b = np.asarray(a, float), np.asarray(b, float)
        run = math.hypot(*(b - a)[:2])
        d = (b - a)[:2] / run
        side = np.array([-d[1], d[0]])
        n = 12 * arches
        t = np.linspace(0, 1, n + 1)
        deck = a[2] + (b[2] - a[2]) * t + rise * np.sin(math.pi * t)
        bay = run / arches
        w = (t * run) % bay
        w[-1] = bay
        half = bay / 2 - pier / 2
        lift = np.sqrt(np.clip(1 - ((w - bay / 2) / half) ** 2, 0, 1))
        depth = deck - thick - foot
        under = np.where(np.abs(w - bay / 2) >= half, foot, foot + depth * lift)
        base = a[:2] + np.outer(t * run, d)
        for sign in (-1, 1):
            off = base + side * sign * width / 2
            low, high = np.column_stack([off, under]), np.column_stack([off, deck + parapet])
            g = np.stack([low, high]) if sign < 0 else np.stack([low, high])[:, ::-1]
            self.surface(g, color, kind, uv=np.stack([np.stack([t * run, under], 1), np.stack([t * run, deck + parapet], 1)]) if sign < 0 else None, flat=True)
            if parapet:
                wall = off - side * sign * 0.45
                top = np.stack([np.column_stack([off, deck + parapet]), np.column_stack([wall, deck + parapet]), np.column_stack([wall, deck])])
                self.surface(top if sign < 0 else top[:, ::-1], color, kind, flat=True)
        # A row of corners near each parapet keeps the dark foot of the wall off the middle of the way.
        edge = width / 2 - (0.45 if parapet else 0.1)
        rows = [np.column_stack([base + side * o, deck]) for o in (-edge - 0.1, 0.2 - edge, edge - 0.2, edge + 0.1)]
        self.surface(np.stack(rows), np.asarray(color) * 0.9, PAVING, flat=True)
        left, right = (np.column_stack([base + side * s_ * width / 2, under]) for s_ in (1, -1))
        self.surface(np.stack([left, right]), np.asarray(color) * 0.7, kind, flat=True)

    # Growth and stone

    def sprays(self, spots, out, half, colors, sort=BROAD, turn=None, dense=1.0):
        """Twigs, tufts, flames or puffs as squares that the site turns towards the eye. `half` is half the width of each."""
        spots, out = np.asarray(spots, float), np.asarray(out, float)
        count = len(spots)
        half = np.broadcast_to(half, count)
        # Puffs of smoke grow from a hand to half a kilometre, so their mark holds a root.
        code = np.clip(np.round(np.sqrt(half / 0.01) if sort == SMOKE else half / SPRAY_STEP), 1, 255)
        half = 0.01 * code**2 if sort == SMOKE else code * SPRAY_STEP
        turn = np.zeros(count) if turn is None else np.asarray(turn)
        # All corners share one place. The UV tells how far each one opens.
        open_ = np.array([(-1, -1), (1, -1), (1, 1), (-1, -1), (1, 1), (-1, 1)])
        six = lambda v: np.repeat(np.asarray(v, float).reshape(count, 1, -1), 6, axis=1).reshape(count * 2, 3, -1)
        marks = np.zeros((count, 4), np.uint8)
        marks[:, 0], marks[:, 1] = LEAVES, code
        marks[:, 2] = np.round(np.mod(turn, TAU) / TAU * 31).astype(int) * 8 + sort
        # The low bits tell how thick the smoke is.
        marks[:, 3] = WHOLE | self.bits | (np.round(np.clip(np.broadcast_to(dense, count), 0, 1) * 31).astype(int) if sort == SMOKE else 0)
        uv = half[:, None, None] * open_[None]
        self.parts.append((six(spots), six(out), uv.reshape(count * 2, 3, 2), six(np.broadcast_to(colors, (count, 3))), six(marks).astype(np.uint8)))

    def blob(self, x, y, z, r, color, kind=LEAVES, tall=1.0, rough=0.22, rings=4, sides=7, base=-0.55):
        """A lumpy ball, the building stone of bushes and boulders."""
        t = np.linspace(base * math.pi / 2, math.pi / 2, rings + 1)
        a = np.linspace(0, TAU, sides + 1) + self.rng.uniform(0, 6)
        bump = 1 + self.rng.uniform(-rough, rough, (rings + 1, sides + 1))
        bump[:, -1] = bump[:, 0]
        bump[-1] = bump[-1, 0]
        leafy = kind == LEAVES and r >= 0.6
        rr = r * bump * np.cos(t)[:, None] * (0.6 if leafy else 1)
        g = np.stack([x + rr * np.cos(a), y + rr * np.sin(a), z + r * (0.6 if leafy else 1) * tall * np.sin(t)[:, None] * (0.5 + 0.5 * bump)], 2)
        if not leafy:
            self.surface(g, color, kind, True, flat=kind == ROCK)
            return
        self.surface(g, np.asarray(color) * 0.5, kind, True, mark=np.broadcast_to((0, 1, 0), g.shape))
        self.foliage((x, y, z), r, color, own_numbers(x, y), int(np.clip(5 * r, 8, 14)), tall, low=max(base, -0.35))

    def foliage(self, at, r, color, rng, count, tall=1.0, low=-0.5):
        """Sprays all over a ball. Boughs swell out of it, darker in the folds between them."""
        rise = np.linspace(low, 0.97, count) + rng.uniform(-0.5, 0.5, count) / count
        turn = rng.uniform(0, TAU) + np.arange(count) * 2.39996 + rng.uniform(-0.3, 0.3, count)
        flat = np.sqrt(np.clip(1 - rise**2, 0, 1))
        out = np.stack([flat * np.cos(turn), flat * np.sin(turn), rise], 1)
        boughs = rng.normal(size=(6, 3))
        boughs /= np.linalg.norm(boughs, axis=1, keepdims=True)
        swell = np.clip((out @ boughs.T - 0.4) / 0.6, 0, 1).max(1)
        half = r * np.clip(2.1 / math.sqrt(count), 0.24, 0.62) * rng.uniform(0.85, 1.2, count)
        spots = np.asarray(at) + out * (r * (0.60 + 0.26 * swell))[:, None] * (1, 1, tall)
        light = (0.66 + 0.36 * (rise + 0.5) / 1.5 + 0.22 * swell) * rng.uniform(0.88, 1.12, count)
        warm = 1 + rng.uniform(-0.07, 0.07, count)[:, None] * (1, 0.2, -0.6)
        self.sprays(spots, out, half, np.asarray(color) * light[:, None] * warm, turn=rng.uniform(0, TAU, count))

    def crown(self, x, y, z, r, color, rng, tall=1.0, count=16, heart=True):
        """The leaves of a broad tree: sprays round a dark heart."""
        if heart:
            t = np.linspace(-0.6 * math.pi / 2, math.pi / 2, 4)
            a = np.linspace(0, TAU, 7) + rng.uniform(0, TAU)
            size = r * 0.56 * rng.uniform(0.86, 1.1, (4, 7))
            size[:, -1], size[-1] = size[:, 0], size[-1, 0]
            g = np.stack([x + size * np.cos(t)[:, None] * np.cos(a), y + size * np.cos(t)[:, None] * np.sin(a), z + size * tall * np.sin(t)[:, None]], 2)
            self.surface(g, np.asarray(color) * 0.5, LEAVES, True, mark=np.broadcast_to((0, 1, 0), g.shape))
        self.foliage((x, y, z), r, color, rng, count, tall)

    def tree(self, x, y, r, z=None, color=LEAF, conifer=False, tall=1.0, trunk=OAK, detail=1):
        z = self.at(x, y) if z is None else z
        color = self.tint(color, 0.28)
        # A tree draws its shape from its own numbers and takes a fixed count from the city's,
        # so that a change here moves nothing else in the city.
        rng = own_numbers(x, y)
        if conifer:
            self.rng.random(3 + detail)
            h = r * 4.6 * tall
            self.lathe(x, y, [(r * 0.09, z - 0.5), (r * 0.07, z + h * 0.3)], trunk, TIMBER, 5)
            layers = 5 + detail
            points = 6 + 2 * (detail > 0)
            for k in range(layers):
                # Boughs hang from each whorl as points, longer and lower at the foot.
                part = k / layers
                low, wide = z + h * (0.12 + 0.76 * part), r * (1.08 - 0.92 * part) * rng.uniform(0.9, 1.1)
                a = np.linspace(0, TAU, points + 1) + rng.uniform(0, TAU)
                reach = np.where(np.arange(points + 1) % 2, 0.58, rng.uniform(0.82, 1.12, points + 1))
                reach[-1] = reach[0]
                foot = np.stack([x + 0.8 * wide * reach * np.cos(a), y + 0.8 * wide * reach * np.sin(a), low + h * 0.05 * (1 - 1.4 * reach)], 1)
                tip = np.broadcast_to([x, y, low + h * (0.27 - 0.07 * part)], foot.shape)
                shade = np.stack([np.where(np.arange(points + 1) % 2, 0.7, 1.12), np.full(points + 1, 0.72)])
                self.surface(np.stack([foot, tip]), np.asarray(color) * 0.6 * shade[..., None], LEAVES, True, mark=np.broadcast_to((0, 1, 0), (2, points + 1, 3)))
                around = max(3, round((6 + detail) * (1 - 0.6 * part)))
                a = np.arange(around) * TAU / around + rng.uniform(0, TAU) + rng.uniform(-0.2, 0.2, around)
                spots = np.stack([x + wide * 0.62 * np.cos(a), y + wide * 0.62 * np.sin(a), low + h * rng.uniform(0.02, 0.07, around)], 1)
                out = np.stack([np.cos(a), np.sin(a), np.full(around, 0.55)], 1)
                light = (0.8 + 0.4 * part) * rng.uniform(0.85, 1.2, around)
                self.sprays(spots, out, wide * 0.7 + 0.05 * r, np.asarray(color) * light[:, None], NEEDLES, rng.uniform(-0.25, 0.25, around))
            return
        self.rng.random(1 + (4 + (detail > 0)) * (7 + detail) + 34 * max(0, 1 + 2 * detail))
        h = r * 1.15 * tall
        lean = rng.uniform(-0.14, 0.14, 2) * r
        head = (x + lean[0], y + lean[1])
        a = np.linspace(0, TAU, 6)
        rows = ((x, y, z - 0.5, 0.17), (x + lean[0] * 0.2, y + lean[1] * 0.2, z + r * 0.25, 0.115), (*head, z + h, 0.085))
        rows = rows[::2] if detail < 0 else rows
        self.surface(np.stack([np.stack([u + r * w * np.cos(a), v + r * w * np.sin(a), np.full(6, up)], 1) for u, v, up, w in rows]), trunk, TIMBER, True)
        # A great tree shows more and not larger leaves.
        grown = float(np.clip((r / 5) ** 1.5, 1, 2.6)) if detail > 0 else 1
        count = int({-1: 9, 0: 15, 1: 24, 2: 34}[detail] * grown)
        if detail < 1:
            self.crown(*head, z + h + r * 0.34, r * 1.04, color, rng, rng.uniform(0.86, 1.1), count)
            return
        self.crown(*head, z + h + r * 0.42, r * 0.92, color, rng, rng.uniform(0.86, 1.1), count)
        turn = rng.uniform(0, TAU)
        for k in range(3 + detail):
            # Lower limbs part from the stock and break the round outline.
            a = turn + (k + rng.uniform(-0.25, 0.25)) * TAU / (3 + detail)
            reach, size = r * rng.uniform(0.62, 0.8), r * rng.uniform(0.36, 0.48)
            up = z + h + r * rng.uniform(-0.12, 0.22)
            root = (x + lean[0] * 0.7, y + lean[1] * 0.7, z + h * rng.uniform(0.55, 0.75))
            self.tube([root, (*polar(reach * 0.55, a, *head), up - size * 0.55), (*polar(reach, a, *head), up)], r * 0.05, trunk, TIMBER, 4, r * 0.015)
            self.crown(*polar(reach, a, *head), up, size, np.asarray(color) * 0.94, rng, 0.8, int((5 + 2 * detail) * grown), heart=False)

    def grove(self, x, y, count, spread, size=(2.5, 4.5), pines=0.0, clear=None, color=LEAF, detail=0, **more):
        for _ in range(count):
            px, py = polar(spread * math.sqrt(self.rng.random()), self.rng.uniform(0, TAU), x, y)
            if clear is not None and not clear(px, py):
                continue
            pine = self.rng.random() < pines
            self.tree(px, py, self.rng.uniform(*size) * (0.75 if pine else 1), color=PINE if pine else color, conifer=pine, detail=detail, **more)

    def sward(self, x, y, reach, count, clear=None, size=(0.3, 0.7), color=TURF, inner=0.0):
        """Tufts of grass or reeds round a place where the eye comes near the ground. `clear` takes arrays."""
        rng = own_numbers(x, y)
        r, a = np.maximum(inner, reach * rng.random(count) ** 0.6), rng.uniform(0, TAU, count)
        spots = np.column_stack([x + r * np.cos(a), y + r * np.sin(a)])
        if clear is not None:
            spots = spots[clear(spots[:, 0], spots[:, 1])]
        spots = np.column_stack([spots, -self.sounding(spots[:, 0], spots[:, 1], 0.0)])
        if len(spots):
            half = rng.uniform(*size, len(spots))
            tone = np.asarray(color) * rng.uniform(0.62, 1.05, (len(spots), 1)) * (1 + rng.uniform(-0.1, 0.25, (len(spots), 1)) * (1, 0.5, 0))
            self.sprays(spots + np.outer(half * 0.86, (0, 0, 1)), np.tile((0, 0, 1), (len(spots), 1)), half, tone, BLADES)

    def flame(self, x, y, z, h, tongues=4, wide=0.5):
        """A fire: tongues of flame round one foot, `h` high."""
        rng = own_numbers(x + z, y)
        high = h * rng.uniform(0.55, 1.0, tongues)
        high[0] = h
        spots = np.column_stack([x + rng.uniform(-wide, wide, tongues) * h * 0.4, y + rng.uniform(-wide, wide, tongues) * h * 0.4, z + high * 0.46])
        self.sprays(spots, np.tile((0, 0, 1), (tongues, 1)), high / 2, (0.95, 0.30, 0.04), FLAME, rng.uniform(-0.2, 0.2, tongues))

    def smoke(self, path, wide, tone=(0.030, 0.027, 0.025), dense=0.6, each=5):
        """Smoke along a path of points: puffs that part as they climb. `wide` is the half width at every point."""
        path = np.asarray(path, float)
        rng = own_numbers(*path[0][:2])
        wide = np.repeat(np.broadcast_to(wide, len(path)), each)
        fade = np.repeat(np.linspace(1, 0.25, len(path)), each)
        spots = np.repeat(path, each, 0) + rng.normal(0, 0.36, (len(wide), 3)) * wide[:, None]
        tones = np.asarray(tone) * (rng.uniform(0.75, 1.25, len(wide)) * (1.6 - 0.6 * fade))[:, None]
        self.sprays(spots, np.tile((0, 0, 1), (len(wide), 1)), wide * rng.uniform(0.7, 1.15, len(wide)), tones, SMOKE, rng.uniform(0, TAU, len(wide)), dense * fade)

    def boulder(self, x, y, r, z=None, color=CLIFF):
        z = self.at(x, y) if z is None else z
        self.blob(x, y, z, r, self.tint(color, 0.15), ROCK, self.rng.uniform(0.6, 1.0), 0.28, 3, 6, base=-0.3)

    def banner(self, x, y, z, h, color, a=0.4, l=None):
        """A pole with a waving flag."""
        l = l or h * 0.5
        self.lathe(x, y, [(0.07 + h * 0.006, z), (0.05, z + h)], (0.5, 0.45, 0.36), METAL, 5)
        t = np.linspace(0, 1, 6)
        wave = np.sin(t * 5) * l * 0.08
        c, s = math.cos(a), math.sin(a)
        row = lambda top: np.column_stack([x + t * l * c - wave * s, y + t * l * s + wave * c, z + h * 0.98 - top * h * 0.27 - t * t * l * 0.12])
        self.surface(np.stack([row(1), row(0)]), color, PLASTER)
        self.surface(np.stack([row(1), row(0)])[:, ::-1], color, PLASTER)

    def boat(self, x, y, z, a, l, color=OAK, sail=None, prow=0.18):
        t = np.linspace(-1, 1, 9)
        beam = 0.17 * l * np.sqrt(np.clip(1 - np.abs(t) ** 2.4, 0, 1)) + 0.01
        sheer = 0.09 * l + prow * l * np.abs(t) ** 3.5
        c, s = math.cos(a), math.sin(a)
        put = lambda u, v, h: np.column_stack([x + u * c - v * s, y + u * s + v * c, np.broadcast_to(z + h, u.shape)])
        u = t * l / 2
        keel = put(u * 0.9, 0 * u, -0.03 * l + 0 * u)
        for side in (-1, 1):
            g = np.stack([keel, put(u * 0.97, side * beam * 0.75, 0.02 * l + 0 * u), put(u, side * beam, sheer)])
            self.surface(g if side < 0 else g[:, ::-1], color, TIMBER)
            g = np.stack([put(u, side * beam, sheer), put(u * 0.96, side * beam * 0.8, sheer - 0.02 * l), put(u * 0.94, 0 * u, 0.03 * l + 0 * u)])
            self.surface(g if side < 0 else g[:, ::-1], np.asarray(color) * 0.8, TIMBER)
        if sail is not None:
            self.lathe(x, y, [(0.012 * l, z), (0.007 * l, z + l * 0.85)], OAK, TIMBER, 5)
            v = np.linspace(-1, 1, 7)
            rows = []
            for h in np.linspace(0.22, 0.78, 5):
                belly = 0.1 * l * (1 - v**2 * 0.6) * math.sin(math.pi * (h - 0.1) / 0.8)
                rows.append(np.column_stack([x + belly * c - v * 0.23 * l * s, y + belly * s + v * 0.23 * l * c, np.full(7, z + h * l)]))
            self.surface(np.stack(rows), sail, PLASTER)
            self.surface(np.stack(rows)[:, ::-1], sail, PLASTER)

    # Output

    def arrays(self):
        """Merges the parts and shares equal corners."""
        p, n, uv, c = (np.concatenate([part[k] for part in self.parts]).reshape(-1, size) for k, size in ((0, 3), (1, 3), (2, 2), (3, 3)))
        kind = np.concatenate([part[4] for part in self.parts]).reshape(-1, 4)
        return p, n, uv, c, kind
