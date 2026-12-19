import numpy as np
from scipy.ndimage import gaussian_filter


def incise(z):
    height, width = z.shape
    # D8 downhill routing. Each cell drains towards its steepest lower neighbour.
    padded = np.pad(z, 1, mode="edge")
    slope = np.zeros_like(z)
    target = np.arange(z.size).reshape(z.shape)
    source = target.copy()
    for dy, dx in [(1, 0), (-1, 0), (0, 1), (0, -1),
                   (1, 1), (-1, 1), (1, -1), (-1, -1)]:
        adjacent = padded[1 + dy:1 + dy + height, 1 + dx:1 + dx + width]
        drop = (z - adjacent) / np.hypot(dx, dy)
        faster = drop > slope
        target[faster] = source[faster] + dy * width + dx
        np.maximum(slope, drop, out=slope)
    # Accumulate water in topological order, leaving closed basins as sinks.
    flow = np.ones(z.size)
    downstream = target.ravel()
    for cell in z.ravel().argsort()[::-1]:
        outlet = downstream[cell]
        if outlet != cell:
            flow[outlet] += flow[cell]
    erosion = np.log1p(flow.reshape(z.shape)) * np.sqrt(slope)
    return z - gaussian_filter(np.minimum(erosion, 5), 1.25)
